/* Unit 5 (Master's): Automotive Control, Thermal & Hybrid (8 chapters). */
(() => {
  const S = window.StemStudio;
  const K = window.BabyCarsKit;
  const { clamp, lerp, safeDiv, fmt, wrapCtx, moveHandle, setReadout, ctrlRow, pathFromPoints, drawArrow, callout, makeSvgButton } = K;

  // 5.1 (Preserved): Hybrid Planetary eCVT
  function mountHybridEcvt(ctx) {
    const svg = ctx.svg("Hybrid Planetary Gearset, Speed Nomogram, and Energy Flow");
    ctx.stage.append(svg);

    let throttle = 40;
    let brake = 10;
    let angleR = 0;
    let angleS = 0;
    let rafId = null;
    let last = performance.now();

    ctx.shape(svg, "rect", { x: 14, y: 16, width: 284, height: 248, rx: 16, fill: "var(--surface-low)", stroke: "var(--line)" });
    ctx.shape(svg, "text", { x: 156, y: 38, "text-anchor": "middle", "font-size": 11.5, "font-weight": 800 }, "Planetary Split (Ring=MG2, Sun=MG1)");
    const ringG = ctx.shape(svg, "circle", { cx: 156, cy: 148, r: 86, fill: "none", stroke: "#0284c7", "stroke-width": 16, "stroke-dasharray": "14 6" });
    const carrierG = ctx.shape(svg, "g", {});
    [0, 1, 2, 3].forEach((i) => {
      const a = (i * Math.PI) / 2;
      ctx.shape(carrierG, "circle", { cx: 156 + Math.cos(a) * 52, cy: 148 + Math.sin(a) * 52, r: 19, fill: "#f97316", stroke: "#fff", "stroke-width": 2 });
    });
    const sunG = ctx.shape(svg, "circle", { cx: 156, cy: 148, r: 28, fill: "#7c3aed", stroke: "#fff", "stroke-width": 3, "stroke-dasharray": "8 4" });
    ctx.shape(svg, "text", { x: 156, y: 152, "text-anchor": "middle", "font-size": 11, "font-weight": 800, fill: "#fff" }, "MG1");

    ctx.shape(svg, "rect", { x: 16, y: 274, width: 280, height: 110, rx: 16, fill: "var(--surface-low)", stroke: "var(--line)" });
    ctx.shape(svg, "rect", { x: 46, y: 300, width: 92, height: 12, rx: 6, fill: "#cbd5e1" });
    ctx.shape(svg, "rect", { x: 174, y: 300, width: 92, height: 12, rx: 6, fill: "#cbd5e1" });
    ctx.shape(svg, "text", { x: 92, y: 356, "text-anchor": "middle", "font-size": 12, "font-weight": 800 }, "Throttle %");
    ctx.shape(svg, "text", { x: 220, y: 356, "text-anchor": "middle", "font-size": 12, "font-weight": 800 }, "Brake Regen %");

    const thrHandle = ctx.handle(svg, 0, 0, {
      color: "var(--success)",
      r: 13,
      hitR: 24,
      attrs: { "aria-label": "Drag hybrid throttle pedal" },
      onDrag: {
        onMove(x) {
          throttle = Math.round(clamp((x - 46) / 92, 0, 1) * 100);
          if (throttle > 0) brake = 0;
          render();
        },
      },
    });
    const brkHandle = ctx.handle(svg, 0, 0, {
      color: "var(--coral)",
      r: 13,
      hitR: 24,
      attrs: { "aria-label": "Drag hybrid brake regen pedal" },
      onDrag: {
        onMove(x) {
          brake = Math.round(clamp((x - 174) / 92, 0, 1) * 100);
          if (brake > 0) throttle = 0;
          render();
        },
      },
    });

    ctx.shape(svg, "rect", { x: 310, y: 16, width: 314, height: 368, rx: 16, fill: "var(--surface-low)", stroke: "var(--line)" });
    ctx.shape(svg, "text", { x: 467, y: 38, "text-anchor": "middle", "font-size": 13, "font-weight": 800 }, "Speed Nomogram & Energy Flow");

    const xSun = 360, xCar = 516, xRing = 576;
    [
      { x: xSun, lbl: "MG1", sub: "Sun" },
      { x: xCar, lbl: "ICE", sub: "Carrier" },
      { x: xRing, lbl: "MG2", sub: "Ring" },
    ].forEach((ax) => {
      ctx.shape(svg, "line", { x1: ax.x, y1: 58, x2: ax.x, y2: 228, stroke: "var(--line-strong)", "stroke-width": 2.5 });
      ctx.shape(svg, "text", { x: ax.x, y: 244, "text-anchor": "middle", "font-size": 11, "font-weight": 800 }, ax.lbl);
      ctx.shape(svg, "text", { x: ax.x, y: 257, "text-anchor": "middle", "font-size": 10, "font-weight": 700, fill: "var(--car-svg-muted)" }, ax.sub);
    });
    ctx.shape(svg, "line", { x1: 340, y1: 186, x2: 594, y2: 186, stroke: "var(--muted)", "stroke-width": 1.5, "stroke-dasharray": "4 4" });
    const nomoLine = ctx.shape(svg, "line", { stroke: "var(--accent)", "stroke-width": 4 });
    const dotS = ctx.shape(svg, "circle", { cx: xSun, cy: 186, r: 7, fill: "#7c3aed" });
    const dotC = ctx.shape(svg, "circle", { cx: xCar, cy: 186, r: 7, fill: "#f97316" });
    const dotR = ctx.shape(svg, "circle", { cx: xRing, cy: 186, r: 7, fill: "#0284c7" });

    ctx.shape(svg, "rect", { x: 332, y: 274, width: 80, height: 54, rx: 10, fill: "#c2410c" });
    ctx.shape(svg, "text", { x: 372, y: 306, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "#fff" }, "ICE");
    ctx.shape(svg, "rect", { x: 432, y: 274, width: 74, height: 54, rx: 10, fill: "#047857" });
    ctx.shape(svg, "text", { x: 469, y: 306, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "#fff" }, "HV Batt");
    ctx.shape(svg, "rect", { x: 526, y: 274, width: 78, height: 54, rx: 10, fill: "#0369a1" });
    ctx.shape(svg, "text", { x: 565, y: 306, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "#fff" }, "Wheels");
    const flowTxt = ctx.shape(svg, "text", { x: 467, y: 356, "text-anchor": "middle", "font-size": 13, "font-weight": 800 }, "Power Split");

    function kinematics() {
      const rho = 2.6;
      const net = throttle - brake;
      let rpmR = 0, rpmC = 0;
      if (net < 0) { rpmR = Math.round(1400 - Math.abs(net) * 8); rpmC = 0; }
      else if (net <= 25) { rpmR = Math.round(net * 38); rpmC = 0; }
      else { rpmR = Math.round(950 + (net - 25) * 34); rpmC = Math.round(1100 + (net - 25) * 36); }
      const rpmS = Math.round((1 + rho) * rpmC - rho * rpmR);
      const mode = net < 0 ? "Regen Braking (Batt +kW)" : net <= 25 ? "EV Electric Only" : "Hybrid Power-Split";
      return { rpmR, rpmC, rpmS, mode, net };
    }

    function tick(now) {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const k = kinematics();
      angleR = (angleR + dt * k.rpmR * 0.08) % 360;
      angleS = (angleS + dt * k.rpmS * 0.08) % 360;
      ringG.setAttribute("transform", `rotate(${angleR.toFixed(1)} 156 148)`);
      sunG.setAttribute("transform", `rotate(${angleS.toFixed(1)} 156 148)`);
      carrierG.setAttribute("transform", `rotate(${((angleR + angleS) * 0.2).toFixed(1)} 156 148)`);
      rafId = requestAnimationFrame(tick);
    }
    rafId = requestAnimationFrame(tick);
    ctx.onCleanup(() => cancelAnimationFrame(rafId));

    function render() {
      thrHandle.setAttribute("transform", `translate(${(46 + (throttle / 100) * 92).toFixed(1)},306)`);
      brkHandle.setAttribute("transform", `translate(${(174 + (brake / 100) * 92).toFixed(1)},306)`);
      const k = kinematics();
      const mapY = (rpm) => 186 - (rpm / 5000) * 92;
      const yS = mapY(k.rpmS), yC = mapY(k.rpmC), yR = mapY(k.rpmR);
      dotS.setAttribute("cy", yS.toFixed(1));
      dotC.setAttribute("cy", yC.toFixed(1));
      dotR.setAttribute("cy", yR.toFixed(1));
      nomoLine.setAttribute("x1", xSun);
      nomoLine.setAttribute("y1", yS.toFixed(1));
      nomoLine.setAttribute("x2", xRing);
      nomoLine.setAttribute("y2", yR.toFixed(1));

      flowTxt.textContent = k.net < 0
        ? `Wheels → HV Batt (+${Math.round(Math.abs(k.net) * 0.45)} kW Regen)`
        : k.net <= 25
        ? `HV Batt → MG2 Wheels (${Math.round(k.net * 0.9)} kW EV)`
        : `ICE + Batt → Wheels (${Math.round(k.net * 1.4)} kW)`;

      ctx.status(k.mode, k.net < 0 ? "good" : "");
      setReadout(ctx, [
        ["Mode", k.mode],
        ["MG1 / ICE / MG2", `${k.rpmS} / ${k.rpmC} / ${k.rpmR} RPM`],
        ["Pedals", `Thr ${throttle}% · Brk ${brake}%`],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("⚡ EV Launch", () => { throttle = 20; brake = 0; ctx.sfx.pop(); render(); }),
      ctx.btn("🏎️ Full Merge", () => { throttle = 88; brake = 0; ctx.sfx.pop(); render(); }),
      ctx.btn("♻️ Regen Brake", () => { throttle = 0; brake = 75; ctx.sfx.chime(); render(); }, { primary: true }),
    ]);

    render();
  }

  // 5.2 (Preserved): EV High-Voltage Safety
  function mountEvHvSafety(ctx) {
    const svg = ctx.svg("EV High-Voltage Lockout/Tagout Sequence");
    ctx.stage.append(svg);

    let glovesOn = false, msdPulled = false, busVolts = 400, meterChecked = false, lidOpen = false, hazardMsg = "", timer = null;

    const gloveBtn = ctx.shape(svg, "g", { style: "cursor:pointer" });
    const gloveBox = ctx.shape(gloveBtn, "rect", { x: 20, y: 24, width: 156, height: 100, rx: 14, fill: "var(--surface-low)", stroke: "var(--accent)", "stroke-width": 2.5 });
    ctx.shape(gloveBtn, "text", { x: 98, y: 66, "text-anchor": "middle", "font-size": 28 }, "🧤");
    const gloveLbl = ctx.shape(gloveBtn, "text", { x: 98, y: 102, "text-anchor": "middle", "font-size": 12, "font-weight": 800 }, "1. Class-0 Gloves");
    makeSvgButton(gloveBtn, "Put on Class-0 1000V gloves", () => { glovesOn = true; hazardMsg = ""; ctx.sfx.pop(); render(); });

    ctx.shape(svg, "rect", { x: 196, y: 24, width: 200, height: 150, rx: 16, fill: "#1e293b", stroke: "#f97316", "stroke-width": 3 });
    ctx.shape(svg, "text", { x: 296, y: 50, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "#fff" }, "400V Traction Pack");
    const msdBtn = ctx.shape(svg, "g", { style: "cursor:pointer" });
    const msdRect = ctx.shape(msdBtn, "rect", { x: 246, y: 74, width: 100, height: 70, rx: 12, fill: "#c2410c", stroke: "#fff", "stroke-width": 2.5 });
    const msdTxt = ctx.shape(msdBtn, "text", { x: 296, y: 114, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "#fff" }, "2. Pull MSD");
    makeSvgButton(msdBtn, "Pull orange manual service disconnect", () => {
      if (!glovesOn) { hazardMsg = "Put on 1000V Class-0 insulated gloves BEFORE touching the MSD!"; ctx.sfx.boing(); render(); return; }
      if (!msdPulled) { msdPulled = true; hazardMsg = ""; ctx.sfx.whoosh(); render(); }
    });

    ctx.shape(svg, "rect", { x: 416, y: 24, width: 204, height: 150, rx: 16, fill: "var(--surface-low)", stroke: "var(--line)" });
    ctx.shape(svg, "text", { x: 518, y: 50, "text-anchor": "middle", "font-size": 13, "font-weight": 800 }, "3. DC Bus Bleed-Down");
    const capVoltTxt = ctx.shape(svg, "text", { x: 518, y: 108, "text-anchor": "middle", "font-size": 30, "font-weight": 800, fill: "#dc2626" }, "400 V");
    const capSubTxt = ctx.shape(svg, "text", { x: 518, y: 140, "text-anchor": "middle", "font-size": 12, "font-weight": 700 }, "Capacitors Charged");

    ctx.shape(svg, "rect", { x: 20, y: 196, width: 600, height: 184, rx: 18, fill: "var(--surface-low)", stroke: "var(--line)" });
    const invBtn = ctx.shape(svg, "g", { style: "cursor:pointer" });
    const invBox = ctx.shape(invBtn, "rect", { x: 260, y: 222, width: 320, height: 136, rx: 14, fill: "#c2410c", stroke: "#7c2d12", "stroke-width": 3 });
    const invTxt = ctx.shape(invBtn, "text", { x: 420, y: 296, "text-anchor": "middle", "font-size": 16, "font-weight": 800, fill: "#fff" }, "5. Open HV Inverter Cover");
    makeSvgButton(invBtn, "Open HV inverter cover", () => {
      if (!msdPulled || busVolts > 5) { hazardMsg = `ARC FLASH HAZARD! DC Bus is still at ${Math.round(busVolts)} V!`; ctx.sfx.boing(); render(); return; }
      if (!meterChecked) { hazardMsg = "Verify 0 V with the multimeter probes first before unbolting!"; ctx.sfx.boing(); render(); return; }
      lidOpen = true; hazardMsg = ""; ctx.sfx.win(); render();
    });

    const meterBtn = ctx.shape(svg, "g", { style: "cursor:pointer" });
    ctx.shape(meterBtn, "rect", { x: 44, y: 222, width: 184, height: 136, rx: 14, fill: "#eab308", stroke: "#713f12", "stroke-width": 2.5 });
    ctx.shape(meterBtn, "rect", { x: 64, y: 238, width: 144, height: 48, rx: 8, fill: "#0f172a" });
    const meterScreen = ctx.shape(meterBtn, "text", { x: 136, y: 270, "text-anchor": "middle", "font-size": 20, "font-weight": 800, fill: "#4ade80" }, "--- V");
    ctx.shape(meterBtn, "text", { x: 136, y: 322, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "#0f172a" }, "4. Tap Verify 0V");
    makeSvgButton(meterBtn, "Verify zero volts with multimeter", () => {
      if (!glovesOn || !msdPulled) { hazardMsg = "Wear gloves and pull MSD before probing the bus!"; ctx.sfx.boing(); render(); return; }
      meterChecked = busVolts <= 5;
      ctx.sfx.chime();
      render();
    });

    timer = setInterval(() => {
      if (msdPulled && busVolts > 0.2) {
        busVolts = busVolts * 0.78;
        if (busVolts < 0.8) busVolts = 0;
        render();
      }
    }, 160);
    ctx.onCleanup(() => clearInterval(timer));

    function render() {
      gloveBox.setAttribute("fill", glovesOn ? "var(--success-soft)" : "var(--surface-low)");
      gloveLbl.textContent = glovesOn ? "1. Gloves ON" : "1. Class-0 Gloves";
      msdRect.setAttribute("fill", msdPulled ? "#475569" : "#c2410c");
      msdTxt.textContent = msdPulled ? "MSD Removed" : "2. Pull MSD";

      capVoltTxt.textContent = `${Math.round(busVolts)} V`;
      capVoltTxt.setAttribute("fill", busVolts <= 5 ? "var(--car-svg-green)" : busVolts < 50 ? "var(--car-svg-amber)" : "var(--car-svg-coral)");
      capSubTxt.textContent = busVolts <= 5 ? "Zero-Energy Reached" : msdPulled ? "Bleeding via resistor…" : "Live 400V DC Bus";

      meterScreen.textContent = meterChecked ? "0.0 V OK" : msdPulled ? `${Math.round(busVolts)} V` : "--- V";
      invBox.setAttribute("fill", lidOpen ? "#047857" : "#c2410c");
      invTxt.textContent = lidOpen ? "Safe! SiC Inverter Exposed" : "5. Open HV Inverter Cover";

      if (lidOpen) ctx.status("EV Lockout/Tagout complete — verified 0 V safe to service!", "good");
      else if (hazardMsg) ctx.status(hazardMsg, "danger");
      else ctx.status(`Bus: ${Math.round(busVolts)} V · Complete steps 1→5 in order`);

      setReadout(ctx, [
        ["PPE Gloves", glovesOn ? "Class-0 1000V ON" : "Not worn"],
        ["MSD Plug", msdPulled ? "Pulled & Tagged" : "Inserted (LIVE)"],
        ["DC Bus Voltage", `${Math.round(busVolts)} V ${meterChecked ? "(Verified)" : ""}`],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("↺ Reset LOTO", () => {
        glovesOn = false; msdPulled = false; busVolts = 400; meterChecked = false; lidOpen = false; hazardMsg = "";
        ctx.sfx.pop(); render();
      }),
    ]);

    render();
  }

  // 5.3 (Preserved): EV Inverter, BMS & Cell Balancing
  function mountEvBmsInverter(ctx) {
    const svg = ctx.svg("EV Battery Management System Balancing and 3-Phase PMSM Inverter");
    ctx.stage.append(svg);

    let cells = [3.94, 4.14, 3.88, 4.07];
    let bleeders = [false, false, false, false];
    let pwmMode = "off";
    let rotorDeg = 0;
    let rafId = null;
    let last = performance.now();

    ctx.shape(svg, "rect", { x: 16, y: 18, width: 294, height: 364, rx: 18, fill: "var(--surface-low)", stroke: "var(--line)" });
    ctx.shape(svg, "text", { x: 163, y: 42, "text-anchor": "middle", "font-size": 14, "font-weight": 800 }, "1. Li-Ion BMS Cell Balancing");

    const cellBars = cells.map((_, i) => {
      const y = 66 + i * 74;
      ctx.shape(svg, "rect", { x: 34, y, width: 176, height: 56, rx: 10, fill: "var(--surface)", stroke: "var(--line)" });
      const fill = ctx.shape(svg, "rect", { x: 38, y: y + 4, width: 100, height: 48, rx: 8, fill: "var(--accent)", opacity: 0.24 });
      const txt = ctx.shape(svg, "text", { x: 122, y: y + 34, "text-anchor": "middle", "font-size": 15, "font-weight": 800 }, "4.00 V");
      const btnG = ctx.shape(svg, "g", { style: "cursor:pointer" });
      const btnRect = ctx.shape(btnG, "rect", { x: 222, y: y + 4, width: 72, height: 48, rx: 10, fill: "#475569" });
      const btnTxt = ctx.shape(btnG, "text", { x: 258, y: y + 33, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "#fff" }, "Bleed");
      makeSvgButton(btnG, `Toggle bleeder resistor on cell ${i + 1}`, () => {
        bleeders[i] = !bleeders[i];
        ctx.sfx.pop();
        render();
      });
      return { fill, txt, btnRect, btnTxt };
    });

    ctx.shape(svg, "rect", { x: 324, y: 18, width: 300, height: 364, rx: 18, fill: "var(--surface-low)", stroke: "var(--line)" });
    ctx.shape(svg, "text", { x: 474, y: 42, "text-anchor": "middle", "font-size": 14, "font-weight": 800 }, "2. 3-Phase SiC PMSM Vector");

    ctx.shape(svg, "circle", { cx: 474, cy: 174, r: 90, fill: "#1e293b", stroke: "#475569", "stroke-width": 4 });
    const fluxArrow = ctx.shape(svg, "line", { x1: 474, y1: 174, x2: 474, y2: 104, stroke: "#facc15", "stroke-width": 5, "stroke-linecap": "round" });
    const rotorG = ctx.shape(svg, "g", {});
    ctx.shape(rotorG, "circle", { cx: 474, cy: 174, r: 46, fill: "#cbd5e1", stroke: "#0f172a", "stroke-width": 2 });
    ctx.shape(rotorG, "rect", { x: 468, y: 132, width: 12, height: 42, fill: "#ef4444" });
    ctx.shape(rotorG, "rect", { x: 468, y: 174, width: 12, height: 42, fill: "#3b82f6" });

    const waveU = ctx.shape(svg, "path", { fill: "none", stroke: "#ef4444", "stroke-width": 2.5 });
    const waveV = ctx.shape(svg, "path", { fill: "none", stroke: "#10b981", "stroke-width": 2.5 });
    const waveW = ctx.shape(svg, "path", { fill: "none", stroke: "#3b82f6", "stroke-width": 2.5 });

    function step(now) {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      let changed = false;
      const minV = Math.min(...cells);
      for (let i = 0; i < 4; i++) {
        if (bleeders[i] && cells[i] > minV + 0.002) {
          cells[i] = Math.max(minV, cells[i] - dt * 0.08);
          changed = true;
        } else if (bleeders[i] && cells[i] <= minV + 0.002) {
          bleeders[i] = false;
          changed = true;
        }
      }
      if (pwmMode !== "off") {
        const speed = pwmMode === "svpwm" ? 260 : 190;
        rotorDeg = (rotorDeg + dt * speed) % 360;
        changed = true;
      }
      if (changed) render();
      rafId = requestAnimationFrame(step);
    }
    rafId = requestAnimationFrame(step);
    ctx.onCleanup(() => cancelAnimationFrame(rafId));

    function render() {
      const dvMv = Math.round((Math.max(...cells) - Math.min(...cells)) * 1000);
      const balanced = dvMv <= 10;

      cells.forEach((v, i) => {
        const frac = clamp((v - 3.7) / 0.5, 0.12, 1);
        cellBars[i].fill.setAttribute("width", (168 * frac).toFixed(1));
        cellBars[i].fill.setAttribute("fill", balanced ? "var(--success)" : v === Math.max(...cells) ? "var(--coral)" : "var(--sky)");
        cellBars[i].txt.textContent = `${v.toFixed(3)} V`;
        cellBars[i].btnRect.setAttribute("fill", bleeders[i] ? "#b45309" : "#475569");
        cellBars[i].btnTxt.textContent = bleeders[i] ? "Bleeding" : "Bleed";
      });

      rotorG.setAttribute("transform", `rotate(${rotorDeg.toFixed(1)} 474 174)`);
      const rad = (rotorDeg * Math.PI) / 180;
      fluxArrow.setAttribute("x2", (474 + Math.sin(rad) * 74).toFixed(1));
      fluxArrow.setAttribute("y2", (174 - Math.cos(rad) * 74).toFixed(1));

      const amp = pwmMode === "off" ? 0 : pwmMode === "svpwm" ? 28 : 22;
      const makeWave = (phase) => {
        const pts = [];
        for (let x = 350; x <= 598; x += 8) {
          const t = ((x - 350) / 248) * Math.PI * 2 + rad + phase;
          const y = 324 - Math.sin(t) * amp;
          pts.push(`${x === 350 ? "M" : "L"} ${x} ${y.toFixed(1)}`);
        }
        return pts.join(" ");
      };
      waveU.setAttribute("d", makeWave(0));
      waveV.setAttribute("d", makeWave((-2 * Math.PI) / 3));
      waveW.setAttribute("d", makeWave((2 * Math.PI) / 3));

      if (balanced && pwmMode === "svpwm") ctx.status(`Pack balanced (ΔV = ${dvMv} mV < 10 mV) & SVPWM driving PMSM!`, "good");
      else if (balanced) ctx.status(`Cells balanced (ΔV = ${dvMv} mV)! Activate SVPWM to spin the PMSM.`, "good");
      else ctx.status(`Cell imbalance ΔV = ${dvMv} mV — bleed the highest cells!`);

      setReadout(ctx, [
        ["Pack ΔV", `${dvMv} mV ${balanced ? "Balanced" : "(Target <10mV)"}`],
        ["Inverter PWM", pwmMode === "off" ? "Off" : pwmMode === "sixstep" ? "6-Step (86% Vdc)" : "SVPWM (100% Vdc)"],
        ["Rotor Angle", `${Math.round(rotorDeg)}°`],
      ]);
    }

    const pwmChips = ctx.chipGroup(
      [
        { value: "off", label: "Off" },
        { value: "sixstep", label: "6-Step" },
        { value: "svpwm", label: "SVPWM" },
      ],
      "off",
      (v) => { pwmMode = v; render(); },
    );

    ctrlRow(ctx, [pwmChips]);
    ctrlRow(ctx, [
      ctx.btn("⚖️ Auto-Balance", () => {
        const minV = Math.min(...cells);
        bleeders = cells.map((v) => v > minV + 0.01);
        ctx.sfx.chime();
        render();
      }),
      ctx.btn("↺ Reset Pack", () => {
        cells = [3.94, 4.14, 3.88, 4.07];
        bleeders = [false, false, false, false];
        pwmMode = "off";
        pwmChips.setValue("off");
        ctx.sfx.pop();
        render();
      }),
    ]);

    render();
  }

  // 5.4 ESC Yaw-Moment Direct Yaw Control (DYC)
  function mountEscYawDyc(ctx) {
    const svg = ctx.svg("Electronic stability control yaw-moment direct yaw control");
    ctx.stage.append(svg);

    let escOn = true;
    let steerDeg = 18; // 5..32

    const scene = ctx.shape(svg, "g", { "pointer-events": "none" });
    const ctrlLayer = ctx.shape(svg, "g", {});

    const sHandle = ctx.handle(ctrlLayer, 140 + ((steerDeg - 5) / 27) * 360, 338, {
      color: "#0369a1",
      r: 13,
      hitR: 26,
      label: "δ",
      pulse: true,
      attrs: { "aria-label": "Drag steering wheel angle delta" },
      onDrag: {
        onMove(x) {
          steerDeg = clamp(Math.round(5 + ((x - 140) / 360) * 27), 5, 32);
          render();
        },
      },
    });

    function render() {
      scene.replaceChildren();
      const rRef = steerDeg * 1.15;
      const rUncontrolled = steerDeg * 1.95; // oversteer spin!
      const yawErr = escOn ? 1.5 : rUncontrolled - rRef;
      const mzCorr = escOn ? Math.round(yawErr * 42 + (rUncontrolled - rRef) * 140) : 0;

      ctx.shape(scene, "rect", { x: 18, y: 18, width: 604, height: 364, rx: 18, fill: "var(--car-svg-panel)", stroke: "var(--car-svg-panel-stroke)" });
      ctx.shape(scene, "text", { x: 320, y: 44, "text-anchor": "middle", "font-size": 14.5, "font-weight": 800 }, `ESC Yaw-Rate Tracking · Ref r* = ${rRef.toFixed(1)} °/s`);

      // Left: Car path + outer front brake pulse
      ctx.shape(scene, "rect", { x: 34, y: 64, width: 280, height: 242, rx: 14, fill: "var(--car-svg-asphalt)" });
      ctx.shape(scene, "path", { d: `M 72 282 Q 165 180 ${260 - steerDeg * 2.1} 88`, fill: "none", stroke: "#4ade80", "stroke-width": 4, "stroke-dasharray": "6 5" });
      const actualEnd = escOn ? 260 - steerDeg * 2.1 : 120;
      ctx.shape(scene, "path", { d: `M 72 282 Q 160 190 ${actualEnd} 96`, fill: "none", stroke: escOn ? "#38bdf8" : "#fb7185", "stroke-width": 4 });
      const carG = ctx.shape(scene, "g", { transform: `translate(155,190) rotate(${escOn ? -24 : -58})` });
      ctx.shape(carG, "rect", { x: -18, y: -32, width: 36, height: 64, rx: 8, fill: "#0284c7", stroke: "#fff", "stroke-width": 2 });
      if (escOn) {
        ctx.shape(carG, "circle", { cx: 18, cy: -18, r: 8, fill: "#ef4444" });
      }

      // Right: Yaw Rate Time Plot
      const map = StemEngines.common.axes(ctx, scene, { x: 348, y: 68, w: 248, h: 232 }, { x: [0, 3], y: [0, 68] }, { xLabel: "t (s)", yLabel: "Yaw °/s" });
      const refPts = [], actPts = [];
      for (let t = 0; t <= 3; t += 0.1) {
        refPts.push([map.toSvgX(t), map.toSvgY(rRef)]);
        const val = escOn ? rRef + Math.exp(-t * 2.5) * (rUncontrolled - rRef) * 0.55 : rRef + (1 - Math.exp(-t * 1.4)) * (rUncontrolled - rRef);
        actPts.push([map.toSvgX(t), map.toSvgY(clamp(val, 0, 66))]);
      }
      ctx.shape(scene, "path", { d: pathFromPoints(refPts), fill: "none", stroke: "#047857", "stroke-width": 2.5, "stroke-dasharray": "5 4" });
      ctx.shape(scene, "path", { d: pathFromPoints(actPts), fill: "none", stroke: escOn ? "#0369a1" : "#be123c", "stroke-width": 3.5 });

      ctx.shape(scene, "rect", { x: 140, y: 332, width: 360, height: 12, rx: 6, fill: "var(--car-svg-panel-stroke)" });
      ctx.shape(scene, "text", { x: 320, y: 366, "text-anchor": "middle", "font-size": 12, "font-weight": 800 }, `Steer δ = ${steerDeg}° · Corrective Yaw Moment ΔMz = ${mzCorr} N·m`);

      moveHandle(sHandle, 140 + ((steerDeg - 5) / 27) * 360, 338);
      ctx.status(escOn ? `ESC brakes outer-front wheel (ΔMz=${mzCorr} N·m) to stop oversteer spin!` : "ESC OFF: Rear yaw rate diverges into spinout!", escOn ? "good" : "warn");
      setReadout(ctx, [
        ["ESC Status", escOn ? "Active (DYC)" : "Disabled"],
        ["Ref / Actual r", `${rRef.toFixed(1)} / ${(escOn ? rRef : rUncontrolled).toFixed(1)} °/s`],
        ["Moment ΔMz", `${mzCorr} N·m`],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("🛡️ ESC ON", () => { escOn = true; ctx.sfx.chime(); render(); }, { primary: true }),
      ctx.btn("⚠️ ESC OFF (Spin)", () => { escOn = false; ctx.sfx.boing(); render(); }),
    ]);

    render();
  }

  // 5.5 Active Suspension: Skyhook, LQR & LiDAR Road-Preview
  function mountActiveSkyhookLqr(ctx) {
    const svg = ctx.svg("Active suspension comparing Passive, Skyhook, LQR, and LiDAR Road Preview");
    ctx.stage.append(svg);

    let mode = "lqr"; // passive, skyhook, lqr, preview
    let lqrQ = 0.7; // 0.1..1.0 ride weight

    const scene = ctx.shape(svg, "g", { "pointer-events": "none" });
    const ctrlLayer = ctx.shape(svg, "g", {});

    const qHandle = ctx.handle(ctrlLayer, 140 + lqrQ * 360, 338, {
      color: "#6d28d9",
      r: 13,
      hitR: 26,
      label: "Q",
      pulse: true,
      attrs: { "aria-label": "Drag LQR ride comfort weight Q" },
      onDrag: {
        onMove(x) {
          lqrQ = clamp((x - 140) / 360, 0.1, 1.0);
          render();
        },
      },
    });

    function render() {
      scene.replaceChildren();
      ctx.shape(scene, "rect", { x: 18, y: 18, width: 604, height: 364, rx: 18, fill: "var(--car-svg-panel)", stroke: "var(--car-svg-panel-stroke)" });

      const map = StemEngines.common.axes(ctx, scene, { x: 64, y: 38, w: 532, h: 256 }, { x: [0, 2.4], y: [-6, 12] }, { xLabel: "Time (s)", yLabel: "Heave (cm)" });
      const roadPts = [], bodyPts = [];
      let peakHeave = 0;
      for (let t = 0; t <= 2.4; t += 0.025) {
        const road = t > 0.4 && t < 0.8 ? 8 * Math.sin(((t - 0.4) / 0.4) * Math.PI) : 0;
        let z = 0;
        if (t > 0.4) {
          const tau = t - 0.4;
          if (mode === "passive") z = 7.4 * Math.exp(-1.5 * tau) * Math.sin(7.2 * tau);
          else if (mode === "skyhook") z = 4.2 * Math.exp(-3.4 * tau) * Math.sin(5.2 * tau);
          else if (mode === "lqr") z = (4.8 - lqrQ * 2.5) * Math.exp(-(2.5 + lqrQ * 2.5) * tau) * Math.sin(5.0 * tau);
          else z = 1.1 * Math.exp(-5.0 * tau) * Math.sin(4.2 * tau);
        }
        peakHeave = Math.max(peakHeave, Math.abs(z));
        roadPts.push([map.toSvgX(t), map.toSvgY(road)]);
        bodyPts.push([map.toSvgX(t), map.toSvgY(z)]);
      }
      ctx.shape(scene, "path", { d: pathFromPoints(roadPts), fill: "none", stroke: "#64748b", "stroke-width": 2.2, "stroke-dasharray": "5 4" });
      ctx.shape(scene, "path", { d: pathFromPoints(bodyPts), fill: "none", stroke: mode === "passive" ? "#be123c" : mode === "preview" ? "#047857" : "#0369a1", "stroke-width": 3.5 });
      callout(ctx, scene, 430, 68, `Peak Body Heave: ${peakHeave.toFixed(1)} cm`, { fontSize: 12.5 });

      ctx.shape(scene, "rect", { x: 140, y: 332, width: 360, height: 12, rx: 6, fill: "var(--car-svg-panel-stroke)" });
      ctx.shape(scene, "text", { x: 320, y: 366, "text-anchor": "middle", "font-size": 12, "font-weight": 800 }, `Mode: ${mode.toUpperCase()} · LQR Ride Weight q/r = ${(lqrQ * 10).toFixed(1)}`);

      moveHandle(qHandle, 140 + lqrQ * 360, 338);
      ctx.status(mode === "preview" ? "LiDAR Road Preview pre-lifts wheel before the bump hits!" : `Active ${mode.toUpperCase()} limits body heave to ${peakHeave.toFixed(1)} cm`, peakHeave < 3.5 ? "good" : "");
      setReadout(ctx, [
        ["Controller", mode.toUpperCase()],
        ["Peak Heave", `${peakHeave.toFixed(1)} cm (8cm bump)`],
        ["Isolation", `${Math.round((1 - peakHeave / 8) * 100)}%`],
      ]);
    }

    const chips = ctx.chipGroup(
      [
        { value: "passive", label: "Passive" },
        { value: "skyhook", label: "Skyhook" },
        { value: "lqr", label: "LQR" },
        { value: "preview", label: "LiDAR Preview" },
      ],
      "lqr",
      (v) => { mode = v; render(); },
    );
    ctx.controls.append(chips);

    render();
  }

  // 5.6 Double-Wishbone Camber Gain & Roll Center
  function mountDoubleWishbone(ctx) {
    const svg = ctx.svg("Double-wishbone suspension camber gain and instant roll center");
    ctx.stage.append(svg);

    let ucaInnerY = 175; // 140..225
    let bumpZ = 0; // -45 .. +45 mm

    const scene = ctx.shape(svg, "g", { "pointer-events": "none" });
    const ctrlLayer = ctx.shape(svg, "g", {});

    const uHandle = ctx.handle(ctrlLayer, 260, ucaInnerY, {
      color: "#b45309",
      r: 12,
      hitR: 24,
      label: "UCA",
      pulse: true,
      attrs: { "aria-label": "Drag upper control arm chassis pickup height" },
      onDrag: {
        onMove(_, y) {
          ucaInnerY = clamp(Math.round(y), 140, 228);
          render();
        },
      },
    });
    uHandle.querySelector("text")?.setAttribute("font-size", "9.5");

    const bHandle = ctx.handle(ctrlLayer, 490, 230, {
      color: "#0369a1",
      r: 13,
      hitR: 26,
      label: "↕z",
      attrs: { "aria-label": "Drag wheel bump or droop travel" },
      onDrag: {
        onMove(_, y) {
          bumpZ = clamp(Math.round(230 - y), -45, 45);
          render();
        },
      },
    });

    function render() {
      scene.replaceChildren();
      const lcaIn = { x: 260, y: 265 };
      const ucaIn = { x: 260, y: ucaInnerY };
      const lcaOut = { x: 430, y: 265 - bumpZ };
      const ucaOut = { x: 418, y: 185 - bumpZ * 0.96 };

      // Line intersection for Instant Center (IC)
      const m1 = (ucaOut.y - ucaIn.y) / (ucaOut.x - ucaIn.x);
      const m2 = (lcaOut.y - lcaIn.y) / (lcaOut.x - lcaIn.x);
      const dm = m1 - m2;
      const icX = Math.abs(dm) > 0.02 ? clamp(ucaIn.x + (lcaIn.y - ucaIn.y) / dm, -200, 380) : -200;
      const icY = clamp(ucaIn.y + m1 * (icX - ucaIn.x), 40, 360);

      // Roll center at centerline x = 160 along line from contact patch (448, 326) to IC
      const cp = { x: 448, y: 326 - bumpZ };
      const rcY = clamp(cp.y + ((160 - cp.x) / (icX - cp.x || 1)) * (icY - cp.y), 90, 360);
      const camberGainDeg = -((ucaOut.y - ucaIn.y) * 0.04 + bumpZ * 0.055);

      ctx.shape(scene, "rect", { x: 18, y: 18, width: 604, height: 364, rx: 18, fill: "var(--car-svg-panel)", stroke: "var(--car-svg-panel-stroke)" });
      // Car centerline
      ctx.shape(scene, "line", { x1: 160, y1: 42, x2: 160, y2: 345, stroke: "var(--car-svg-muted)", "stroke-width": 1.8, "stroke-dasharray": "6 4" });
      ctx.shape(scene, "text", { x: 160, y: 366, "text-anchor": "middle", "font-size": 11.5, "font-weight": 800 }, "Vehicle Centerline");

      // Chassis & Control Arms
      ctx.shape(scene, "rect", { x: 160, y: 120, width: 108, height: 170, rx: 10, fill: "var(--car-svg-panel-alt)", stroke: "var(--car-svg-panel-stroke)", "stroke-width": 2 });
      ctx.shape(scene, "line", { x1: ucaIn.x, y1: ucaIn.y, x2: ucaOut.x, y2: ucaOut.y, stroke: "#b45309", "stroke-width": 6, "stroke-linecap": "round" });
      ctx.shape(scene, "line", { x1: lcaIn.x, y1: lcaIn.y, x2: lcaOut.x, y2: lcaOut.y, stroke: "#047857", "stroke-width": 6, "stroke-linecap": "round" });
      // Upright & Wheel
      ctx.shape(scene, "line", { x1: ucaOut.x, y1: ucaOut.y, x2: lcaOut.x, y2: lcaOut.y, stroke: "#475569", "stroke-width": 7 });
      ctx.shape(scene, "rect", {
        x: 428,
        y: 174 - bumpZ,
        width: 42,
        height: 148,
        rx: 10,
        fill: "#1e293b",
        stroke: "#cbd5e1",
        "stroke-width": 2.5,
        transform: `rotate(${camberGainDeg.toFixed(1)} 448 ${248 - bumpZ})`,
      });

      // Projection rays to IC & Roll Center
      if (icX > 24 && icX < 380) {
        ctx.shape(scene, "line", { x1: ucaOut.x, y1: ucaOut.y, x2: icX, y2: icY, stroke: "#b45309", "stroke-width": 1.5, "stroke-dasharray": "4 4" });
        ctx.shape(scene, "line", { x1: lcaOut.x, y1: lcaOut.y, x2: icX, y2: icY, stroke: "#047857", "stroke-width": 1.5, "stroke-dasharray": "4 4" });
        ctx.shape(scene, "circle", { cx: icX, cy: icY, r: 5.5, fill: "#6d28d9" });
      }
      ctx.shape(scene, "line", { x1: cp.x, y1: cp.y, x2: 160, y2: rcY, stroke: "#be123c", "stroke-width": 1.8, "stroke-dasharray": "4 4" });
      ctx.shape(scene, "circle", { cx: 160, cy: rcY, r: 7, fill: "#be123c" });
      callout(ctx, scene, 160, clamp(rcY - 22, 50, 340), `RC Height: ${Math.round(326 - rcY)} px`, { fontSize: 11.5 });
      callout(ctx, scene, 518, 66, `Camber Δγ = ${camberGainDeg.toFixed(1)}°`, { fontSize: 12.5 });

      moveHandle(uHandle, 260, ucaInnerY);
      moveHandle(bHandle, 494, 230 - bumpZ);
      ctx.status(`Bump ${bumpZ}mm → Camber ${camberGainDeg.toFixed(1)}° · Roll Center ${Math.round(326 - rcY)}px`);
      setReadout(ctx, [
        ["Camber Gain", `${camberGainDeg.toFixed(2)}°`],
        ["Bump Travel", `${bumpZ} mm`],
        ["Roll Center H", `${Math.round(326 - rcY)} px`],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Aggressive Camber", () => { ucaInnerY = 205; bumpZ = 30; ctx.sfx.chime(); render(); }, { primary: true }),
      ctx.btn("Neutral Flat", () => { ucaInnerY = 175; bumpZ = 0; ctx.sfx.pop(); render(); }),
    ]);

    render();
  }

  // 5.7 Thermal Battery Pack Liquid-Cooling 2D PDE (<canvas> + SVG handles!)
  function mountThermalCoolingPde(ctx) {
    const W = 640, H = 400;
    const wrap = ctx.E("div", { class: "car-canvas-wrap" });
    const canvas = ctx.E("canvas", { width: W, height: H });
    const svg = ctx.svg("2D battery pack thermal PDE liquid cooling heatmap", "0 0 640 400");
    wrap.append(canvas, svg);
    ctx.stage.append(wrap);

    const rows = 36, cols = 58;
    let grid = new Float64Array(rows * cols);
    let cRate = 3.5; // 1..6 C
    let flowRate = 0.7; // 0.1..1.0 coolant pump speed
    let running = true;

    for (let i = 0; i < grid.length; i++) grid[i] = 0.25;

    const ctrlLayer = ctx.shape(svg, "g", {});
    const cHandle = ctx.handle(ctrlLayer, 140 + ((cRate - 1) / 5) * 360, 344, {
      color: "#be123c",
      r: 13,
      hitR: 26,
      label: "I",
      pulse: true,
      attrs: { "aria-label": "Drag charge C-rate heat load" },
      onDrag: {
        onMove(x) {
          cRate = clamp(1 + ((x - 140) / 360) * 5, 1, 6);
          moveHandle(cHandle, 140 + ((cRate - 1) / 5) * 360, 344);
        },
      },
    });

    const g2d = canvas.getContext("2d");
    const overlay = ctx.shape(svg, "g", { "pointer-events": "none" });
    ctx.shape(overlay, "rect", { x: 140, y: 338, width: 360, height: 12, rx: 6, fill: "rgba(255,255,255,0.35)" });
    callout(ctx, overlay, 170, 34, "2D Battery Pack Heat PDE (Top/Bot Cold Plates)", { fontSize: 12 });

    let rafId = null;
    function tick() {
      if (running) {
        // Inject I^2 R heat in inner cell modules & cool along serpentine cold plate rows
        const qAdd = 0.0028 * cRate * cRate;
        for (let y = 3; y < rows - 3; y++) {
          for (let x = 4; x < cols - 4; x++) {
            const idx = y * cols + x;
            const isModule = (x % 14 > 2) && (y > 6 && y < rows - 9);
            if (isModule) grid[idx] = clamp(grid[idx] + qAdd, 0, 1.4);
            // Serpentine coolant channels along y=8, 17, 26
            if (y === 8 || y === 17 || y === 26) {
              grid[idx] = lerp(grid[idx], 0.14, 0.16 * flowRate);
            }
          }
        }
        grid = StemEngines.fields.heat2dStep(grid, rows, cols, 0.18);
      }

      let maxT = 20, sumT = 0;
      if (g2d) {
        const cw = W / cols, ch = H / rows;
        g2d.clearRect(0, 0, W, H);
        for (let y = 0; y < rows; y++) {
          for (let x = 0; x < cols; x++) {
            const v = clamp(grid[y * cols + x], 0, 1.1);
            const tC = 20 + v * 58;
            if (tC > maxT) maxT = tC;
            sumT += tC;
            const r = Math.round(lerp(15, 244, clamp(v, 0, 1)));
            const g = Math.round(lerp(42, 105, clamp(v, 0, 1)));
            const b = Math.round(lerp(95, 40, clamp(v, 0, 1)));
            g2d.fillStyle = `rgb(${r},${g},${b})`;
            g2d.fillRect(x * cw, y * ch, Math.ceil(cw), Math.ceil(ch));
          }
        }
      }

      const avgT = sumT / grid.length;
      ctx.status(`C-rate ${cRate.toFixed(1)}C · Pump ${Math.round(flowRate * 100)}% · Peak ${maxT.toFixed(1)}°C`, maxT > 55 ? "warn" : "good");
      setReadout(ctx, [
        ["Peak Cell Temp", `${maxT.toFixed(1)} °C`],
        ["Avg Pack Temp", `${avgT.toFixed(1)} °C`],
        ["Coolant Pump", `${Math.round(flowRate * 100)}% (${cRate.toFixed(1)}C)`],
      ]);
      rafId = requestAnimationFrame(tick);
    }
    rafId = requestAnimationFrame(tick);
    ctx.onCleanup(() => cancelAnimationFrame(rafId));

    ctrlRow(ctx, [
      ctx.btn("💧 Max Pump (100%)", () => { flowRate = 1.0; ctx.sfx.whoosh(); }, { primary: true }),
      ctx.btn("⚠ Pump Low (15%)", () => { flowRate = 0.15; ctx.sfx.boing(); }),
      ctx.btn("▶ Play / Pause", () => { running = !running; ctx.sfx.pop(); }),
    ]);
  }

  // 5.8 Real-Time Tire-Road Friction mu Estimator (RLS)
  function mountTireMuEstimator(ctx) {
    const svg = ctx.svg("Real-time recursive least squares tire friction mu estimator");
    ctx.stage.append(svg);

    let trueMu = 0.85; // 0.15 .. 1.05
    let excitation = 0.7; // 0.1 .. 1.0 steering excitation
    let estMu = 0.85;
    let traceTrue = [], traceEst = [];

    const scene = ctx.shape(svg, "g", { "pointer-events": "none" });
    const ctrlLayer = ctx.shape(svg, "g", {});

    const muHandle = ctx.handle(ctrlLayer, 140 + ((trueMu - 0.15) / 0.9) * 360, 338, {
      color: "#047857",
      r: 13,
      hitR: 26,
      label: "μ",
      pulse: true,
      attrs: { "aria-label": "Drag true road friction mu" },
      onDrag: {
        onMove(x) {
          trueMu = clamp(0.15 + ((x - 140) / 360) * 0.9, 0.15, 1.05);
          render();
        },
      },
    });

    const timer = setInterval(() => {
      const gain = 0.08 + excitation * 0.25;
      estMu = clamp(estMu + gain * (trueMu - estMu) + (Math.random() - 0.5) * 0.015, 0.1, 1.15);
      traceTrue.push(trueMu);
      traceEst.push(estMu);
      if (traceTrue.length > 50) { traceTrue.shift(); traceEst.shift(); }
      render();
    }, 90);
    ctx.onCleanup(() => clearInterval(timer));

    function render() {
      scene.replaceChildren();
      ctx.shape(scene, "rect", { x: 18, y: 18, width: 604, height: 364, rx: 18, fill: "var(--car-svg-panel)", stroke: "var(--car-svg-panel-stroke)" });
      const map = StemEngines.common.axes(ctx, scene, { x: 68, y: 38, w: 512, h: 256 }, { x: [0, 50], y: [0, 1.2] }, { xLabel: "Samples k", yLabel: "Friction μ" });

      if (traceTrue.length >= 2) {
        ctx.shape(scene, "path", { d: pathFromPoints(traceTrue.map((v, i) => [map.toSvgX(i), map.toSvgY(v)])), fill: "none", stroke: "#047857", "stroke-width": 2.8, "stroke-dasharray": "5 4" });
        ctx.shape(scene, "path", { d: pathFromPoints(traceEst.map((v, i) => [map.toSvgX(i), map.toSvgY(v)])), fill: "none", stroke: "#6d28d9", "stroke-width": 3.5 });
      }
      callout(ctx, scene, 320, 66, `True μ = ${trueMu.toFixed(2)} · RLS Estimate μ̂ = ${estMu.toFixed(2)}`, { fontSize: 12.5 });

      ctx.shape(scene, "rect", { x: 140, y: 332, width: 360, height: 12, rx: 6, fill: "var(--car-svg-panel-stroke)" });
      ctx.shape(scene, "text", { x: 320, y: 366, "text-anchor": "middle", "font-size": 12, "font-weight": 800 }, `Steer Excitation: ${Math.round(excitation * 100)}% (Needed for observability!)`);

      moveHandle(muHandle, 140 + ((trueMu - 0.15) / 0.9) * 360, 338);
      const err = Math.abs(estMu - trueMu);
      ctx.status(excitation < 0.2 ? "Straight driving lacks lateral slip excitation — weave slightly to observe μ!" : `RLS converged within ±${err.toFixed(2)} of true μ=${trueMu.toFixed(2)}!`, err < 0.06 ? "good" : "");
      setReadout(ctx, [
        ["True Road μ", trueMu.toFixed(2)],
        ["Estimated μ̂", estMu.toFixed(2)],
        ["Steer Excitation", `${Math.round(excitation * 100)}%`],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("☀️ Dry (0.95)", () => { trueMu = 0.95; ctx.sfx.pop(); render(); }),
      ctx.btn("❄️ Ice (0.18)", () => { trueMu = 0.18; ctx.sfx.boing(); render(); }),
      ctx.btn("〰️ Toggle Excitation", () => { excitation = excitation > 0.4 ? 0.12 : 0.85; ctx.sfx.chime(); render(); }, { primary: true }),
    ]);

    render();
  }

  const chapters = [
    {
      id: "hybrid-ecvt",
      tier: "ms",
      icon: "♻️",
      title: "Hybrid Planetary eCVT",
      prompt: "Drag the Throttle and Brake pedals to balance ICE, MG1, MG2, and Battery regen!",
      speech: {
        en: "Drag throttle and brake pedals to watch the planetary power-split gears and regenerative energy flow.",
        fr: "Actionne l'accélérateur et le frein pour observer le train épicycloïdal hybride et la régénération.",
        zh: "拖动油门和刹车踏板，观察混动行星齿轮功率分流和动能回收。",
        yue: "拉動油門同迫力腳踏，睇吓混動行星齒輪分流同動能回收。",
      },
      biggerIdea: {
        summary: "A power-split hybrid replaces a stepped gearbox with a planetary gearset: MG1 (Sun), ICE (Carrier), and MG2/Wheels (Ring) obey one linear speed equation.",
        formula: "ω_S + ρ · ω_R = (1 + ρ) · ω_C   (ρ = Z_R / Z_S = 2.6)\nRegen Braking: Kinetic → MG2 Generator → HV Battery",
        note: "By varying MG1 speed smoothly, the engine runs at its peak efficiency RPM independent of wheel speed.",
      },
      mount: (ctx) => mountHybridEcvt(wrapCtx(ctx)),
    },
    {
      id: "ev-hv-safety",
      tier: "ms",
      icon: "⚡",
      title: "EV High-Voltage Safety",
      prompt: "Follow EV Lockout/Tagout: Gloves → Orange MSD → Bleed Capacitors → Verify 0V → Open!",
      speech: {
        en: "Put on insulated gloves, pull the orange service disconnect, wait for capacitor bleed down, and verify zero volts before opening the inverter.",
        fr: "Mets les gants isolants, retire le sectionneur orange, attends la décharge des condensateurs et vérifie zéro volt.",
        zh: "戴上高压绝缘手套，拔出橙色维修开关，等待电容放电至0伏并测压确认后，再打开逆变器盖。",
        yue: "戴好高壓絕緣手套，拔出橙色維修開關，等電容放晒電到零伏並度表確認，先打開蓋。",
      },
      biggerIdea: {
        summary: "EV DC bus capacitors stay lethal at 400–800 V even after pulling the service plug. Engineers follow strict LOTO + Live-Dead-Live verification before touching HV hardware.",
        formula: "V_bus(t) = V_0 · e^(−t / τ)   (Safe < 5 V)\n1000 V Class-0 Gloves + MSD + Multimeter Check",
        note: "HVIL (High-Voltage Interlock Loop) cuts main contactors instantly if any orange connector is unlatched.",
      },
      mount: (ctx) => mountEvHvSafety(wrapCtx(ctx)),
    },
    {
      id: "ev-bms-inverter",
      tier: "ms",
      icon: "🔌",
      title: "BMS & 3-Phase Inverter",
      prompt: "Balance Li-ion cells within 10 mV, then switch 3-phase SiC PWM to spin the PMSM!",
      speech: {
        en: "Bleed the highest lithium cells until all voltages match, then switch the three-phase inverter to spin the motor.",
        fr: "Équilibre les cellules lithium sous 10 millivolts, puis active l'onduleur triphasé pour faire tourner le moteur.",
        zh: "开启均衡电阻使电芯压差小于10毫伏，再切换三相碳化硅逆变器驱动永磁电机旋转。",
        yue: "開啟電芯均衡令壓差細過十毫伏，再開三相碳化矽逆變器驅動摩打轉。",
      },
      biggerIdea: {
        summary: "A series battery pack is limited by its highest and lowest cells; BMS balancing equalizes State of Charge, while a 3-phase SiC inverter synthesizes a rotating stator magnetic vector.",
        formula: "ΔV = max(V_i) − min(V_i) < 10 mV\nV_abc = V_dc · [sin(ωt), sin(ωt−120°), sin(ωt+120°)]",
        note: "Space-Vector PWM (SVPWM) achieves 15% higher DC bus utilization than basic sinusoidal PWM.",
      },
      mount: (ctx) => mountEvBmsInverter(wrapCtx(ctx)),
    },
    {
      id: "esc-yaw-dyc",
      tier: "ms",
      icon: "🚨",
      title: "ESC Yaw-Moment DYC",
      prompt: "Trigger an icy skid and toggle ESC DYC to brake the right wheel and restore yaw rate!",
      speech: {
        en: "Steer into a slick corner and toggle Electronic Stability Control to apply a corrective brake yaw moment.",
        fr: "Braque sur une courbe glissante et active l'ESC pour appliquer un moment de lacet correcteur.",
        zh: "在湿滑弯道转向并开关ESC车身稳定系统，观察单侧制动横摆力矩如何救回失控。",
        yue: "喺濕滑彎路扭軚並開關ESC穩定系統，睇吓單邊煞車點樣產生修正力矩救車。",
      },
      biggerIdea: {
        summary: "Electronic Stability Control compares steering-wheel desired yaw rate r_ref against the IMU gyro r. Braking a single outer-front wheel creates stabilizing yaw torque ΔM_z to arrest oversteer.",
        formula: "r_ref = (V / L) δ / (1 + K_us V²),   ΔM_z = K_p (r_ref − r)",
        note: "ESC is one of the highest-impact automotive safety inventions, cutting single-vehicle run-off-road crashes dramatically.",
      },
      mount: (ctx) => mountEscYawDyc(wrapCtx(ctx)),
    },
    {
      id: "active-skyhook-lqr",
      tier: "ms",
      icon: "🛰️",
      title: "Skyhook, LQR & Road Preview",
      prompt: "Tune LQR weight q/r or enable LiDAR Road Preview to flatten body heave over bumps!",
      speech: {
        en: "Compare passive shocks, skyhook damping, optimal LQR control, and LiDAR road preview over a speed bump.",
        fr: "Compare amortisseur passif, contrôle Skyhook, LQR optimal et anticipation LiDAR sur un dos-d'âne.",
        zh: "在凸起路面上对比被动悬架、天棚阻尼、LQR最优控制与激光雷达路面预瞄主动悬架。",
        yue: "喺凸起路面比較被動避震、天棚阻尼、LQR最優控制同LiDAR路面預瞄懸架。",
      },
      biggerIdea: {
        summary: "Skyhook damping ties an imaginary damper to a calm sky reference (F = −c_sky ż_s), LQR balances ride heave against actuator power, and LiDAR Preview actuates BEFORE the rear tire hits!",
        formula: "u = −K x,   J = ∫ (q z_s² + r u²) dt",
        note: "48V electromechanical active dampers can inject and recover power on bumpy roads.",
      },
      mount: (ctx) => mountActiveSkyhookLqr(wrapCtx(ctx)),
    },
    {
      id: "double-wishbone-camber",
      tier: "ms",
      icon: "📐",
      title: "Double-Wishbone Camber",
      prompt: "Drag upper arm pickup and suspension bump z to track Instant Center & Roll Center!",
      speech: {
        en: "Move the upper wishbone pickup and compress the wheel to watch camber gain and roll center migration.",
        fr: "Déplace le point d'ancrage supérieur du triangle et comprime la roue pour observer le carrossage et le centre de roulis.",
        zh: "拖动双叉臂上摆臂内接点并压缩悬架行程，观察外倾角变化与瞬心、侧倾中心的迁移。",
        yue: "拉動雙搖臂上擺臂接點同壓縮避震行程，睇吓外傾角變化同側傾中心移動。",
      },
      biggerIdea: {
        summary: "Tilting the upper A-arm shorter and angled inward makes the tire gain negative camber as the suspension compresses—keeping the outer tread flat on the track when the chassis rolls!",
        formula: "Δγ / Δz < 0  compensates body roll φ",
        note: "Consistent Roll Center height prevents sudden jacking forces during mid-corner bumps.",
      },
      mount: (ctx) => mountDoubleWishbone(wrapCtx(ctx)),
    },
    {
      id: "thermal-pack-cooling-pde",
      tier: "ms",
      icon: "🧊",
      title: "Battery Pack Cooling PDE",
      prompt: "Adjust C-rate heat load and coolant flow on the 2D thermal PDE canvas to prevent hotspots!",
      speech: {
        en: "Increase fast-charge C-rate and toggle coolant pump flow on the live 2D battery thermal PDE heatmap.",
        fr: "Ajuste le taux de charge et le débit de pompe de refroidissement sur la carte thermique 2D.",
        zh: "在二维电池包液冷偏微分方程热力图上，调节充放电倍率与冷却液泵流量防止热点过热。",
        yue: "喺二維電池包液冷熱力圖上面，調節充放電倍率同水泵流量防止熱點過熱。",
      },
      biggerIdea: {
        summary: "Fast charging dumps I²R Joule heat inside tightly packed cells. Serpentine ribbon cold plates solve the 2D heat equation ∂T/∂t = α∇²T + Q̇ − hΔT to keep cell-to-cell ΔT below 5°C.",
        formula: "ρ c_p ∂T/∂t = k ∇²T + I²R − h (T − T_coolant)",
        note: "Large temperature spreads age hot cells far faster than cool cells, limiting pack warranty.",
      },
      mount: (ctx) => mountThermalCoolingPde(wrapCtx(ctx)),
    },
    {
      id: "tire-mu-estimator",
      tier: "ms",
      icon: "🔎",
      title: "Real-Time μ Estimator",
      prompt: "Change road friction μ secretly and excite steering to watch the RLS observer converge!",
      speech: {
        en: "Switch road friction between dry and ice and watch the recursive least squares observer estimate tire grip.",
        fr: "Change l'adhérence de la route et observe l'estimateur récursif converger vers le vrai coefficient mu.",
        zh: "切换干地与冰雪路面，观察递推最小二乘观测器如何在转向激励下实时收敛到真实附着系数μ。",
        yue: "切換乾地同冰雪路面，睇吓遞推最小二乘觀測器點樣實時估算真實摩擦係數μ。",
      },
      biggerIdea: {
        summary: "Cars have no direct camera for road friction μ—instead, an estimator fuses wheel slip, steering torque, and lateral acceleration via Recursive Least Squares whenever the driver steers or brakes.",
        formula: "θ̂_{k+1} = θ̂_k + K_k (y_k − φ_k^T θ̂_k)",
        note: "Without persistent excitation (steering or braking), the regressor φ_k ≈ 0 so μ̂ cannot update!",
      },
      mount: (ctx) => mountTireMuEstimator(wrapCtx(ctx)),
    },
  ];

  S.registerUnit("cars", "u5-control-thermal-hybrid", chapters);
})();
