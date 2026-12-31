/* Unit 8 (Extra Material: Ages 3–6 to PhD): Hoover Dam, EV 800V SiC, Starlink Beam, N-1 Blackout, Lightning Arrester, Wind DFIG, Subsea HVDC, Black-Start, Massive MIMO (9 chapters). */
(() => {
  const S = window.StemStudio;
  const K = window.BabyElectricalKit;
  const { clamp, fmt, safeDiv, addReadout, ctrlRow, rafLoop, moveHandle, svgBtn, wrapCtx, C } = K;

  // 8.1 (3-6 Extra) Hoover Dam Hydro Governor + Grid Frequency 60.00 Hz
  function mountHooverGovernor(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Hoover Dam hydro turbine governor 60 Hz", "0 0 640 400");
    ctx.stage.append(svg);

    const state = { gatePct: 50, cityLoadMw: 500, freq: 60.0, spinAngle: 0 };
    ctx.shape(svg, "rect", { x: 18, y: 18, width: 604, height: 364, rx: 22, fill: "#0c4a6e", stroke: "#0284c7", "stroke-width": 2 });
    // Reservoir + concrete dam
    ctx.shape(svg, "rect", { x: 32, y: 80, width: 160, height: 220, rx: 12, fill: "#0284c7" });
    ctx.shape(svg, "polygon", { points: "175,70 250,70 285,320 175,320", fill: "#94a3b8", stroke: "#475569", "stroke-width": 2 });
    const pipeWater = ctx.shape(svg, "line", { x1: 185, y1: 235, x2: 330, y2: 265, stroke: "#38bdf8", "stroke-width": 16, "stroke-linecap": "round" });

    // Spinning Hydro Turbine at (355, 265)
    const turbine = ctx.shape(svg, "g", { transform: "translate(355, 265)" });
    ctx.shape(turbine, "circle", { cx: 0, cy: 0, r: 42, fill: "#1e293b", stroke: "#facc15", "stroke-width": 3 });
    for (let k = 0; k < 6; k++) {
      const a = (k * Math.PI) / 3;
      ctx.shape(turbine, "line", { x1: 0, y1: 0, x2: Math.cos(a) * 34, y2: Math.sin(a) * 34, stroke: "#38bdf8", "stroke-width": 5, "stroke-linecap": "round" });
    }

    // Big 60.00 Hz Frequency Gauge on right
    ctx.shape(svg, "rect", { x: 428, y: 66, width: 176, height: 245, rx: 18, fill: "#0f172a", stroke: "#334155", "stroke-width": 2 });
    ctx.shape(svg, "text", { x: 516, y: 98, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "#cbd5e1", text: "Grid Frequency" });
    const freqTxt = ctx.shape(svg, "text", { x: 516, y: 156, "text-anchor": "middle", "font-size": 28, "font-weight": 900, fill: "#4ade80", text: "60.00 Hz" });
    const loadTxt = ctx.shape(svg, "text", { x: 516, y: 205, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "#facc15", text: "City: 500 MW" });
    const genTxt = ctx.shape(svg, "text", { x: 516, y: 235, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "#38bdf8", text: "Water: 500 MW" });

    // Penstock gate drag handle
    ctx.shape(svg, "line", { x1: 215, y1: 115, x2: 215, y2: 290, stroke: "#475569", "stroke-width": 6, "stroke-linecap": "round" });
    const gToY = (g) => 290 - (g / 100) * 175;
    const yToG = (py) => clamp(((290 - py) / 175) * 100, 10, 100);
    const gateHandle = ctx.handle(svg, 215, gToY(state.gatePct), {
      color: "#facc15",
      r: 14,
      hitR: 28,
      label: "💧",
      pulse: true,
      onDrag: {
        onMove(_, py) {
          state.gatePct = yToG(py);
          moveHandle(gateHandle, 215, gToY(state.gatePct));
        },
      },
    });

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: 350, label: "Quiet Town (350 MW)" },
          { value: 500, label: "Normal (500 MW)" },
          { value: 800, label: "Hot Evening (800 MW)" },
        ],
        state.cityLoadMw,
        (v) => {
          state.cityLoadMw = Number(v);
        },
      ),
      ctx.btn("Auto-Gov Match 60.00 Hz", () => {
        state.gatePct = clamp(state.cityLoadMw / 10, 10, 100);
        moveHandle(gateHandle, 215, gToY(state.gatePct));
        ctx.sfx.win();
      }, { primary: true }),
    ]);

    rafLoop(ctx, (dt) => {
      const pWater = state.gatePct * 10; // up to 1000 MW
      const imbalance = (pWater - state.cityLoadMw) / 1000;
      const damp = 0.8 * (state.freq - 60.0);
      state.freq = clamp(state.freq + (imbalance * 1.4 - damp * 0.4) * dt, 58.2, 61.8);

      state.spinAngle = (state.spinAngle + (state.freq / 60) * dt * 260) % 360;
      turbine.setAttribute("transform", `translate(355, 265) rotate(${fmt(state.spinAngle, 1)})`);
      pipeWater.setAttribute("stroke-width", fmt(6 + state.gatePct * 0.18, 1));

      const locked = Math.abs(state.freq - 60.0) < 0.08;
      freqTxt.textContent = `${fmt(state.freq, 2)} Hz`;
      freqTxt.setAttribute("fill", locked ? "#4ade80" : state.freq < 60 ? "#f87171" : "#facc15");
      loadTxt.textContent = `City Needs: ${state.cityLoadMw} MW`;
      genTxt.textContent = `Water Gate: ${fmt(pWater, 0)} MW`;

      ctx.status(
        locked ? "✅ Right on 60.00 Hz! Water power matches the city!" : state.freq < 60 ? "⚠️ Grid slowing down! Open the water gate handle higher!" : "⚡ Too fast (>60 Hz)! Close the water gate handle a bit!",
        locked ? "good" : "warn",
      );
      addReadout(ctx, [
        ["Grid Frequency", fmt(state.freq, 2) + " Hz", locked ? "var(--el-svg-green)" : "var(--el-svg-amber)"],
        ["Water Power", fmt(pWater, 0) + " MW"],
        ["City Demand", `${state.cityLoadMw} MW`],
      ]);
    });
  }

  // 8.2 (7-12 Extra) EV 800V SiC Traction Inverter & Regen Braking
  function mountEv800vSic(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("EV 800V SiC traction inverter and regenerative braking", "0 0 640 400");
    ctx.stage.append(svg);

    const state = { throttle: 0.55, packV: 800, speedKmh: 65, soc: 72 };
    ctx.shape(svg, "rect", { x: 18, y: 18, width: 604, height: 364, rx: 22, fill: "#0f172a", stroke: "#334155", "stroke-width": 2 });

    // Car block diagram: Battery -> SiC Inverter -> Motor/Wheel
    ctx.shape(svg, "rect", { x: 40, y: 80, width: 130, height: 118, rx: 14, fill: "#1e293b", stroke: "#4ade80", "stroke-width": 2.5 });
    const packTxt = ctx.shape(svg, "text", { x: 105, y: 126, "text-anchor": "middle", "font-size": 18, "font-weight": 900, fill: "#4ade80", text: "800 V" });
    const socTxt = ctx.shape(svg, "text", { x: 105, y: 158, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "#cbd5e1", text: "SoC 72.0%" });

    ctx.shape(svg, "rect", { x: 235, y: 80, width: 150, height: 118, rx: 14, fill: "#1e293b", stroke: "#38bdf8", "stroke-width": 2.5 });
    ctx.shape(svg, "text", { x: 310, y: 122, "text-anchor": "middle", "font-size": 14, "font-weight": 900, fill: "#38bdf8", text: "SiC Inverter" });
    const ampTxt = ctx.shape(svg, "text", { x: 310, y: 158, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800, fill: "#facc15", text: "125 A" });

    ctx.shape(svg, "rect", { x: 450, y: 80, width: 150, height: 118, rx: 14, fill: "#1e293b", stroke: "#facc15", "stroke-width": 2.5 });
    const spdTxt = ctx.shape(svg, "text", { x: 525, y: 130, "text-anchor": "middle", "font-size": 22, "font-weight": 900, fill: "#f8fafc", text: "65 km/h" });
    const dirTxt = ctx.shape(svg, "text", { x: 525, y: 162, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "#4ade80", text: "Accelerating →" });

    const flowWire = ctx.shape(svg, "line", { x1: 170, y1: 139, x2: 450, y2: 139, stroke: "#facc15", "stroke-width": 6, "stroke-dasharray": "10 8" });

    // Pedal drag bar (-100% Regen ... +100% Throttle)
    ctx.shape(svg, "line", { x1: 110, y1: 295, x2: 530, y2: 295, stroke: "#475569", "stroke-width": 8, "stroke-linecap": "round" });
    ctx.shape(svg, "line", { x1: 320, y1: 278, x2: 320, y2: 312, stroke: "#94a3b8", "stroke-width": 2 });
    ctx.shape(svg, "text", { x: 110, y: 335, "font-size": 12, "font-weight": 800, fill: "#4ade80", text: "← Regen Braking" });
    ctx.shape(svg, "text", { x: 530, y: 335, "text-anchor": "end", "font-size": 12, "font-weight": 800, fill: "#facc15", text: "Throttle Boost →" });

    const tToX = (t) => 320 + t * 210;
    const xToT = (px) => clamp((px - 320) / 210, -1, 1);
    const pedHandle = ctx.handle(svg, tToX(state.throttle), 295, {
      color: "#38bdf8",
      r: 14,
      hitR: 28,
      label: "⚡",
      pulse: true,
      onDrag: {
        onMove(px) {
          state.throttle = xToT(px);
          moveHandle(pedHandle, tToX(state.throttle), 295);
        },
      },
    });

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: 400, label: "400 V Pack" },
          { value: 800, label: "800 V SiC (½ Current!)" },
        ],
        state.packV,
        (v) => {
          state.packV = Number(v);
        },
      ),
      ctx.btn("Regen Brake (−80%)", () => {
        state.throttle = -0.8;
        moveHandle(pedHandle, tToX(state.throttle), 295);
        ctx.sfx.chime();
      }, { primary: true }),
    ]);

    let dashOff = 0;
    rafLoop(ctx, (dt) => {
      const powerKw = state.throttle * 180; // -180 .. +180 kW
      const iBus = (powerKw * 1000) / state.packV;
      const eff = state.packV === 800 ? 0.985 : 0.955; // 800V SiC slashes I^2R cable losses by 4x

      if (state.throttle >= 0) {
        state.speedKmh = clamp(state.speedKmh + state.throttle * dt * 28 - 2 * dt, 0, 180);
      } else {
        state.speedKmh = clamp(state.speedKmh + state.throttle * dt * 36, 0, 180);
      }
      const regenActive = state.throttle < -0.05 && state.speedKmh > 1;
      const actualKw = state.throttle < 0 && state.speedKmh <= 1 ? 0 : powerKw;
      state.soc = clamp(state.soc - (actualKw * dt) / 1400, 5, 99);

      dashOff = (dashOff + dt * (actualKw >= 0 ? -90 : 90)) % 18;
      flowWire.setAttribute("stroke-dashoffset", fmt(dashOff, 1));
      flowWire.setAttribute("stroke", regenActive ? "#4ade80" : actualKw > 5 ? "#facc15" : "#64748b");

      packTxt.textContent = `${state.packV} V`;
      socTxt.textContent = `SoC ${fmt(state.soc, 1)}%`;
      ampTxt.textContent = `${fmt(Math.abs(iBus), 0)} A (${fmt(eff * 100, 1)}% eff)`;
      spdTxt.textContent = `${fmt(state.speedKmh, 0)} km/h`;
      dirTxt.textContent = regenActive ? "🔋 Regen Charging Battery!" : actualKw > 5 ? "⚡ Driving Wheels" : "Coasting";
      dirTxt.setAttribute("fill", regenActive ? "#4ade80" : "#facc15");

      ctx.status(
        regenActive ? `🔋 Regen Braking recovers ${fmt(-actualKw, 0)} kW back into the ${state.packV} V battery!` : `${state.packV} V SiC cuts bus current to ${fmt(Math.abs(iBus), 0)} A for ${fmt(Math.abs(actualKw), 0)} kW!`,
        regenActive ? "good" : "",
      );
      addReadout(ctx, [
        ["Battery Bus", `${state.packV} V (${fmt(state.soc, 1)}% SoC)`],
        ["Power Flow", `${actualKw >= 0 ? "+" : ""}${fmt(actualKw, 0)} kW`],
        ["DC Bus Current", `${fmt(Math.abs(iBus), 0)} A`, state.packV === 800 ? "var(--el-svg-green)" : undefined],
      ]);
    });
  }

  // 8.3 (HS Extra) Starlink Phased-Array Satellite Beam Tracking
  function mountStarlinkTracking(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Starlink LEO satellite phased-array beam tracking", "0 0 640 400");
    ctx.stage.append(svg);

    const state = { satX: 200, autoPass: true };
    const dishX = 320, dishY = 335;

    ctx.shape(svg, "rect", { x: 18, y: 18, width: 604, height: 364, rx: 22, fill: "#0b1320", stroke: "#1e293b", "stroke-width": 2 });
    // Orbit arc
    ctx.shape(svg, "path", { d: "M 55 115 Q 320 45 585 115", fill: "none", stroke: "#334155", "stroke-width": 2, "stroke-dasharray": "6 6" });
    // Dishy flat phased array on roof
    ctx.shape(svg, "rect", { x: dishX - 48, y: dishY - 6, width: 96, height: 14, rx: 5, fill: "#e2e8f0", stroke: "#38bdf8", "stroke-width": 2 });
    ctx.shape(svg, "text", { x: dishX, y: dishY + 26, "text-anchor": "middle", "font-size": 11.5, "font-weight": 800, fill: "#cbd5e1", text: "Flat Phased-Array Dish (No Moving Motors)" });

    const beamPoly = ctx.shape(svg, "polygon", { points: "", fill: "rgba(56, 189, 248, 0.25)", stroke: "#38bdf8", "stroke-width": 2 });
    const satY = (x) => {
      const u = (x - 320) / 265;
      return 74 + u * u * 42;
    };
    const satHandle = ctx.handle(svg, state.satX, satY(state.satX), {
      color: "#facc15",
      r: 14,
      hitR: 28,
      label: "🛰️",
      pulse: true,
      onDrag: {
        onMove(px) {
          state.autoPass = false;
          state.satX = clamp(px, 65, 575);
        },
      },
    });

    const btnPass = ctx.btn("Pause Orbit", () => {
      state.autoPass = !state.autoPass;
      btnPass.textContent = state.autoPass ? "Pause Orbit" : "Fly LEO Pass";
      ctx.sfx.pop();
    });
    ctrlRow(ctx, [
      btnPass,
      ctx.btn("Overhead Zenith (0°)", () => {
        state.autoPass = false;
        state.satX = 320;
        btnPass.textContent = "Fly LEO Pass";
        ctx.sfx.chime();
      }, { primary: true }),
    ]);

    let dir = 1;
    rafLoop(ctx, (dt) => {
      if (state.autoPass) {
        state.satX += dir * dt * 95;
        if (state.satX > 565) dir = -1;
        if (state.satX < 75) dir = 1;
      }
      const sx = state.satX, sy = satY(sx);
      moveHandle(satHandle, sx, sy);

      const dx = sx - dishX, dy = dishY - sy;
      const thDeg = (Math.atan2(dx, dy) * 180) / Math.PI;
      const dPhiDeg = 180 * Math.sin((thDeg * Math.PI) / 180); // d = lambda/2
      const linkLocked = Math.abs(thDeg) <= 52;
      const throughput = linkLocked ? Math.round(240 * Math.cos((thDeg * Math.PI) / 180)) : 0;

      beamPoly.setAttribute("points", `${dishX - 18},${dishY - 8} ${dishX + 18},${dishY - 8} ${fmt(sx + 28, 1)},${fmt(sy + 14, 1)} ${fmt(sx - 28, 1)},${fmt(sy + 14, 1)}`);
      beamPoly.setAttribute("fill", linkLocked ? "rgba(74, 222, 128, 0.24)" : "rgba(248, 113, 113, 0.22)");
      beamPoly.setAttribute("stroke", linkLocked ? "#4ade80" : "#f87171");

      ctx.status(
        linkLocked ? `🛰️ Beam Locked at ${fmt(thDeg, 1)}° · Δφ = ${fmt(dPhiDeg, 0)}°/element · ${throughput} Mbps!` : `Low Elevation (${fmt(thDeg, 1)}°) — Dish handing off to next overhead satellite!`,
        linkLocked ? "good" : "warn",
      );
      addReadout(ctx, [
        ["Satellite Angle", fmt(thDeg, 1) + "°"],
        ["Element Shift Δφ", fmt(dPhiDeg, 1) + "°"],
        ["Downlink Rate", linkLocked ? `${throughput} Mbps` : "Handing Off...", linkLocked ? "var(--el-svg-green)" : "var(--el-svg-amber)"],
      ]);
    });
  }

  // 8.4 (UG Extra Challenge Lab) Prevent 3-Bus Cascading Blackout under N-1 Line Fault
  function mountBlackoutChallenge(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("3-bus N-1 cascading blackout prevention challenge", "0 0 640 400");
    ctx.stage.append(svg);

    const state = { lineClosed: [true, true, true], gen1: 110, gen2: 50, load3: 160 };
    const pos = [
      { x: 135, y: 128, name: "Bus 1 (Cheap Gen)" },
      { x: 505, y: 128, name: "Bus 2 (Peaker Gen)" },
      { x: 320, y: 322, name: "Bus 3 (City Load)" },
    ];

    ctx.shape(svg, "rect", { x: 18, y: 18, width: 604, height: 364, rx: 22, fill: "#0f172a", stroke: "#334155", "stroke-width": 2 });

    // Top Gen 2 Re-Dispatch drag bar (y = 56, x = 215..425)
    ctx.shape(svg, "text", { x: 320, y: 36, "text-anchor": "middle", "font-size": 11.5, "font-weight": 800, fill: "#cbd5e1", text: "Drag Gen 2 Dispatch (MW) · Tap Any Line to Trip/Restore" });
    ctx.shape(svg, "line", { x1: 215, y1: 58, x2: 425, y2: 58, stroke: "#475569", "stroke-width": 6, "stroke-linecap": "round" });
    const g2ToX = (mw) => 215 + ((mw - 40) / 80) * 210;
    const xToG2 = (px) => clamp(Math.round(40 + ((px - 215) / 210) * 80), 40, 120);

    const lines = [
      { u: 0, v: 1, label: "Line 1–2", limit: 80, b: 10 },
      { u: 0, v: 2, label: "Line 1–3", limit: 100, b: 10 },
      { u: 1, v: 2, label: "Line 2–3", limit: 100, b: 10 },
    ].map((l, idx) => {
      const a = pos[l.u], b = pos[l.v];
      let line = null, box = null, txt = null;
      svgBtn(ctx, svg, `Trip or restore ${l.label}`, () => {
        state.lineClosed[idx] = !state.lineClosed[idx];
        btnTrip.textContent = state.lineClosed[0] ? "Trip Line 1–2 (N-1 Fault)" : "Restore Line 1–2";
        ctx.sfx.boing();
        solve();
      }, (g) => {
        ctx.shape(g, "line", { x1: a.x, y1: a.y, x2: b.x, y2: b.y, stroke: "transparent", "stroke-width": 26, "stroke-linecap": "round" });
        line = ctx.shape(g, "line", { x1: a.x, y1: a.y, x2: b.x, y2: b.y, stroke: "#4ade80", "stroke-width": 7, "stroke-linecap": "round" });
        const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
        box = ctx.shape(g, "rect", { x: mx - 50, y: my - 13, width: 100, height: 26, rx: 8, fill: "#1e293b", stroke: "#4ade80", "stroke-width": 1.8 });
        txt = ctx.shape(g, "text", { x: mx, y: my + 4, "text-anchor": "middle", "font-size": 10.5, "font-weight": 800, fill: "#f8fafc", text: "0 / 100 MW" });
      });
      return { ...l, line, box, txt };
    });

    pos.forEach((p) => {
      ctx.shape(svg, "rect", { x: p.x - 86, y: p.y - 34, width: 172, height: 68, rx: 14, fill: "#1e293b", stroke: "#38bdf8", "stroke-width": 2.2 });
      ctx.shape(svg, "text", { x: p.x, y: p.y - 10, "text-anchor": "middle", "font-size": 12.5, "font-weight": 900, fill: "#f8fafc", text: p.name });
    });
    const b1Txt = ctx.shape(svg, "text", { x: pos[0].x, y: pos[0].y + 18, "text-anchor": "middle", "font-size": 14, "font-weight": 900, fill: "#4ade80", text: "Gen 1: 110 MW" });
    const b2Txt = ctx.shape(svg, "text", { x: pos[1].x, y: pos[1].y + 18, "text-anchor": "middle", "font-size": 14, "font-weight": 900, fill: "#facc15", text: "Gen 2: 50 MW" });
    const b3Txt = ctx.shape(svg, "text", { x: pos[2].x, y: pos[2].y + 18, "text-anchor": "middle", "font-size": 14, "font-weight": 900, fill: "#38bdf8", text: "Load 3: 160 MW" });

    // Clickable − / + dispatch buttons on Bus 2 card
    svgBtn(ctx, svg, "Decrease Gen 2 by 10 MW", () => {
      state.gen2 = clamp(state.gen2 - 10, 40, 120);
      state.gen1 = 160 - state.gen2;
      ctx.sfx.pop();
      solve();
    }, (g) => {
      ctx.shape(g, "circle", { cx: pos[1].x - 66, cy: pos[1].y + 14, r: 14, fill: "#0f172a", stroke: "#94a3b8", "stroke-width": 1.6 });
      ctx.shape(g, "text", { x: pos[1].x - 66, y: pos[1].y + 19, "text-anchor": "middle", "font-size": 15, "font-weight": 900, fill: "#f8fafc", text: "−" });
    });
    svgBtn(ctx, svg, "Increase Gen 2 by 10 MW", () => {
      state.gen2 = clamp(state.gen2 + 10, 40, 120);
      state.gen1 = 160 - state.gen2;
      ctx.sfx.pop();
      solve();
    }, (g) => {
      ctx.shape(g, "circle", { cx: pos[1].x + 66, cy: pos[1].y + 14, r: 14, fill: "#0f172a", stroke: "#94a3b8", "stroke-width": 1.6 });
      ctx.shape(g, "text", { x: pos[1].x + 66, y: pos[1].y + 19, "text-anchor": "middle", "font-size": 15, "font-weight": 900, fill: "#f8fafc", text: "+" });
    });

    const g2Handle = ctx.handle(svg, g2ToX(state.gen2), 58, {
      color: "#facc15",
      r: 12,
      hitR: 26,
      label: "G2",
      pulse: true,
      attrs: { "aria-label": "Drag Gen 2 dispatch megawatts" },
      onDrag: {
        onMove(px) {
          state.gen2 = xToG2(px);
          state.gen1 = 160 - state.gen2;
          solve();
        },
      },
    });

    const btnTrip = ctx.btn("Trip Line 1–2 (N-1 Fault)", () => {
      state.lineClosed[0] = !state.lineClosed[0];
      btnTrip.textContent = state.lineClosed[0] ? "Trip Line 1–2 (N-1 Fault)" : "Restore Line 1–2";
      ctx.sfx.boing();
      solve();
    });
    ctrlRow(ctx, [
      btnTrip,
      ctx.btn("Re-Dispatch Gen2 +30 MW", () => {
        state.gen1 = 80;
        state.gen2 = 80;
        ctx.sfx.win();
        solve();
      }, { primary: true }),
      ctx.btn("Reset Challenge", () => {
        state.lineClosed = [true, true, true];
        state.gen1 = 110;
        state.gen2 = 50;
        state.load3 = 160;
        btnTrip.textContent = "Trip Line 1–2 (N-1 Fault)";
        ctx.sfx.pop();
        solve();
      }),
    ]);

    function solve() {
      moveHandle(g2Handle, g2ToX(state.gen2), 58);
      const b12 = state.lineClosed[0] ? 10 : 0;
      const b13 = state.lineClosed[1] ? 10 : 0;
      const b23 = state.lineClosed[2] ? 10 : 0;

      let theta = [0, 0, 0];
      let islanded = false;
      const B = [
        [b12 + b13, -b12],
        [-b12, b12 + b23],
      ];
      const det = B[0][0] * B[1][1] - B[0][1] * B[1][0];
      if ((!state.lineClosed[1] && !state.lineClosed[2]) || det < 1e-6) {
        islanded = true;
      } else {
        const th1 = (B[1][1] * state.gen1 - B[0][1] * state.gen2) / det;
        const th2 = (-B[1][0] * state.gen1 + B[0][0] * state.gen2) / det;
        theta = [th1, th2, 0];
      }

      let overloaded = 0;
      const trippedCount = state.lineClosed.filter((c) => !c).length;
      lines.forEach((l, idx) => {
        if (!state.lineClosed[idx]) {
          l.line.setAttribute("stroke", "#64748b");
          l.line.setAttribute("stroke-dasharray", "6 6");
          l.box.setAttribute("stroke", "#64748b");
          l.txt.textContent = "TRIPPED (0 MW)";
          return;
        }
        l.line.removeAttribute("stroke-dasharray");
        const flow = islanded ? 0 : Math.abs(l.b * (theta[l.u] - theta[l.v]));
        const ov = flow > l.limit + 0.5;
        if (ov) overloaded++;
        const col = ov ? "#ef4444" : flow > l.limit * 0.85 ? "#facc15" : "#4ade80";
        l.line.setAttribute("stroke", col);
        l.box.setAttribute("stroke", col);
        l.txt.textContent = `${fmt(flow, 0)} / ${l.limit} MW`;
      });

      b1Txt.textContent = `Gen 1: ${state.gen1} MW`;
      b2Txt.textContent = `Gen 2: ${state.gen2} MW`;
      b3Txt.textContent = `Load 3: ${state.load3} MW`;

      ctx.status(
        islanded
          ? "💥 BLACKOUT! Load Bus 3 is islanded from generators—restore a line!"
          : overloaded > 0
            ? `🔥 CASCADE ALERT! Line overload (>100%)! Drag G2 handle to re-dispatch!`
            : trippedCount === 0
              ? "Grid Normal — tap any line to trip an N-1 fault!"
              : "🛡️ N-1 Survived! Remaining lines ≤ 100% limit with zero blackout!",
        islanded || overloaded > 0 ? "danger" : "good",
      );
      addReadout(ctx, [
        ["Tripped Lines", trippedCount === 0 ? "None (All Closed)" : lines.filter((_, i) => !state.lineClosed[i]).map((l) => l.label).join(", ")],
        ["Gen 1 / Gen 2", `${state.gen1} MW / ${state.gen2} MW`],
        ["Overloaded Lines", islanded ? "ISLANDED BLACKOUT!" : overloaded ? `${overloaded} (Cascade Risk!)` : "0 (N-1 Secure ✓)", islanded || overloaded ? "var(--el-svg-coral)" : "var(--el-svg-green)"],
      ]);
    }
    solve();
  }

  // 8.5 (UG Extra) Lightning Arrester Surge Traveling-Wave Reflection
  function mountLightningArrester(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Transmission line traveling-wave surge and MOV arrester", "0 0 640 400");
    ctx.stage.append(svg);

    const state = { term: "mov", t: 0.35 };
    const gx0 = 64, gx1 = 584, gyBase = 290, vScale = 190 / 800; // up to 800 kV

    ctx.shape(svg, "rect", { x: 18, y: 18, width: 604, height: 364, rx: 22, fill: "#0f172a", stroke: "#334155", "stroke-width": 2 });
    ctx.shape(svg, "text", { x: 320, y: 44, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "#f8fafc", text: "400 kV Lightning Surge Traveling Wave vs Substation MOV Arrester" });
    ctx.shape(svg, "line", { x1: gx0, y1: gyBase, x2: gx1, y2: gyBase, stroke: "#475569", "stroke-width": 2 });
    ctx.shape(svg, "line", { x1: gx0, y1: gyBase - 480 * vScale, x2: gx1, y2: gyBase - 480 * vScale, stroke: "#ef4444", "stroke-width": 1.8, "stroke-dasharray": "5 4" });
    ctx.shape(svg, "text", { x: 74, y: gyBase - 480 * vScale - 6, "font-size": 11, "font-weight": 800, fill: "#f87171", text: "Transformer BIL Insulation Limit (480 kV)" });

    const wavePath = ctx.shape(svg, "path", { d: "", fill: "none", stroke: "#38bdf8", "stroke-width": 3.8 });
    const tToX = (t) => 110 + (t / 2.0) * 420;
    const xToT = (px) => clamp(((px - 110) / 420) * 2.0, 0.1, 1.9);
    ctx.shape(svg, "line", { x1: 110, y1: 336, x2: 530, y2: 336, stroke: "#475569", "stroke-width": 6, "stroke-linecap": "round" });
    const tHandle = ctx.handle(svg, tToX(state.t), 336, {
      color: "#facc15",
      r: 12,
      hitR: 26,
      label: "t",
      pulse: true,
      onDrag: {
        onMove(px) {
          state.t = xToT(px);
          render();
        },
      },
    });

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "open", label: "Open End (Γ = +1 → 800 kV!)" },
          { value: "mov", label: "MOV Arrester (Clamped ✓)" },
          { value: "match", label: "Matched Z₀ (Γ = 0)" },
        ],
        state.term,
        (v) => {
          state.term = v;
          render();
        },
      ),
      ctx.btn("Animate Surge Impact", () => {
        state.t = 1.15;
        ctx.sfx.chime();
        render();
      }, { primary: true }),
    ]);

    function render() {
      moveHandle(tHandle, tToX(state.t), 336);
      const pulse = (u) => 400 * Math.exp(-Math.pow((u - 0.5) / 0.12, 2));

      let d = "", peakEnd = 0;
      for (let i = 0; i <= 140; i++) {
        const xNorm = i / 140; // 0..1 along line
        const fwd = pulse(state.t - xNorm);
        const refRaw = pulse(state.t - (2 - xNorm));
        let v = fwd;
        if (state.term === "open") v += refRaw;
        else if (state.term === "mov") v = Math.min(440, fwd + refRaw);
        if (i === 140) peakEnd = v;

        const px = gx0 + xNorm * (gx1 - gx0);
        const py = clamp(gyBase - v * vScale, 58, gyBase);
        d += (i === 0 ? "M " : " L ") + `${fmt(px, 1)} ${fmt(py, 1)}`;
      }
      wavePath.setAttribute("d", d);
      const blown = peakEnd > 480;
      wavePath.setAttribute("stroke", blown ? "#ef4444" : "#4ade80");

      ctx.status(
        blown ? `💥 Surge Doubled at Open Breaker (${fmt(peakEnd, 0)} kV > 480 kV BIL)! Add an MOV Arrester!` : `🛡️ Terminal Peak = ${fmt(peakEnd, 0)} kV (Safe below 480 kV BIL)!`,
        blown ? "danger" : "good",
      );
      addReadout(ctx, [
        ["Termination", state.term === "open" ? "Open Breaker (Γ=+1)" : state.term === "mov" ? "MOV ZnO Arrester" : "Matched Z₀"],
        ["Surge Peak at End", fmt(peakEnd, 0) + " kV", blown ? "var(--el-svg-coral)" : "var(--el-svg-green)"],
        ["BIL Margin", fmt(480 - peakEnd, 0) + " kV"],
      ]);
    }
    render();
  }

  // 8.6 (MS Extra) Wind-Turbine DFIG Doubly-Fed Slip Power
  function mountWindDfig(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Wind-turbine DFIG doubly-fed slip power", "0 0 640 400");
    ctx.stage.append(svg);

    const state = { rpm: 1450 }; // sync speed = 1200 RPM (6-pole 60Hz)
    const syncRpm = 1200;

    ctx.shape(svg, "rect", { x: 18, y: 18, width: 604, height: 364, rx: 22, fill: "#0f172a", stroke: "#334155", "stroke-width": 2 });
    ctx.shape(svg, "text", { x: 320, y: 44, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "#f8fafc", text: "DFIG Back-to-Back Converter: Holds Grid at 60.00 Hz Across Wind Speeds" });

    // Boxes: Rotor/Shaft -> Stator (Direct 60 Hz) & RSC-GSC Converter (Slip Power s*Ps)
    ctx.shape(svg, "rect", { x: 50, y: 118, width: 150, height: 115, rx: 14, fill: "#1e293b", stroke: "#38bdf8", "stroke-width": 2.5 });
    const rpmTxt = ctx.shape(svg, "text", { x: 125, y: 168, "text-anchor": "middle", "font-size": 18, "font-weight": 900, fill: "#38bdf8", text: "1450 RPM" });
    const slipTxt = ctx.shape(svg, "text", { x: 125, y: 198, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "#cbd5e1", text: "Slip s = −20.8%" });

    ctx.shape(svg, "rect", { x: 255, y: 74, width: 165, height: 82, rx: 14, fill: "#1e293b", stroke: "#4ade80", "stroke-width": 2.5 });
    const statorTxt = ctx.shape(svg, "text", { x: 337, y: 122, "text-anchor": "middle", "font-size": 14, "font-weight": 900, fill: "#4ade80", text: "Stator: 3.0 MW" });

    ctx.shape(svg, "rect", { x: 255, y: 184, width: 165, height: 82, rx: 14, fill: "#1e293b", stroke: "#facc15", "stroke-width": 2.5 });
    const rotorTxt = ctx.shape(svg, "text", { x: 337, y: 232, "text-anchor": "middle", "font-size": 13.5, "font-weight": 900, fill: "#facc15", text: "RSC: +0.62 MW" });

    ctx.shape(svg, "rect", { x: 465, y: 118, width: 135, height: 115, rx: 14, fill: "#1e293b", stroke: "#4ade80", "stroke-width": 2.5 });
    ctx.shape(svg, "text", { x: 532, y: 164, "text-anchor": "middle", "font-size": 16, "font-weight": 900, fill: "#4ade80", text: "60.00 Hz" });
    const netTxt = ctx.shape(svg, "text", { x: 532, y: 196, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "#f8fafc", text: "Net: 3.62 MW" });

    const rToX = (r) => 110 + ((r - 840) / 720) * 420;
    const xToR = (px) => clamp(840 + ((px - 110) / 420) * 720, 840, 1560);
    ctx.shape(svg, "line", { x1: 110, y1: 325, x2: 530, y2: 325, stroke: "#475569", "stroke-width": 6, "stroke-linecap": "round" });
    const rHandle = ctx.handle(svg, rToX(state.rpm), 325, {
      color: "#38bdf8",
      r: 13,
      hitR: 26,
      label: "ω",
      pulse: true,
      onDrag: {
        onMove(px) {
          state.rpm = xToR(px);
          render();
        },
      },
    });

    ctrlRow(ctx, [
      ctx.btn("Sub-Sync (900 RPM)", () => {
        state.rpm = 900;
        ctx.sfx.pop();
        render();
      }),
      ctx.btn("Sync (1200 RPM)", () => {
        state.rpm = 1200;
        ctx.sfx.chime();
        render();
      }),
      ctx.btn("Super-Sync (1500 RPM)", () => {
        state.rpm = 1500;
        ctx.sfx.win();
        render();
      }, { primary: true }),
    ]);

    function render() {
      moveHandle(rHandle, rToX(state.rpm), 325);
      const s = (syncRpm - state.rpm) / syncRpm;
      const pStator = 3.0; // MW
      const pRotor = -s * pStator; // positive exported in super-sync (s<0), imported in sub-sync (s>0)
      const pNet = pStator + pRotor;
      const fRotor = Math.abs(s * 60);

      rpmTxt.textContent = `${Math.round(state.rpm)} RPM`;
      slipTxt.textContent = `Slip s = ${fmt(s * 100, 1)}%`;
      statorTxt.textContent = `Stator: ${fmt(pStator, 2)} MW`;
      rotorTxt.textContent = `Rotor RSC: ${pRotor >= 0 ? "+" : ""}${fmt(pRotor, 2)} MW`;
      netTxt.textContent = `Grid: ${fmt(pNet, 2)} MW`;

      ctx.status(
        s < 0 ? `🌬️ Super-Sync! Both Stator (3.0 MW) and Rotor (+${fmt(pRotor, 2)} MW) export 60 Hz power!` : s > 0 ? `Sub-Sync: Rotor converter injects ${fmt(-pRotor, 2)} MW at ${fmt(fRotor, 1)} Hz to hold stator at 60 Hz!` : "Exact Synchronous 1200 RPM (DC rotor excitation)!",
        "good",
      );
      addReadout(ctx, [
        ["Slip s", `${fmt(s * 100, 1)}% (f_rot = ${fmt(fRotor, 1)} Hz)`],
        ["Converter Power", `${pRotor >= 0 ? "+" : ""}${fmt(pRotor, 2)} MW (Only ~30% rated!)`],
        ["Total Grid Output", fmt(pNet, 2) + " MW @ 60.00 Hz", "var(--el-svg-green)"],
      ]);
    }
    render();
  }

  // 8.7 (MS Extra) Submarine HVDC Cable Reactive Charging Limit
  function mountSubseaHvdc(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Submarine HVDC vs AC cable reactive charging limit", "0 0 640 400");
    ctx.stage.append(svg);

    const state = { lenKm: 90, mode: "AC" };
    const gx0 = 64, gx1 = 584, gy0 = 64, gy1 = 310;

    ctx.shape(svg, "rect", { x: 18, y: 18, width: 604, height: 364, rx: 22, fill: "#0f172a", stroke: "#334155", "stroke-width": 2 });
    ctx.shape(svg, "text", { x: 320, y: 44, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "#f8fafc", text: "Subsea Cable Active Power Capacity P_max(L) = √(S_rated² − Q_cap(L)²)" });
    ctx.shape(svg, "line", { x1: gx0, y1: gy1, x2: gx1, y2: gy1, stroke: "#475569", "stroke-width": 2 });

    const acCurve = ctx.shape(svg, "path", { d: "", fill: "none", stroke: "#f97316", "stroke-width": 3.5 });
    const dcCurve = ctx.shape(svg, "path", { d: "", fill: "none", stroke: "#4ade80", "stroke-width": 3.5, "stroke-dasharray": "6 5" });

    const lToX = (l) => gx0 + ((l - 10) / 170) * (gx1 - gx0);
    const xToL = (px) => clamp(10 + ((px - gx0) / (gx1 - gx0)) * 170, 10, 180);
    const lHandle = ctx.handle(svg, lToX(state.lenKm), 160, {
      color: "#38bdf8",
      r: 12,
      hitR: 26,
      label: "L",
      pulse: true,
      onDrag: {
        onMove(px) {
          state.lenKm = xToL(px);
          render();
        },
      },
    });

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "AC", label: "50 Hz Subsea AC" },
          { value: "DC", label: "HVDC Cable (ω = 0 ✓)" },
        ],
        state.mode,
        (v) => {
          state.mode = v;
          render();
        },
      ),
      ctx.btn("140 km Offshore Wind", () => {
        state.lenKm = 140;
        ctx.sfx.pop();
        render();
      }, { primary: true }),
    ]);

    function pMaxAc(km) {
      const sRated = 500; // MVA
      const qCap = km * 4.2; // 4.2 MVAR/km capacitive charging current
      return qCap >= sRated ? 0 : Math.sqrt(sRated * sRated - qCap * qCap);
    }

    function render() {
      let dAc = "", dDc = "";
      for (let i = 0; i <= 80; i++) {
        const km = 10 + (i / 80) * 170;
        const x = lToX(km);
        const yAc = gy1 - (pMaxAc(km) / 550) * (gy1 - gy0);
        const yDc = gy1 - (500 / 550) * (gy1 - gy0);
        dAc += (i === 0 ? "M " : " L ") + `${fmt(x, 1)} ${fmt(yAc, 1)}`;
        dDc += (i === 0 ? "M " : " L ") + `${fmt(x, 1)} ${fmt(yDc, 1)}`;
      }
      acCurve.setAttribute("d", dAc);
      dcCurve.setAttribute("d", dDc);

      const pNow = state.mode === "DC" ? 500 : pMaxAc(state.lenKm);
      const qNow = state.mode === "DC" ? 0 : state.lenKm * 4.2;
      moveHandle(lHandle, lToX(state.lenKm), gy1 - (pNow / 550) * (gy1 - gy0));

      ctx.status(
        state.mode === "DC" ? `✅ HVDC (ω = 0): Zero capacitive charging current! Full 500 MW delivered at ${fmt(state.lenKm, 0)} km!` : pNow < 50 ? `🛑 AC Cable Choked at ${fmt(state.lenKm, 0)} km! Reactive Q_cap fills 100% ampacity!` : `50 Hz AC at ${fmt(state.lenKm, 0)} km: Charging Q = ${fmt(qNow, 0)} MVAR leaves ${fmt(pNow, 0)} MW`,
        state.mode === "DC" ? "good" : pNow < 50 ? "danger" : "warn",
      );
      addReadout(ctx, [
        ["Cable Length", fmt(state.lenKm, 0) + " km"],
        ["Charging Q_cap", fmt(qNow, 0) + " MVAR"],
        ["Usable Real Power", fmt(pNow, 0) + " / 500 MW", pNow > 400 ? "var(--el-svg-green)" : "var(--el-svg-coral)"],
      ]);
    }
    render();
  }

  // 8.8 (PhD Extra) Microgrid Black-Start Synchronization
  function mountBlackStartSync(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Microgrid synchroscope black-start synchronization", "0 0 640 400");
    ctx.stage.append(svg);

    const state = { fMicro: 60.3, vMicro: 0.92, dThetaDeg: 35, breakerClosed: false };
    const cx = 215, cy = 200, R = 118;

    ctx.shape(svg, "rect", { x: 18, y: 18, width: 604, height: 364, rx: 22, fill: "#0f172a", stroke: "#334155", "stroke-width": 2 });
    ctx.shape(svg, "circle", { cx, cy, r: R, fill: "#1e293b", stroke: "#475569", "stroke-width": 3 });
    ctx.shape(svg, "path", { d: `M ${cx - 22} ${cy - R + 6} A ${R} ${R} 0 0 1 ${cx + 22} ${cy - R + 6}`, fill: "none", stroke: "#4ade80", "stroke-width": 8 });
    ctx.shape(svg, "text", { x: cx, y: 52, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "#f8fafc", text: "Synchroscope (Lock 12 O'Clock ±10°)" });
    const needle = ctx.shape(svg, "line", { x1: cx, y1: cy, x2: cx, y2: cy - 92, stroke: "#facc15", "stroke-width": 5, "stroke-linecap": "round" });
    ctx.shape(svg, "circle", { cx, cy, r: 10, fill: "#facc15" });

    // Right: Phase & Voltage delta meters
    ctx.shape(svg, "rect", { x: 385, y: 66, width: 218, height: 268, rx: 16, fill: "#1e293b", stroke: "#334155", "stroke-width": 2 });
    const syncLamp = ctx.shape(svg, "circle", { cx: 494, cy: 132, r: 28, fill: "#f87171", stroke: "#ffffff", "stroke-width": 2 });
    const syncTxt = ctx.shape(svg, "text", { x: 494, y: 185, "text-anchor": "middle", "font-size": 14, "font-weight": 900, fill: "#f87171", text: "Out of Sync" });
    const dvTxt = ctx.shape(svg, "text", { x: 494, y: 225, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "#cbd5e1", text: "ΔV = 0.08 pu" });
    const dfTxt = ctx.shape(svg, "text", { x: 494, y: 255, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "#cbd5e1", text: "Δf = +0.30 Hz" });

    // Voltage adjust handle on right
    const vHandle = ctx.handle(svg, 494, 295, {
      color: "#38bdf8",
      r: 12,
      hitR: 25,
      label: "V",
      pulse: true,
      onDrag: {
        onMove(px) {
          state.vMicro = clamp(0.8 + ((px - 410) / 168) * 0.4, 0.8, 1.2);
          state.breakerClosed = false;
        },
      },
    });

    ctrlRow(ctx, [
      ctx.btn("Match f & V (Zero Beat)", () => {
        state.fMicro = 60.02;
        state.vMicro = 1.0;
        state.dThetaDeg = 2;
        moveHandle(vHandle, 494, 295);
        ctx.sfx.chime();
      }),
      ctx.btn("Close Synchro-Breaker!", () => {
        const angErr = Math.abs((((state.dThetaDeg % 360) + 540) % 360) - 180);
        const good = Math.abs(state.fMicro - 60) < 0.1 && Math.abs(state.vMicro - 1) < 0.05 && angErr < 12;
        state.breakerClosed = true;
        if (good) ctx.sfx.win();
        else ctx.sfx.boing();
      }, { primary: true }),
    ]);

    rafLoop(ctx, (dt) => {
      if (!state.breakerClosed) {
        state.dThetaDeg = (state.dThetaDeg + (state.fMicro - 60.0) * 180 * dt) % 360;
      }
      const rad = ((state.dThetaDeg - 90) * Math.PI) / 180;
      needle.setAttribute("x2", fmt(cx + Math.cos(rad) * 92, 1));
      needle.setAttribute("y2", fmt(cy + Math.sin(rad) * 92, 1));

      const angNorm = ((state.dThetaDeg % 360) + 360) % 360;
      const angErr = angNorm > 180 ? angNorm - 360 : angNorm;
      const dv = Math.abs(state.vMicro - 1.0);
      const df = state.fMicro - 60.0;
      const inWindow = Math.abs(angErr) < 12 && dv < 0.05 && Math.abs(df) < 0.1;

      syncLamp.setAttribute("fill", inWindow ? "#4ade80" : "#ef4444");
      syncTxt.textContent = state.breakerClosed ? (inWindow ? "SYNCHRONIZED ✓" : "TRIP! Out-of-Phase") : inWindow ? "Ready to Close ✓" : "Wait for 12 O'Clock";
      syncTxt.setAttribute("fill", inWindow ? "#4ade80" : "#f87171");
      dvTxt.textContent = `ΔV = ${fmt(dv, 2)} pu (V = ${fmt(state.vMicro, 2)})`;
      dfTxt.textContent = `Δf = ${df >= 0 ? "+" : ""}${fmt(df, 2)} Hz`;

      ctx.status(
        state.breakerClosed
          ? inWindow ? "✅ Seamless Black-Start Tie! Zero inrush current!" : "💥 Closed out-of-phase! Massive transient torque spike!"
          : inWindow ? "🟢 Inside Sync Window! Tap Close Synchro-Breaker now!" : "Match frequency & voltage, then close right at 12 o'clock!",
        state.breakerClosed ? (inWindow ? "good" : "danger") : inWindow ? "good" : "",
      );
      addReadout(ctx, [
        ["Phase Error Δθ", fmt(angErr, 1) + "°"],
        ["Voltage Error ΔV", fmt(dv, 2) + " pu"],
        ["Slip Freq Δf", `${df >= 0 ? "+" : ""}${fmt(df, 2)} Hz`],
      ]);
    });
  }

  // 8.9 (PhD Extra) 5G Massive MIMO Beamforming Nulls
  function mountMassiveMimoNulls(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("5G Massive MIMO Zero-Forcing null steering", "0 0 640 400");
    ctx.stage.append(svg);

    const state = { userDeg: 20, intDeg: -22, mode: "ZF" };
    const ox = 320, oy = 315;

    ctx.shape(svg, "rect", { x: 18, y: 18, width: 604, height: 364, rx: 22, fill: "#0f172a", stroke: "#334155", "stroke-width": 2 });
    [90, 175, 240].forEach((r) => ctx.shape(svg, "path", { d: `M ${ox - r} ${oy} A ${r} ${r} 0 0 1 ${ox + r} ${oy}`, fill: "none", stroke: "#334155", "stroke-width": 1.3 }));

    const patternPath = ctx.shape(svg, "path", { d: "", fill: "rgba(56, 189, 248, 0.24)", stroke: "#38bdf8", "stroke-width": 3 });
    const uHandle = ctx.handle(svg, ox + 60, oy - 200, {
      color: "#4ade80",
      r: 13,
      hitR: 26,
      label: "UE",
      pulse: true,
      onDrag: {
        onMove(px, py) {
          state.userDeg = clamp((Math.atan2(px - ox, Math.max(25, oy - py)) * 180) / Math.PI, -60, 60);
          render();
        },
      },
    });
    const iHandle = ctx.handle(svg, ox - 80, oy - 190, {
      color: "#ef4444",
      r: 13,
      hitR: 26,
      label: "Int",
      onDrag: {
        onMove(px, py) {
          state.intDeg = clamp((Math.atan2(px - ox, Math.max(25, oy - py)) * 180) / Math.PI, -60, 60);
          render();
        },
      },
    });

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "MRT", label: "MRT (Max Signal Only)" },
          { value: "ZF", label: "Zero-Forcing (Steer Null ✓)" },
        ],
        state.mode,
        (v) => {
          state.mode = v;
          render();
        },
      ),
    ]);

    function render() {
      const thU = (state.userDeg * Math.PI) / 180;
      const thI = (state.intDeg * Math.PI) / 180;
      moveHandle(uHandle, ox + Math.sin(thU) * 215, oy - Math.cos(thU) * 215);
      moveHandle(iHandle, ox + Math.sin(thI) * 215, oy - Math.cos(thI) * 215);

      const N = 12; // 12-antenna ULA
      const steering = (th, n) => ({
        re: Math.cos(Math.PI * n * Math.sin(th)),
        im: Math.sin(Math.PI * n * Math.sin(th)),
      });

      // Compute complex weights w: MRT = h_U, ZF = h_U - proj_{h_I}(h_U)
      let dotRe = 0, dotIm = 0;
      for (let n = 0; n < N; n++) {
        const a = steering(thU, n), b = steering(thI, n); // conj(b)*a
        dotRe += b.re * a.re + b.im * a.im;
        dotIm += b.re * a.im - b.im * a.re;
      }
      const w = Array.from({ length: N }, (_, n) => {
        const a = steering(thU, n), b = steering(thI, n);
        if (state.mode === "MRT") return a;
        return {
          re: a.re - (dotRe * b.re - dotIm * b.im) / N,
          im: a.im - (dotRe * b.im + dotIm * b.re) / N,
        };
      });
      const normW = Math.max(1e-4, Math.sqrt(w.reduce((s, c) => s + c.re * c.re + c.im * c.im, 0)));

      function gainAt(th) {
        let gRe = 0, gIm = 0;
        for (let n = 0; n < N; n++) {
          const s = steering(th, n);
          gRe += (s.re * w[n].re + s.im * w[n].im) / normW;
          gIm += (s.re * w[n].im - s.im * w[n].re) / normW;
        }
        return Math.hypot(gRe, gIm) / Math.sqrt(N);
      }

      let d = `M ${ox} ${oy}`;
      for (let i = 0; i <= 180; i++) {
        const th = -Math.PI / 2 + (i / 180) * Math.PI;
        const g = gainAt(th);
        const r = clamp(g * 235, 0, 235);
        d += ` L ${fmt(ox + Math.sin(th) * r, 1)} ${fmt(oy - Math.cos(th) * r, 1)}`;
      }
      patternPath.setAttribute("d", d + " Z");

      const gUser = gainAt(thU);
      const gInt = Math.max(1e-4, gainAt(thI));
      const sinrDb = 20 * Math.log10(gUser / gInt);

      ctx.status(
        state.mode === "ZF" ? `✅ Zero-Forcing Null Placed on Interferer! Interference Rejection = ${fmt(sinrDb, 1)} dB` : `MRT focuses on User (${fmt(state.userDeg, 0)}°), Rejection = ${fmt(sinrDb, 1)} dB`,
        sinrDb > 25 ? "good" : "warn",
      );
      addReadout(ctx, [
        ["Precoder", state.mode === "ZF" ? "Zero-Forcing (Orthogonal)" : "MRT (Matched Filter)"],
        ["Target / Null", `${fmt(state.userDeg, 0)}° / ${fmt(state.intDeg, 0)}°`],
        ["User / Int Ratio", fmt(sinrDb, 1) + " dB", sinrDb > 25 ? "var(--el-svg-green)" : "var(--el-svg-amber)"],
      ]);
    }
    render();
  }

  S.registerUnit("electrical", "u8-extra-case-studies", [
    {
      id: "hoover-dam-governor",
      tier: "3-6",
      isExtra: true,
      icon: "🌊",
      title: "Hoover Dam 60.00 Hz Governor",
      prompt: "Open and close the penstock water gate to hold the spinning dam generator right at 60.00 Hz!",
      speech: {
        en: "Slide the water gate handle at Hoover Dam to match city electricity demand and keep the spinning generator at sixty hertz.",
        fr: "Ouvre ou ferme la vanne d'eau du barrage pour maintenir la fréquence exacte de soixante hertz.",
        zh: "拖动水电站闸门手柄调节水流量，让水轮发电机与城市用电平衡并稳住 60.00 赫兹。",
        yue: "拖動水壩水閘手柄調節水量，令發電機同城市用電平衡並穩住 60.00 赫茲。",
      },
      biggerIdea: {
        summary: "When everyone turns on air conditioners, the city pulls harder on dam turbines and slows them down! Governors open water gates wider to push back and lock grid frequency at 60.00 Hz.",
        formula: "df / dt = (P_water − P_city) / (2 H S)",
        note: "Try switching to Hot Evening (800 MW) and watch frequency drop until you open the water gate!",
      },
      mount: mountHooverGovernor,
    },
    {
      id: "ev-800v-sic-inverter",
      tier: "7-12",
      isExtra: true,
      icon: "🏎️",
      title: "EV 800V SiC & Regen Braking",
      prompt: "Drag throttle vs regen pedal to drive 800 V SiC inverter phases and recapture hill energy!",
      speech: {
        en: "Slide between throttle acceleration and regenerative braking to compare 800 volt and 400 volt electric vehicle drivetrains.",
        fr: "Alterne entre accélération et freinage régénératif pour comparer les architectures 800 volts et 400 volts.",
        zh: "拖动油门与能量回收制动踏板，对比 800 伏碳化硅平台如何减半母线电流并回收下坡动能。",
        yue: "拖動加速同動能回收腳踏，比較 800 伏特碳化矽架構點樣減半電流同充電。",
      },
      biggerIdea: {
        summary: "Doubling an EV battery from 400 V to 800 V delivers the same horsepower with HALF the current—cutting copper cable heat losses (I²R) by 4× and enabling ultra-fast charging!",
        formula: "I_bus = P / V_bus   |   P_cable_loss = I_bus² R ∝ 1 / V_bus²",
        note: "Dragging left into Regen turns the motor into a generator recharging the battery.",
      },
      mount: mountEv800vSic,
    },
    {
      id: "starlink-phased-beam",
      tier: "hs",
      isExtra: true,
      icon: "🛰️",
      title: "Starlink LEO Phased Tracking",
      prompt: "Drag the orbiting LEO satellite overhead as the dish steers electronic beams to hold link lock!",
      speech: {
        en: "Watch a flat phased-array dish steer its radio beam electronically to track a fast-moving low Earth orbit satellite.",
        fr: "Observe une antenne plate orienter électroniquement son faisceau pour suivre un satellite en orbite basse.",
        zh: "看平板相控阵天线如何用纯电子波束跟踪高速掠过的低轨卫星，无需机械转动。",
        yue: "睇吓平板相控陣天線點樣用純電子掃描波束追蹤高速飛過嘅低軌衛星。",
      },
      biggerIdea: {
        summary: "Low-Earth-Orbit satellites zip horizon-to-horizon in minutes. Instead of noisy motorized dishes, hundreds of tiny patch antennas shift phase Δφ = (2πd/λ) sin θ to steer the beam in microseconds!",
        formula: "Δφ = (2π d / λ) sin θ_sat(t)",
        note: "Drag the satellite past ±52° to see the elevation limit where handoff to the next satellite occurs.",
      },
      mount: mountStarlinkTracking,
    },
    {
      id: "blackout-n1-cascade",
      tier: "ug",
      isExtra: true,
      icon: "🚨",
      title: "Challenge: Stop N-1 Blackout!",
      prompt: "Trip Line 1–2 and rapidly shed load or re-dispatch before thermal overload cascades across all 3 buses!",
      speech: {
        en: "Trip line one to two to simulate an N minus one fault, then re-dispatch generation to stop a cascading blackout.",
        fr: "Déclenche la ligne 1-2 pour simuler un défaut N-1 puis réajuste les centrales pour éviter le black-out.",
        zh: "断开 1-2 号输电线模拟 N-1 故障，迅速重新分配发电出力防止剩余线路热过载引发连锁停电。",
        yue: "斷開 1-2 號輸電線模擬 N-1 故障，再迅速調度發電量防止連鎖大停電。",
      },
      biggerIdea: {
        summary: "Real grids must survive any single sudden line or generator outage (N−1 Security). When Line 1–2 trips, all 110 MW from Bus 1 slams onto Line 1–3 unless Bus 2 picks up slack!",
        formula: "|F_ij^{(k)}| ≤ F_ij^max   ∀ contingency k ∈ {1..N}",
        note: "Try tripping Line 1–2 first, then hit Re-Dispatch Gen2 +30 MW to rescue the grid!",
      },
      mount: mountBlackoutChallenge,
    },
    {
      id: "lightning-arrester-surge",
      tier: "ug",
      isExtra: true,
      icon: "⚡",
      title: "Traveling Surge & MOV Arrester",
      prompt: "Fire a 400 kV traveling surge into an Open End vs MOV Surge Arrester to clamp voltage safely!",
      speech: {
        en: "Scrub time as a 400 kilovolt lightning surge races down a transmission line and reflects off an open end or an MOV surge arrester.",
        fr: "Fais défiler le temps pour voir une onde de foudre de 400 kV doubler en bout ouvert ou être écrêtée par un parafoudre MOV.",
        zh: "拖动时间观察 400 千伏雷电行波在开路端全反射电压翻倍，与氧化锌避雷器安全钳位的对比。",
        yue: "拖動時間睇 400 千伏雷電行波喺開路端反射升壓一倍，同埋 MOV 避雷器安全鉗位。",
      },
      biggerIdea: {
        summary: "At an open circuit breaker (Γ_V = +1), an incoming 400 kV lightning wave reflects in-phase and DOUBLES to 800 kV—shattering transformer insulation! Metal-Oxide Varistors (MOV) clamp surges below BIL.",
        formula: "Γ_V = (Z_L − Z₀) / (Z_L + Z₀)   |   V_open = 2 V_inc",
        note: "Every substation places MOV arresters right beside power transformers for this exact reason.",
      },
      mount: mountLightningArrester,
    },
    {
      id: "wind-dfig-slip-power",
      tier: "ms",
      isExtra: true,
      icon: "🌬️",
      title: "Wind DFIG Doubly-Fed Slip",
      prompt: "Drag rotor wind speed from sub-sync to super-sync while RSC rotor power holds stator at 60 Hz!",
      speech: {
        en: "Sweep wind turbine speed below and above synchronous RPM to see how a doubly-fed induction generator holds stator frequency locked at 60 hertz.",
        fr: "Fais varier la vitesse du rotor autour du synchronisme pour voir la MADA maintenir la fréquence statorique à 60 hertz.",
        zh: "在亚同步与超同步转速间拖动风电机组，看双馈感应发电机如何用小容量转子变流器稳住定子 60 赫兹。",
        yue: "喺亞同步同超同步轉速之間拖動風機，睇雙饋感應發電機點樣用轉子變流器穩住 60 赫茲。",
      },
      biggerIdea: {
        summary: "A Doubly-Fed Induction Generator (DFIG) connects the stator straight to the 60 Hz grid and feeds the rotor with a tiny slip-frequency converter (~30% rating)! It captures variable wind energy at constant grid frequency.",
        formula: "f_stator = f_mech + f_rotor = 60.00 Hz   |   P_rotor = −s · P_stator",
        note: "Notice P_rotor reverses sign cleanly right as the rotor crosses 1200 RPM!",
      },
      mount: mountWindDfig,
    },
    {
      id: "submarine-hvdc-charging",
      tier: "ms",
      isExtra: true,
      icon: "🌊",
      title: "Subsea HVDC Cable Limit",
      prompt: "Drag undersea cable length 20→180 km in 50 Hz AC vs HVDC to beat reactive charging saturation!",
      speech: {
        en: "Extend an undersea cable from 20 to 180 kilometers and compare 50 hertz AC capacitive saturation against lossless HVDC.",
        fr: "Allonge un câble sous-marin jusqu'à 180 kilomètres et compare la saturation capacitive en AC au transport HVDC.",
        zh: "把海底电缆从 20 公里拉长到 180 公里，对比工频交流充电无功耗尽载流量与高压直流输电的优势。",
        yue: "將海底電纜拉長到 180 公里，對比 50 赫茲交流電容無功飽和同埋 HVDC 高壓直流輸電。",
      },
      biggerIdea: {
        summary: "Undersea cables wrap insulation tightly between conductor and seawater, creating huge capacitance! Above ~100 km, 50 Hz AC charging current I_c = ωCVL eats 100% of the cable's current limit, forcing offshore wind farms to use HVDC (ω = 0)!",
        formula: "I_c = ω C V L   |   P_max = √(S_rated² − Q_cap²)",
        note: "Notice DC has frequency ω = 0, so zero steady-state capacitive charging current flows.",
      },
      mount: mountSubseaHvdc,
    },
    {
      id: "microgrid-black-start",
      tier: "phd",
      isExtra: true,
      icon: "🔋",
      title: "Microgrid Black-Start Sync",
      prompt: "Match frequency Δf, voltage ΔV, and phase angle Δθ → 0° before closing the main synchro-breaker!",
      speech: {
        en: "Match islanded microgrid voltage and frequency to the utility grid, then close the breaker right as the synchroscope needle passes twelve o'clock.",
        fr: "Aligne tension et fréquence du micro-réseau puis ferme le disjoncteur au passage à midi du synchronoscope.",
        zh: "把微电网电压和频率调至与主网同步，在同步表指针经过正上方 0 度窗口时合闸并网。",
        yue: "調啱微電網電壓同頻率，等同步表指針行過十二點位置時即刻合閘並網。",
      },
      biggerIdea: {
        summary: "Closing a breaker when microgrid and utility sine waves are 180° out of phase creates a 2.0 pu voltage shock across a tiny reactance! Matching Δf, ΔV, and Δθ → 0° enables bumpless reconnection.",
        formula: "ΔV_sync = 2 V |sin(Δθ / 2)|   (Close when |Δθ| < 12°, ΔV < 0.05 pu)",
        note: "Try tapping Match f & V first, then hit Close Synchro-Breaker when the lamp turns green!",
      },
      mount: mountBlackStartSync,
    },
    {
      id: "massive-mimo-nulls",
      tier: "phd",
      isExtra: true,
      icon: "📶",
      title: "5G Massive MIMO Null Steering",
      prompt: "Drag User & Interferer angles—activate Zero-Forcing precoding to steer deep nulls onto interferers!",
      speech: {
        en: "Drag the target user and interferer positions, then switch from MRT to Zero-Forcing precoding to carve deep interference nulls.",
        fr: "Déplace l'utilisateur et l'interféreur puis active le précodage Zero-Forcing pour diriger un zéro profond vers l'interférence.",
        zh: "拖动目标用户与干扰源方位角，切换最大比传输与迫零预编码，在干扰方向上精确挖出深零陷。",
        yue: "拖動目標用戶同干擾源方向角，切換迫零預編碼喺干擾方向精準挖出深零陷。",
      },
      biggerIdea: {
        summary: "5G Massive MIMO base stations serve dozens of users on the exact same frequency simultaneously! Zero-Forcing precoding W = Hᴴ(H Hᴴ)⁻¹ aims a bright main lobe at your phone while placing mathematically exact zero-gain nulls onto neighbors.",
        formula: "W_ZF = Hᴴ (H Hᴴ)⁻¹   ⇒   h_j w_i = δ_{ij}",
        note: "Switch between MRT and Zero-Forcing to watch the polar lobe dip cleanly to zero right at the red Int handle!",
      },
      mount: mountMassiveMimoNulls,
    },
  ]);
})();
