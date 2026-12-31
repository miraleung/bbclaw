/* Unit 2 · Ohm's Law, Dividers & Relays (7–12, 9 chapters) */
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
    drawBattery,
  } = H;

  // 2.1 Ohm's Law V = I * R
  function mountOhmsLawVI(ctx) {
    const svg = ctx.svg("Ohm's Law V = I R interactive explorer", "0 0 640 400");
    ctx.stage.append(svg);

    const state = { v: 6.0, r: 12, phase: 0 }; // V in [1.5, 12], R in [4, 40]
    const vx0 = 60, vx1 = 270, vy = 322;
    const rx0 = 360, rx1 = 580, ry = 322;

    panelBox(ctx, svg, 22, 22, 596, 356, { rx: 22 });

    // Circuit loop
    ctx.shape(svg, "path", {
      d: "M 120 150 L 120 78 L 520 78 L 520 250 L 120 250 L 120 200",
      fill: "none",
      stroke: "#d97706",
      "stroke-width": 7,
      "stroke-linejoin": "round",
    });
    drawBattery(ctx, svg, 120, 175, "");
    const batLbl = ctx.shape(svg, "text", { x: 150, y: 180, "font-size": 13, "font-weight": 900, fill: "var(--cir-svg-ink)", text: "6.0 V" });

    // Resistor coil box at top center (x=320, y=78)
    const resRect = ctx.shape(svg, "rect", { x: 256, y: 54, width: 128, height: 48, rx: 12, fill: "var(--cir-svg-res-bg)", stroke: "var(--cir-svg-res-stroke)", "stroke-width": 2.4 });
    const resTxt = ctx.shape(svg, "text", { x: 320, y: 83, "text-anchor": "middle", "font-size": 14, "font-weight": 900, fill: "var(--cir-svg-res-ink)", text: "12 Ω" });

    // Ammeter dial on right (x=520, y=164)
    ctx.shape(svg, "circle", { cx: 520, cy: 164, r: 42, fill: "var(--cir-svg-panel)", stroke: "var(--cir-svg-ink)", "stroke-width": 2.8 });
    ctx.shape(svg, "path", { d: "M 490 162 A 30 30 0 0 1 550 162", fill: "none", stroke: "var(--line-strong)", "stroke-width": 4 });
    const ampNeedle = ctx.shape(svg, "line", { x1: 520, y1: 176, x2: 520, y2: 136, stroke: "#dc2626", "stroke-width": 3.5, "stroke-linecap": "round" });
    ctx.shape(svg, "circle", { cx: 520, cy: 176, r: 5, fill: "var(--cir-svg-ink)" });
    const ampTxt = ctx.shape(svg, "text", { x: 520, y: 196, "text-anchor": "middle", "font-size": 11.5, "font-weight": 800, fill: "var(--cir-svg-ink)", text: "0.50 A" });

    // V=IR visual triangle badge in center
    panelBox(ctx, svg, 232, 124, 176, 100, { rx: 16, fill: "var(--cir-svg-panel)", stroke: "var(--cir-svg-panel-stroke)" });
    const eqTxt = ctx.shape(svg, "text", { x: 320, y: 158, "text-anchor": "middle", "font-size": 18, "font-weight": 900, fill: "var(--cir-svg-blue)", text: "I = V / R" });
    const eqSub = ctx.shape(svg, "text", { x: 320, y: 184, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800, fill: "var(--cir-svg-ink)", text: "6.0 / 12 = 0.50 A" });
    const pTxt = ctx.shape(svg, "text", { x: 320, y: 208, "text-anchor": "middle", "font-size": 12, "font-weight": 700, fill: "var(--cir-svg-muted)", text: "Power: 3.00 W" });

    // Track bars for V and R
    ctx.shape(svg, "text", { x: vx0, y: 300, "font-size": 12, "font-weight": 800, fill: "var(--cir-svg-ink)", text: "Drag Voltage V (1.5–12 V)" });
    ctx.shape(svg, "line", { x1: vx0, y1: vy, x2: vx1, y2: vy, stroke: "var(--line-strong)", "stroke-width": 8, "stroke-linecap": "round" });
    ctx.shape(svg, "text", { x: rx0, y: 300, "font-size": 12, "font-weight": 800, fill: "var(--cir-svg-ink)", text: "Drag Resistance R (4–40 Ω)" });
    ctx.shape(svg, "line", { x1: rx0, y1: ry, x2: rx1, y2: ry, stroke: "var(--line-strong)", "stroke-width": 8, "stroke-linecap": "round" });

    const dotsLayer = ctx.shape(svg, "g", {});
    const dots = Array.from({ length: 12 }, () =>
      ctx.shape(dotsLayer, "circle", { r: 4.5, fill: "#fde047", stroke: "#ca8a04", "stroke-width": 1.2 }),
    );

    const vHandle = ctx.handle(svg, lerp(vx0, vx1, (state.v - 1.5) / 10.5), vy, {
      color: "#dc2626",
      r: 12,
      hitR: 25,
      label: "V",
      pulse: true,
      attrs: { "aria-label": "Drag voltage" },
      onDrag: {
        onMove(px) {
          const t = clamp((px - vx0) / (vx1 - vx0), 0, 1);
          state.v = Math.round((1.5 + t * 10.5) * 2) / 2;
          render();
        },
      },
    });
    const rHandle = ctx.handle(svg, lerp(rx0, rx1, (state.r - 4) / 36), ry, {
      color: "#0284c7",
      r: 12,
      hitR: 25,
      label: "R",
      pulse: true,
      attrs: { "aria-label": "Drag resistance" },
      onDrag: {
        onMove(px) {
          const t = clamp((px - rx0) / (rx1 - rx0), 0, 1);
          state.r = Math.round(4 + t * 36);
          render();
        },
      },
    });

    ctrlRow(ctx, [
      ctx.btn("Double V (12V)", () => {
        state.v = 12;
        ctx.sfx.pop();
        render();
      }, { primary: true }),
      ctx.btn("Halve R (6Ω)", () => {
        state.r = 6;
        ctx.sfx.pop();
        render();
      }),
      ctx.btn("Reset (6V, 12Ω)", () => {
        state.v = 6;
        state.r = 12;
        ctx.sfx.pop();
        render();
      }),
    ]);

    function render() {
      const i = safeDiv(state.v, state.r, 0);
      const p = state.v * i;
      moveHandle(vHandle, lerp(vx0, vx1, (state.v - 1.5) / 10.5), vy);
      moveHandle(rHandle, lerp(rx0, rx1, (state.r - 4) / 36), ry);

      batLbl.textContent = `${state.v.toFixed(1)} V`;
      resTxt.textContent = `${state.r} Ω`;
      resRect.setAttribute("stroke-width", String(clamp(2 + state.r / 18, 2, 4.5)));
      ampTxt.textContent = `${i.toFixed(2)} A`;
      eqTxt.textContent = `I = ${i.toFixed(2)} A`;
      eqSub.textContent = `${state.v.toFixed(1)} V / ${state.r} Ω`;
      pTxt.textContent = `Power: ${p.toFixed(2)} W`;

      const deg = clamp(-55 + (i / 2.5) * 110, -55, 55);
      const rad = ((deg - 90) * Math.PI) / 180;
      ampNeedle.setAttribute("x2", (520 + Math.cos(rad) * 36).toFixed(1));
      ampNeedle.setAttribute("y2", (176 + Math.sin(rad) * 36).toFixed(1));

      ctx.status(
        i > 1.8 ? `⚡ High current (${i.toFixed(2)} A)! Raise R or lower V.` : `Ohm's Law: ${state.v.toFixed(1)} V ÷ ${state.r} Ω = ${i.toFixed(2)} A`,
        i > 1.8 ? "warn" : "good",
      );
      addReadout(ctx, [
        ["Voltage V", `${state.v.toFixed(1)} V`],
        ["Resistance R", `${state.r} Ω`],
        ["Current I = V/R", `${i.toFixed(2)} A`, "var(--sky)"],
        ["Power P = V·I", `${p.toFixed(2)} W`],
      ]);
    }

    const pts = [[120, 175], [120, 78], [520, 78], [520, 250], [120, 250], [120, 175]];
    rafLoop(ctx, (dt) => {
      const i = safeDiv(state.v, state.r, 0);
      state.phase = (state.phase + dt * clamp(i * 0.25, 0.04, 0.85)) % 1;
      dots.forEach((d, idx) => {
        const t = (state.phase + idx / dots.length) % 1;
        const seg = Math.floor(t * 5);
        const u = (t * 5) % 1;
        const p0 = pts[seg];
        const p1 = pts[seg + 1];
        d.setAttribute("cx", (p0[0] + (p1[0] - p0[0]) * u).toFixed(1));
        d.setAttribute("cy", (p0[1] + (p1[1] - p0[1]) * u).toFixed(1));
      });
    });

    render();
  }

  // 2.2 Series Resistor Ladder
  function mountSeriesResistorLadder(ctx) {
    const svg = ctx.svg("Series resistor ladder voltage drops", "0 0 640 400");
    ctx.stage.append(svg);

    const opts = [100, 200, 300, 500];
    const state = { vs: 12, r: [100, 200, 300] };
    panelBox(ctx, svg, 22, 22, 596, 356, { rx: 22 });

    ctx.shape(svg, "path", {
      d: "M 105 165 L 105 80 L 545 80 L 545 316 L 105 316 L 105 225",
      fill: "none",
      stroke: "#d97706",
      "stroke-width": 6,
      "stroke-linejoin": "round",
    });
    drawBattery(ctx, svg, 105, 195, "");
    const batLbl = ctx.shape(svg, "text", { x: 134, y: 200, "font-size": 12.5, "font-weight": 900, fill: "var(--cir-svg-ink)", text: "12 V" });

    // Three series resistors along the right vertical ladder (x=325)
    ctx.shape(svg, "line", { x1: 325, y1: 80, x2: 325, y2: 316, stroke: "#d97706", "stroke-width": 6 });
    const nodeY = [80, 158, 236, 316];
    const nodeTexts = nodeY.map((ny, idx) => {
      ctx.shape(svg, "circle", { cx: 325, cy: ny, r: 6, fill: "#0284c7" });
      return ctx.shape(svg, "text", { x: 280, y: ny + 4, "text-anchor": "end", "font-size": 11.5, "font-weight": 800, fill: "var(--cir-svg-blue)", text: idx === 3 ? "GND 0V" : "" });
    });

    const resBoxes = [0, 1, 2].map((i) => {
      const cy = 119 + i * 78;
      const g = ctx.shape(svg, "g", {});
      ctx.shape(g, "rect", { x: 290, y: cy - 22, width: 70, height: 44, rx: 10, fill: "var(--cir-svg-res-bg)", stroke: "var(--cir-svg-res-stroke)", "stroke-width": 2.2 });
      const t = ctx.shape(g, "text", { x: 325, y: cy + 5, "text-anchor": "middle", "font-size": 12.5, "font-weight": 900, fill: "var(--cir-svg-res-ink)", text: "" });
      const drop = ctx.shape(g, "text", { x: 372, y: cy + 5, "font-size": 12, "font-weight": 800, fill: "var(--cir-svg-ink)", text: "" });
      makeClickable(g, `Cycle R${i + 1}`, () => {
        const idx = opts.indexOf(state.r[i]);
        state.r[i] = opts[(idx + 1) % opts.length];
        ctx.sfx.pop();
        render();
      });
      return { t, drop };
    });

    // Bar chart on right showing voltage drops summing to Vs
    panelBox(ctx, svg, 445, 102, 145, 198, { rx: 14, fill: "var(--cir-svg-panel)" });
    ctx.shape(svg, "text", { x: 517, y: 124, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--cir-svg-ink)", text: "Voltage Drops" });
    const barColors = ["#0ea5e9", "#10b981", "#f59e0b"];
    const barRects = [0, 1, 2].map((i) =>
      ctx.shape(svg, "rect", { x: 472, y: 140, width: 42, height: 40, rx: 4, fill: barColors[i] }),
    );
    const barLabels = [0, 1, 2].map((i) =>
      ctx.shape(svg, "text", { x: 522, y: 160, "font-size": 11, "font-weight": 800, fill: "var(--cir-svg-ink)", text: "" }),
    );

    ctrlRow(ctx, [
      ctx.btn("Cycle R1", () => {
        state.r[0] = opts[(opts.indexOf(state.r[0]) + 1) % opts.length];
        ctx.sfx.pop();
        render();
      }),
      ctx.btn("Cycle R2", () => {
        state.r[1] = opts[(opts.indexOf(state.r[1]) + 1) % opts.length];
        ctx.sfx.pop();
        render();
      }),
      ctx.btn("Cycle R3", () => {
        state.r[2] = opts[(opts.indexOf(state.r[2]) + 1) % opts.length];
        ctx.sfx.pop();
        render();
      }),
    ]);
    ctrlRow(ctx, [
      ctx.chipGroup([6, 12, 18].map((v) => ({ value: v, label: `${v} V` })), state.vs, (v) => {
        state.vs = Number(v);
        render();
      }),
    ]);

    function render() {
      const rEq = state.r[0] + state.r[1] + state.r[2];
      const iMa = safeDiv(state.vs, rEq, 0) * 1000;
      const drops = state.r.map((rv) => state.vs * safeDiv(rv, rEq, 0));
      batLbl.textContent = `${state.vs} V`;

      const vNodes = [state.vs, state.vs - drops[0], state.vs - drops[0] - drops[1], 0];
      nodeTexts.forEach((nt, idx) => {
        nt.textContent = idx === 3 ? "GND: 0.0 V" : `V${idx + 1}: ${vNodes[idx].toFixed(1)} V`;
      });

      let yCursor = 138;
      const totalH = 148;
      resBoxes.forEach((rb, i) => {
        rb.t.textContent = `R${i + 1} ${state.r[i]}Ω`;
        rb.drop.textContent = `ΔV = ${drops[i].toFixed(1)}V`;
        const h = Math.max(14, (drops[i] / state.vs) * totalH);
        barRects[i].setAttribute("y", yCursor.toFixed(1));
        barRects[i].setAttribute("height", h.toFixed(1));
        barLabels[i].setAttribute("y", (yCursor + h / 2 + 4).toFixed(1));
        barLabels[i].textContent = `${drops[i].toFixed(1)}V`;
        yCursor += h;
      });

      ctx.status(`R_eq = ${rEq} Ω · I = ${iMa.toFixed(1)} mA · Drops sum to ${state.vs}.0 V`, "good");
      addReadout(ctx, [
        ["R_eq = Σ R", `${rEq} Ω`],
        ["Series Current", `${iMa.toFixed(1)} mA`],
        ["Drops (1/2/3)", drops.map((d) => d.toFixed(1) + "V").join(" / ")],
        ["Sum Check", `${(drops[0] + drops[1] + drops[2]).toFixed(1)} V = ${state.vs} V`],
      ]);
    }

    render();
  }

  // 2.3 Parallel Current Split
  function mountParallelCurrentSplit(ctx) {
    const svg = ctx.svg("Parallel current divider", "0 0 640 400");
    ctx.stage.append(svg);

    const rOpts = [6, 12, 24, 36];
    const state = { vs: 12, r1: 12, r2: 24, p1: 0, p2: 0 };
    panelBox(ctx, svg, 22, 22, 596, 356, { rx: 22 });

    ctx.shape(svg, "path", {
      d: "M 110 170 L 110 88 L 490 88 M 110 230 L 110 310 L 490 310",
      fill: "none",
      stroke: "#d97706",
      "stroke-width": 7,
      "stroke-linejoin": "round",
    });
    ctx.shape(svg, "line", { x1: 300, y1: 88, x2: 300, y2: 310, stroke: "#d97706", "stroke-width": 6 });
    ctx.shape(svg, "line", { x1: 490, y1: 88, x2: 490, y2: 310, stroke: "#d97706", "stroke-width": 6 });
    drawBattery(ctx, svg, 110, 200, "12 V");

    function makeBranchRes(x, key, label) {
      const g = ctx.shape(svg, "g", {});
      ctx.shape(g, "rect", { x: x - 40, y: 168, width: 80, height: 64, rx: 12, fill: "var(--cir-svg-res-bg)", stroke: "var(--cir-svg-res-stroke)", "stroke-width": 2.4 });
      const t = ctx.shape(g, "text", { x, y: 196, "text-anchor": "middle", "font-size": 14, "font-weight": 900, fill: "var(--cir-svg-res-ink)", text: "" });
      const sub = ctx.shape(g, "text", { x, y: 217, "text-anchor": "middle", "font-size": 11, "font-weight": 800, fill: "var(--cir-svg-res-ink)", text: "(Tap)" });
      const cur = ctx.shape(g, "text", { x, y: 70, "text-anchor": "middle", "font-size": 13, "font-weight": 900, fill: "var(--cir-svg-blue)", text: "" });
      makeClickable(g, `Change ${label}`, () => {
        state[key] = rOpts[(rOpts.indexOf(state[key]) + 1) % rOpts.length];
        ctx.sfx.pop();
        render();
      });
      return { t, sub, cur };
    }
    const b1UI = makeBranchRes(300, "r1", "R1");
    const b2UI = makeBranchRes(490, "r2", "R2");
    const iTotTxt = ctx.shape(svg, "text", { x: 205, y: 70, "text-anchor": "middle", "font-size": 13, "font-weight": 900, fill: "var(--cir-svg-green)", text: "" });

    const dotsLayer = ctx.shape(svg, "g", {});
    const dots1 = Array.from({ length: 8 }, () =>
      ctx.shape(dotsLayer, "circle", { r: 4.5, fill: "#38bdf8", stroke: "#0369a1", "stroke-width": 1.2 }),
    );
    const dots2 = Array.from({ length: 8 }, () =>
      ctx.shape(dotsLayer, "circle", { r: 4.5, fill: "#fde047", stroke: "#ca8a04", "stroke-width": 1.2 }),
    );

    ctrlRow(ctx, [
      ctx.btn("Cycle R1", () => {
        state.r1 = rOpts[(rOpts.indexOf(state.r1) + 1) % rOpts.length];
        ctx.sfx.pop();
        render();
      }),
      ctx.btn("Cycle R2", () => {
        state.r2 = rOpts[(rOpts.indexOf(state.r2) + 1) % rOpts.length];
        ctx.sfx.pop();
        render();
      }),
      ctx.btn("Match R1=R2", () => {
        state.r2 = state.r1;
        ctx.sfx.chime();
        render();
      }, { primary: true }),
    ]);

    function render() {
      const i1 = safeDiv(state.vs, state.r1, 0);
      const i2 = safeDiv(state.vs, state.r2, 0);
      const iTot = i1 + i2;
      const rEq = safeDiv(state.r1 * state.r2, state.r1 + state.r2, 0);

      b1UI.t.textContent = `R1 = ${state.r1}Ω`;
      b2UI.t.textContent = `R2 = ${state.r2}Ω`;
      b1UI.cur.textContent = `I1 = ${i1.toFixed(2)} A`;
      b2UI.cur.textContent = `I2 = ${i2.toFixed(2)} A`;
      iTotTxt.textContent = `I_tot = ${iTot.toFixed(2)} A`;

      ctx.status(`R_eq = ${rEq.toFixed(1)} Ω (smaller than either branch!) · I_tot = ${iTot.toFixed(2)} A`, "good");
      addReadout(ctx, [
        ["R1 / R2", `${state.r1} Ω / ${state.r2} Ω`],
        ["R_eq (Parallel)", `${rEq.toFixed(2)} Ω`, "var(--success)"],
        ["I1 / I2", `${i1.toFixed(2)} A / ${i2.toFixed(2)} A`],
        ["Total Current", `${iTot.toFixed(2)} A`],
      ]);
    }

    const pts1 = [[110, 200], [110, 88], [300, 88], [300, 310], [110, 310], [110, 200]];
    const pts2 = [[110, 200], [110, 88], [490, 88], [490, 310], [110, 310], [110, 200]];
    function place(list, pts, phase) {
      list.forEach((d, idx) => {
        const t = (phase + idx / list.length) % 1;
        const seg = Math.floor(t * 5);
        const u = (t * 5) % 1;
        d.setAttribute("cx", (pts[seg][0] + (pts[seg + 1][0] - pts[seg][0]) * u).toFixed(1));
        d.setAttribute("cy", (pts[seg][1] + (pts[seg + 1][1] - pts[seg][1]) * u).toFixed(1));
      });
    }

    rafLoop(ctx, (dt) => {
      const i1 = safeDiv(state.vs, state.r1, 0);
      const i2 = safeDiv(state.vs, state.r2, 0);
      state.p1 = (state.p1 + dt * clamp(i1 * 0.25, 0.05, 0.85)) % 1;
      state.p2 = (state.p2 + dt * clamp(i2 * 0.25, 0.05, 0.85)) % 1;
      place(dots1, pts1, state.p1);
      place(dots2, pts2, state.p2);
    });

    render();
  }

  // 2.4 Ohm's Law & Divider (Preserved ID + .stem-handle!)
  function mountOhmsDivider(ctx) {
    const svg = ctx.svg("Voltage divider and oscilloscope probe", "0 0 640 400");
    ctx.stage.append(svg);

    const rOpts = [
      { ohm: 1000, label: "1.0 kΩ", bands: ["#92400e", "#111827", "#ef4444"] },
      { ohm: 2000, label: "2.0 kΩ", bands: ["#ef4444", "#111827", "#ef4444"] },
      { ohm: 4700, label: "4.7 kΩ", bands: ["#eab308", "#7c3aed", "#ef4444"] },
      { ohm: 10000, label: "10 kΩ", bands: ["#92400e", "#111827", "#f97316"] },
    ];
    const state = { vin: 12, r1Idx: 0, r2Idx: 1, probeNode: "Vout", px: 285, py: 200 };

    panelBox(ctx, svg, 20, 20, 600, 360, { rx: 22 });

    ctx.shape(svg, "path", {
      d: "M 95 170 L 95 68 L 220 68 L 220 332 L 95 332 L 95 230",
      fill: "none",
      stroke: "#d97706",
      "stroke-width": 6,
      "stroke-linejoin": "round",
    });
    drawBattery(ctx, svg, 95, 200, "12.0 V");

    function makeResistorNode(cx, cy, key, title) {
      const g = ctx.shape(svg, "g", {});
      ctx.shape(g, "rect", { x: cx - 22, y: cy - 38, width: 44, height: 76, rx: 10, fill: "var(--cir-svg-res-bg)", stroke: "var(--cir-svg-res-stroke)", "stroke-width": 2.2 });
      const bEls = [0, 1, 2].map((i) =>
        ctx.shape(g, "rect", { x: cx - 20, y: cy - 24 + i * 18, width: 40, height: 8, fill: "#92400e" }),
      );
      const lbl = ctx.shape(g, "text", { x: cx - 32, y: cy + 5, "text-anchor": "end", "font-size": 12.5, "font-weight": 800, fill: "var(--cir-svg-ink)", text: title });
      makeClickable(g, `Cycle ${title}`, () => {
        state[key] = (state[key] + 1) % rOpts.length;
        ctx.sfx.pop();
        update();
      });
      return { bEls, lbl };
    }
    const r1UI = makeResistorNode(220, 134, "r1Idx", "R1");
    const r2UI = makeResistorNode(220, 266, "r2Idx", "R2");

    const nodes = [
      { id: "Vin", x: 220, y: 68, dotColor: "#dc2626", textColor: "var(--cir-svg-coral)" },
      { id: "Vout", x: 220, y: 200, dotColor: "#0284c7", textColor: "var(--cir-svg-blue)" },
      { id: "GND", x: 220, y: 332, dotColor: "#15803d", textColor: "var(--cir-svg-green)" },
    ];
    nodes.forEach((n) => {
      ctx.shape(svg, "circle", { cx: n.x, cy: n.y, r: 9, fill: n.dotColor, stroke: "#ffffff", "stroke-width": 2.5 });
      ctx.shape(svg, "text", { x: n.x + 16, y: n.y + 4, "font-size": 12, "font-weight": 800, fill: n.textColor, text: n.id });
    });

    ctx.shape(svg, "rect", { x: 355, y: 55, width: 240, height: 290, rx: 18, fill: "#0f172a", stroke: "#334155", "stroke-width": 2.5 });
    ctx.shape(svg, "text", { x: 375, y: 84, "font-size": 13, "font-weight": 800, fill: "#94a3b8", text: "OSCILLOSCOPE PROBE" });
    for (let gy = 115; gy <= 305; gy += 38) {
      ctx.shape(svg, "line", { x1: 375, y1: gy, x2: 575, y2: gy, stroke: "#1e293b", "stroke-width": 1.2 });
    }
    const scopeLine = ctx.shape(svg, "line", { x1: 375, y1: 200, x2: 575, y2: 200, stroke: "#38bdf8", "stroke-width": 4 });
    const scopeVolts = ctx.shape(svg, "text", { x: 475, y: 112, "text-anchor": "middle", "font-size": 24, "font-weight": 900, fill: "#38bdf8", text: "8.00 V" });
    const scopeNodeTxt = ctx.shape(svg, "text", { x: 475, y: 330, "text-anchor": "middle", "font-size": 12, "font-weight": 700, fill: "#cbd5e1", text: "Node: Vout" });

    const probeWire = ctx.shape(svg, "path", { d: "M 355 200 L 285 200", fill: "none", stroke: "#38bdf8", "stroke-width": 3, "stroke-dasharray": "5 4" });
    const probeHandle = ctx.handle(svg, state.px, state.py, {
      color: "#0ea5e9",
      r: 13,
      hitR: 26,
      label: "📍",
      pulse: true,
      attrs: { "aria-label": "Drag oscilloscope probe" },
      onDrag: {
        onMove(px, py) {
          state.px = clamp(px, 195, 345);
          state.py = clamp(py, 52, 348);
          let best = nodes[0];
          let bestD = Infinity;
          for (const n of nodes) {
            const d = Math.hypot(state.px - n.x, state.py - n.y);
            if (d < bestD) {
              bestD = d;
              best = n;
            }
          }
          state.probeNode = best.id;
          update();
        },
        onEnd() {
          const target = nodes.find((n) => n.id === state.probeNode) || nodes[1];
          state.px = target.x + 28;
          state.py = target.y;
          ctx.sfx.pop();
          update();
        },
      },
    });

    ctrlRow(ctx, [
      ctx.btn("Cycle R1", () => {
        state.r1Idx = (state.r1Idx + 1) % rOpts.length;
        ctx.sfx.pop();
        update();
      }),
      ctx.btn("Cycle R2", () => {
        state.r2Idx = (state.r2Idx + 1) % rOpts.length;
        ctx.sfx.pop();
        update();
      }),
      ctx.btn("Equal R1=R2", () => {
        state.r1Idx = 0;
        state.r2Idx = 0;
        ctx.sfx.chime();
        update();
      }, { primary: true }),
    ]);

    function update() {
      const r1 = rOpts[state.r1Idx];
      const r2 = rOpts[state.r2Idx];
      r1.bands.forEach((c, i) => r1UI.bEls[i].setAttribute("fill", c));
      r2.bands.forEach((c, i) => r2UI.bEls[i].setAttribute("fill", c));
      r1UI.lbl.textContent = "R1 " + r1.label;
      r2UI.lbl.textContent = "R2 " + r2.label;

      const currentMa = (state.vin / (r1.ohm + r2.ohm)) * 1000;
      const vout = state.vin * (r2.ohm / (r1.ohm + r2.ohm));
      const vProbe = state.probeNode === "Vin" ? state.vin : state.probeNode === "GND" ? 0 : vout;

      moveHandle(probeHandle, state.px, state.py);
      probeWire.setAttribute("d", `M 355 200 Q ${(355 + state.px) / 2} ${state.py}, ${state.px} ${state.py}`);

      const scopeY = 305 - (vProbe / 12) * 190;
      scopeLine.setAttribute("y1", scopeY.toFixed(1));
      scopeLine.setAttribute("y2", scopeY.toFixed(1));
      scopeVolts.textContent = vProbe.toFixed(2) + " V";
      scopeNodeTxt.textContent = `Probing ${state.probeNode} (${((vProbe / state.vin) * 100).toFixed(0)}% of Vin)`;

      ctx.status(`Probe @ ${state.probeNode}: ${vProbe.toFixed(2)} V · I = ${currentMa.toFixed(2)} mA`, "good");
      addReadout(ctx, [
        ["R1 / R2", `${r1.label} / ${r2.label}`],
        ["Series Current", currentMa.toFixed(2) + " mA"],
        ["Vout (Middle)", vout.toFixed(2) + " V", "var(--sky)"],
        ["Probed Node", `${state.probeNode} = ${vProbe.toFixed(2)} V`],
      ]);
    }

    update();
  }

  // 2.5 LED Polarity & Diodes (Preserved ID)
  function mountDiodePolarity(ctx) {
    const svg = ctx.svg("Diode and LED polarity circuit", "0 0 640 400");
    ctx.stage.append(svg);

    const state = { diodeFwd: true, ledFwd: true, rOhm: 330, phase: 0 };
    panelBox(ctx, svg, 24, 24, 592, 352, { rx: 22 });

    ctx.shape(svg, "path", {
      d: "M 110 180 L 110 100 L 530 100 L 530 300 L 110 300 L 110 220",
      fill: "none",
      stroke: "#d97706",
      "stroke-width": 7,
      "stroke-linejoin": "round",
    });

    drawBattery(ctx, svg, 110, 200, "5.0 V");

    const diodeGroup = ctx.shape(svg, "g", {});
    ctx.shape(diodeGroup, "rect", { x: 205, y: 65, width: 80, height: 70, rx: 12, fill: "var(--cir-svg-panel)", stroke: "var(--cir-svg-panel-stroke)", "stroke-width": 2 });
    const diodeSym = ctx.shape(diodeGroup, "g", {});
    ctx.shape(diodeGroup, "text", { x: 245, y: 152, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--cir-svg-ink)", text: "1N4007 (Tap)" });
    makeClickable(diodeGroup, "Flip 1N4007 diode", () => {
      state.diodeFwd = !state.diodeFwd;
      ctx.sfx.pop();
      render();
    });

    const resGroup = ctx.shape(svg, "g", {});
    ctx.shape(resGroup, "rect", { x: 375, y: 80, width: 90, height: 40, rx: 10, fill: "#fef3c7", stroke: "#b45309", "stroke-width": 2 });
    const bands = [0, 1, 2].map((i) =>
      ctx.shape(resGroup, "rect", { x: 394 + i * 18, y: 82, width: 9, height: 36, fill: "#f97316" }),
    );
    const resLabel = ctx.shape(resGroup, "text", { x: 420, y: 140, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--cir-svg-ink)", text: "330 Ω" });

    const ledGroup = ctx.shape(svg, "g", {});
    const ledHalo = ctx.shape(ledGroup, "circle", { cx: 530, cy: 200, r: 42, fill: "#22c55e", opacity: 0 });
    ctx.shape(ledGroup, "rect", { x: 492, y: 162, width: 76, height: 76, rx: 16, fill: "var(--cir-svg-panel)", stroke: "var(--cir-svg-panel-stroke)", "stroke-width": 2 });
    const ledSym = ctx.shape(ledGroup, "g", {});
    ctx.shape(ledGroup, "text", { x: 440, y: 205, "text-anchor": "end", "font-size": 12, "font-weight": 800, fill: "var(--cir-svg-ink)", text: "LED (Tap)" });
    makeClickable(ledGroup, "Flip LED polarity", () => {
      state.ledFwd = !state.ledFwd;
      ctx.sfx.pop();
      render();
    });

    const warnBanner = ctx.shape(svg, "text", {
      x: 320,
      y: 235,
      "text-anchor": "middle",
      "font-size": 18,
      "font-weight": 900,
      fill: "var(--cir-svg-coral)",
      opacity: 0,
      text: "⚠️ OVER-CURRENT! Add resistor!",
    });

    const dotsLayer = ctx.shape(svg, "g", {});
    const dots = Array.from({ length: 10 }, () =>
      ctx.shape(dotsLayer, "circle", { r: 4.5, fill: "#4ade80", stroke: "#15803d", "stroke-width": 1.2 }),
    );

    ctrlRow(ctx, [
      ctx.btn("Flip 1N4007", () => {
        state.diodeFwd = !state.diodeFwd;
        ctx.sfx.pop();
        render();
      }),
      ctx.btn("Flip LED", () => {
        state.ledFwd = !state.ledFwd;
        ctx.sfx.pop();
        render();
      }),
    ]);
    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: 330, label: "330 Ω" },
          { value: 1000, label: "1 kΩ" },
          { value: 0, label: "0 Ω" },
        ],
        state.rOhm,
        (v) => {
          state.rOhm = Number(v);
          render();
        },
      ),
    ]);

    let flowSpeed = 0;
    function render() {
      diodeSym.replaceChildren();
      if (state.diodeFwd) {
        ctx.shape(diodeSym, "polygon", { points: "228,84 228,116 256,100", fill: "#0284c7" });
        ctx.shape(diodeSym, "line", { x1: 258, y1: 82, x2: 258, y2: 118, stroke: "var(--cir-svg-ink)", "stroke-width": 4 });
      } else {
        ctx.shape(diodeSym, "polygon", { points: "262,84 262,116 234,100", fill: "#ef4444" });
        ctx.shape(diodeSym, "line", { x1: 232, y1: 82, x2: 232, y2: 118, stroke: "var(--cir-svg-ink)", "stroke-width": 4 });
      }

      ledSym.replaceChildren();
      const forward = state.diodeFwd && state.ledFwd;
      const overCurrent = forward && state.rOhm === 0;
      const currentMa = !forward ? 0 : state.rOhm === 0 ? 180 : ((5 - 0.7 - 2.0) / state.rOhm) * 1000;

      if (state.ledFwd) {
        ctx.shape(ledSym, "polygon", { points: "515,184 545,184 530,212", fill: overCurrent ? "#ef4444" : forward ? "#22c55e" : "#94a3b8" });
        ctx.shape(ledSym, "line", { x1: 513, y1: 214, x2: 547, y2: 214, stroke: "var(--cir-svg-ink)", "stroke-width": 4 });
      } else {
        ctx.shape(ledSym, "polygon", { points: "515,216 545,216 530,188", fill: "#ef4444" });
        ctx.shape(ledSym, "line", { x1: 513, y1: 186, x2: 547, y2: 186, stroke: "var(--cir-svg-ink)", "stroke-width": 4 });
      }

      const palette =
        state.rOhm === 330
          ? ["#f97316", "#f97316", "#92400e"]
          : state.rOhm === 1000
            ? ["#92400e", "#111827", "#ef4444"]
            : ["#94a3b8", "#94a3b8", "#94a3b8"];
      bands.forEach((b, i) => b.setAttribute("fill", palette[i]));
      resLabel.textContent = state.rOhm === 0 ? "0 Ω (Short!)" : state.rOhm === 1000 ? "1.0 kΩ" : "330 Ω";

      ledHalo.setAttribute("fill", overCurrent ? "#ef4444" : "#22c55e");
      ledHalo.setAttribute("opacity", forward ? (state.rOhm === 1000 ? "0.28" : "0.55") : "0");
      warnBanner.setAttribute("opacity", overCurrent ? "1" : "0");
      dotsLayer.setAttribute("opacity", forward ? "1" : "0");
      flowSpeed = !forward ? 0 : state.rOhm === 0 ? 0.9 : state.rOhm === 330 ? 0.35 : 0.16;

      if (overCurrent) {
        ctx.sfx.boing();
        ctx.status("⚠️ Over-current (180 mA)! Pick 330 Ω or 1 kΩ!", "danger");
      } else if (forward) {
        ctx.status(`💡 Forward biased! LED shines at ${currentMa.toFixed(1)} mA.`, "good");
      } else {
        ctx.status("🚫 Reverse biased — diode blocks current (0.0 mA).", "warn");
      }

      addReadout(ctx, [
        ["1N4007 Bias", state.diodeFwd ? "Forward (▶|)" : "Reverse (|◀)", state.diodeFwd ? "var(--success)" : "var(--coral)"],
        ["LED Polarity", state.ledFwd ? "Forward (+ → −)" : "Reversed", state.ledFwd ? "var(--success)" : "var(--coral)"],
        ["Resistor", resLabel.textContent],
        ["LED Current", `${currentMa.toFixed(1)} mA`, overCurrent ? "var(--coral)" : undefined],
      ]);
    }

    const loopPts = [[110, 200], [110, 100], [530, 100], [530, 300], [110, 300], [110, 200]];
    rafLoop(ctx, (dt) => {
      if (flowSpeed > 0) {
        state.phase = (state.phase + dt * flowSpeed) % 1;
        dots.forEach((d, i) => {
          const t = (state.phase + i / dots.length) % 1;
          const seg = Math.floor(t * 5);
          const u = (t * 5) % 1;
          const p0 = loopPts[seg];
          const p1 = loopPts[seg + 1];
          d.setAttribute("cx", (p0[0] + (p1[0] - p0[0]) * u).toFixed(1));
          d.setAttribute("cy", (p0[1] + (p1[1] - p0[1]) * u).toFixed(1));
        });
      }
    });

    render();
  }

  // 2.6 Capacitor Charge Tank
  function mountCapacitorBucket(ctx) {
    const svg = ctx.svg("Capacitor charge storage tank", "0 0 640 400");
    ctx.stage.append(svg);

    const state = { charging: true, cUf: 500, vc: 0 };
    const V0 = 9.0;
    panelBox(ctx, svg, 22, 22, 596, 356, { rx: 22 });

    ctx.shape(svg, "path", {
      d: "M 105 170 L 105 88 L 310 88 M 105 230 L 105 316 L 310 316",
      fill: "none",
      stroke: "#d97706",
      "stroke-width": 7,
      "stroke-linejoin": "round",
    });
    drawBattery(ctx, svg, 105, 200, "9.0 V");

    // Capacitor plates + charge tank on right (x=310..560)
    panelBox(ctx, svg, 300, 74, 286, 260, { rx: 18, fill: "var(--cir-svg-panel)" });
    ctx.shape(svg, "text", { x: 443, y: 100, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--cir-svg-ink)", text: "Capacitor Plate Charge Q = C·V" });

    const tankBg = ctx.shape(svg, "rect", { x: 348, y: 120, width: 190, height: 156, rx: 12, fill: "var(--cir-svg-panel-alt)", stroke: "var(--cir-svg-panel-stroke)", "stroke-width": 2 });
    const tankFill = ctx.shape(svg, "rect", { x: 350, y: 274, width: 186, height: 0, rx: 10, fill: "rgba(56, 189, 248, 0.45)" });
    const plateTop = ctx.shape(svg, "rect", { x: 356, y: 124, width: 174, height: 10, rx: 4, fill: "#dc2626" });
    const plateBot = ctx.shape(svg, "rect", { x: 356, y: 264, width: 174, height: 10, rx: 4, fill: "#0284c7" });
    const qLbl = ctx.shape(svg, "text", { x: 443, y: 204, "text-anchor": "middle", "font-size": 14, "font-weight": 900, fill: "var(--cir-svg-ink)", text: "0.00 mC" });

    // Draggable plate width handle
    const cx0 = 385, cx1 = 530, cy = 308;
    ctx.shape(svg, "line", { x1: cx0, y1: cy, x2: cx1, y2: cy, stroke: "var(--line-strong)", "stroke-width": 7, "stroke-linecap": "round" });
    ctx.shape(svg, "text", { x: 325, y: 312, "font-size": 11.5, "font-weight": 800, fill: "var(--cir-svg-muted)", text: "Plate C" });
    const cHandle = ctx.handle(svg, lerp(cx0, cx1, (state.cUf - 100) / 900), cy, {
      color: "#0284c7",
      r: 12,
      hitR: 25,
      label: "C",
      pulse: true,
      attrs: { "aria-label": "Resize capacitance" },
      onDrag: {
        onMove(px) {
          const t = clamp((px - cx0) / (cx1 - cx0), 0, 1);
          state.cUf = Math.round(100 + t * 900);
          renderStatic();
        },
      },
    });

    const btnCharge = ctx.btn("Switch: Charging", () => {
      state.charging = !state.charging;
      ctx.sfx.pop();
      renderStatic();
    }, { primary: true });
    const btnEmpty = ctx.btn("Dump Charge", () => {
      state.vc = 0;
      state.charging = false;
      ctx.sfx.boing();
      renderStatic();
    });
    ctrlRow(ctx, [btnCharge, btnEmpty]);

    function renderStatic() {
      const t = (state.cUf - 100) / 900;
      moveHandle(cHandle, lerp(cx0, cx1, t), cy);
      const pw = lerp(128, 196, t);
      plateTop.setAttribute("x", (443 - pw / 2).toFixed(1));
      plateTop.setAttribute("width", pw.toFixed(1));
      plateBot.setAttribute("x", (443 - pw / 2).toFixed(1));
      plateBot.setAttribute("width", pw.toFixed(1));
      tankBg.setAttribute("x", (443 - pw / 2 - 2).toFixed(1));
      tankBg.setAttribute("width", (pw + 4).toFixed(1));
      tankFill.setAttribute("x", (443 - pw / 2).toFixed(1));
      tankFill.setAttribute("width", pw.toFixed(1));
      btnCharge.textContent = state.charging ? "Switch: Drain" : "Switch: Charge";
    }

    rafLoop(ctx, (dt) => {
      const tau = 1.1 * (state.cUf / 500);
      const target = state.charging ? V0 : 0;
      state.vc += (target - state.vc) * (1 - Math.exp(-dt / Math.max(0.2, tau)));
      const frac = clamp(state.vc / V0, 0, 1);
      const fillH = frac * 126;
      tankFill.setAttribute("y", (262 - fillH).toFixed(1));
      tankFill.setAttribute("height", fillH.toFixed(1));

      const qMc = (state.cUf * 1e-6) * state.vc * 1000;
      const eMj = 0.5 * (state.cUf * 1e-6) * state.vc * state.vc * 1000;
      qLbl.textContent = `${qMc.toFixed(2)} mC`;

      ctx.status(
        `${state.charging ? "Filling" : "Draining"} tank · Vc = ${state.vc.toFixed(2)} V · Q = ${qMc.toFixed(2)} mC`,
        "good",
      );
      addReadout(ctx, [
        ["Capacitance C", `${state.cUf} µF`],
        ["Voltage V_C", `${state.vc.toFixed(2)} V`],
        ["Charge Q = C·V", `${qMc.toFixed(2)} mC`, "var(--sky)"],
        ["Energy ½CV²", `${eMj.toFixed(2)} mJ`],
      ]);
    });

    renderStatic();
  }

  // 2.7 Electromagnet Coil Turns
  function mountElectromagnetCoil(ctx) {
    const svg = ctx.svg("Electromagnet coil turns and field", "0 0 640 400");
    ctx.stage.append(svg);

    const state = { turns: 12, currentA: 2.0 }; // turns 4..24, current 0.5..4.0
    const nx0 = 70, nx1 = 290, ny = 334;
    panelBox(ctx, svg, 22, 22, 596, 356, { rx: 22 });

    // Iron core nail at (320, 145)
    ctx.shape(svg, "rect", { x: 185, y: 128, width: 270, height: 34, rx: 8, fill: "#64748b", stroke: "var(--cir-svg-ink)", "stroke-width": 2.2 });
    const coilLayer = ctx.shape(svg, "g", {});
    const fieldLayer = ctx.shape(svg, "g", {});
    const clipLayer = ctx.shape(svg, "g", {});

    ctx.shape(svg, "text", { x: nx0, y: 312, "font-size": 12, "font-weight": 800, fill: "var(--cir-svg-ink)", text: "Drag Coil Turns N (4–24)" });
    ctx.shape(svg, "line", { x1: nx0, y1: ny, x2: nx1, y2: ny, stroke: "var(--line-strong)", "stroke-width": 7, "stroke-linecap": "round" });

    const nHandle = ctx.handle(svg, lerp(nx0, nx1, (state.turns - 4) / 20), ny, {
      color: "#d97706",
      r: 12,
      hitR: 25,
      label: "N",
      pulse: true,
      attrs: { "aria-label": "Drag coil turns" },
      onDrag: {
        onMove(px) {
          const t = clamp((px - nx0) / (nx1 - nx0), 0, 1);
          state.turns = Math.round(4 + t * 20);
          render();
        },
      },
    });

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: 0.5, label: "0.5 A" },
          { value: 1.5, label: "1.5 A" },
          { value: 3.0, label: "3.0 A" },
          { value: 4.0, label: "4.0 A" },
        ],
        state.currentA,
        (v) => {
          state.currentA = Number(v);
          render();
        },
      ),
    ]);

    function render() {
      coilLayer.replaceChildren();
      fieldLayer.replaceChildren();
      clipLayer.replaceChildren();

      moveHandle(nHandle, lerp(nx0, nx1, (state.turns - 4) / 20), ny);

      // Draw copper coil windings
      const span = 220;
      const startX = 210;
      for (let i = 0; i < state.turns; i++) {
        const cx = startX + ((i + 0.5) / state.turns) * span;
        ctx.shape(coilLayer, "rect", {
          x: cx - 3.5,
          y: 121,
          width: 7,
          height: 48,
          rx: 3.5,
          fill: "#d97706",
          stroke: "#78350f",
          "stroke-width": 1.2,
        });
      }

      // Amp-turns strength
      const ni = state.turns * state.currentA; // 2..96 A-turns
      const bMt = ni * 0.45;
      const lifted = clamp(Math.floor(ni / 9), 0, 8);

      // Magnetic field rings
      const rings = clamp(Math.round(ni / 18), 1, 5);
      for (let r = 1; r <= rings; r++) {
        ctx.shape(fieldLayer, "ellipse", {
          cx: 320,
          cy: 145,
          rx: 145 + r * 20,
          ry: 36 + r * 15,
          fill: "none",
          stroke: "var(--cir-svg-blue)",
          "stroke-width": 1.8,
          "stroke-dasharray": "6 5",
          opacity: (0.75 - r * 0.1).toFixed(2),
        });
      }

      // Paperclips below magnet
      for (let k = 0; k < 8; k++) {
        const px = 215 + k * 30;
        const isUp = k < lifted;
        const py = isUp ? 190 : 265;
        ctx.shape(clipLayer, "text", {
          x: px,
          y: py,
          "text-anchor": "middle",
          "font-size": 22,
          text: "📎",
        });
      }

      ctx.status(`N·I = ${ni.toFixed(0)} A-turns · Lifted ${lifted}/8 paperclips!`, lifted >= 6 ? "good" : "warn");
      addReadout(ctx, [
        ["Coil Turns N", `${state.turns}`],
        ["Coil Current I", `${state.currentA.toFixed(1)} A`],
        ["Field B (est.)", `${bMt.toFixed(1)} mT`, "var(--sky)"],
        ["Paperclips Lifted", `${lifted} / 8`],
      ]);
    }

    render();
  }

  // 2.8 Relay Switch Logic
  function mountRelaySwitchLogic(ctx) {
    const svg = ctx.svg("Electromechanical relay logic", "0 0 640 400");
    ctx.stage.append(svg);

    const state = { mode: "AND", a: true, b: false };
    panelBox(ctx, svg, 22, 22, 596, 356, { rx: 22 });

    const schemLayer = ctx.shape(svg, "g", {});

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "AND", label: "Series Relays (AND)" },
          { value: "OR", label: "Parallel Relays (OR)" },
        ],
        state.mode,
        (v) => {
          state.mode = v;
          render();
        },
      ),
    ]);
    const btnA = ctx.btn("5V Coil A: ON", () => {
      state.a = !state.a;
      ctx.sfx.pop();
      render();
    });
    const btnB = ctx.btn("5V Coil B: OFF", () => {
      state.b = !state.b;
      ctx.sfx.pop();
      render();
    });
    ctrlRow(ctx, [btnA, btnB]);

    function render() {
      schemLayer.replaceChildren();
      const loadOn = state.mode === "AND" ? state.a && state.b : state.a || state.b;
      btnA.textContent = "Coil A: " + (state.a ? "ON" : "OFF");
      btnB.textContent = "Coil B: " + (state.b ? "ON" : "OFF");

      // Left control side (5 V)
      panelBox(ctx, schemLayer, 44, 48, 220, 304, { rx: 16, fill: "var(--cir-svg-panel)" });
      ctx.shape(schemLayer, "text", { x: 154, y: 74, "text-anchor": "middle", "font-size": 13, "font-weight": 900, fill: "var(--cir-svg-blue)", text: "5 V Control Coils" });

      [
        { key: "a", y: 150, lbl: "Relay A", on: state.a },
        { key: "b", y: 270, lbl: "Relay B", on: state.b },
      ].forEach((r) => {
        const g = ctx.shape(schemLayer, "g", {});
        ctx.shape(g, "rect", {
          x: 68,
          y: r.y - 38,
          width: 172,
          height: 76,
          rx: 14,
          fill: r.on ? "var(--cir-mint)" : "var(--cir-svg-panel-alt)",
          stroke: r.on ? "#0f6e56" : "var(--cir-svg-panel-stroke)",
          "stroke-width": 2.4,
        });
        ctx.shape(g, "text", {
          x: 154,
          y: r.y - 4,
          "text-anchor": "middle",
          "font-size": 14,
          "font-weight": 900,
          fill: r.on ? "var(--cir-mint-ink)" : "var(--cir-svg-ink)",
          text: `${r.lbl}: ${r.on ? "ENERGIZED" : "IDLE"}`,
        });
        ctx.shape(g, "text", {
          x: 154,
          y: r.y + 18,
          "text-anchor": "middle",
          "font-size": 11.5,
          "font-weight": 700,
          fill: r.on ? "var(--cir-mint-ink)" : "var(--cir-svg-muted)",
          text: r.on ? "Magnet pulls switch shut" : "Tap to energize 5 V",
        });
        makeClickable(g, `Toggle ${r.lbl}`, () => {
          state[r.key] = !state[r.key];
          ctx.sfx.pop();
          render();
        });
      });

      // Right 24 V heavy load side
      panelBox(ctx, schemLayer, 290, 48, 306, 304, { rx: 16, fill: "var(--cir-svg-panel)" });
      ctx.shape(schemLayer, "text", { x: 443, y: 74, "text-anchor": "middle", "font-size": 13, "font-weight": 900, fill: "var(--cir-svg-coral)", text: "24 V Heavy Load Circuit" });

      if (state.mode === "AND") {
        ctx.shape(schemLayer, "path", { d: "M 326 150 L 326 112 L 552 112 L 552 292 L 326 292 L 326 240", fill: "none", stroke: loadOn ? "#d97706" : "var(--line-strong)", "stroke-width": 6 });
        // Contact A at (390, 112), Contact B at (480, 112)
        [
          { x: 372, on: state.a, lbl: "Sw A" },
          { x: 468, on: state.b, lbl: "Sw B" },
        ].forEach((sw) => {
          ctx.shape(schemLayer, "rect", { x: sw.x - 6, y: 90, width: 52, height: 36, fill: "var(--cir-svg-panel)" });
          ctx.shape(schemLayer, "circle", { cx: sw.x, cy: 112, r: 5, fill: "var(--cir-svg-ink)" });
          ctx.shape(schemLayer, "circle", { cx: sw.x + 40, cy: 112, r: 5, fill: "var(--cir-svg-ink)" });
          ctx.shape(schemLayer, "line", { x1: sw.x, y1: 112, x2: sw.on ? sw.x + 40 : sw.x + 32, y2: sw.on ? 112 : 88, stroke: sw.on ? "#0f6e56" : "#dc2626", "stroke-width": 5, "stroke-linecap": "round" });
          ctx.shape(schemLayer, "text", { x: sw.x + 20, y: 136, "text-anchor": "middle", "font-size": 11, "font-weight": 800, fill: "var(--cir-svg-ink)", text: sw.lbl });
        });
      } else {
        ctx.shape(schemLayer, "path", { d: "M 326 150 L 326 106 L 552 106 L 552 292 L 326 292 L 326 240", fill: "none", stroke: loadOn ? "#d97706" : "var(--line-strong)", "stroke-width": 6 });
        ctx.shape(schemLayer, "path", { d: "M 372 106 L 372 166 L 478 166 L 478 106", fill: "none", stroke: state.b ? "#d97706" : "var(--line-strong)", "stroke-width": 5 });
        [
          { x: 405, y: 106, on: state.a, lbl: "Sw A" },
          { x: 405, y: 166, on: state.b, lbl: "Sw B" },
        ].forEach((sw) => {
          ctx.shape(schemLayer, "rect", { x: sw.x - 6, y: sw.y - 22, width: 52, height: 34, fill: "var(--cir-svg-panel)" });
          ctx.shape(schemLayer, "circle", { cx: sw.x, cy: sw.y, r: 5, fill: "var(--cir-svg-ink)" });
          ctx.shape(schemLayer, "circle", { cx: sw.x + 40, cy: sw.y, r: 5, fill: "var(--cir-svg-ink)" });
          ctx.shape(schemLayer, "line", { x1: sw.x, y1: sw.y, x2: sw.on ? sw.x + 40 : sw.x + 32, y2: sw.on ? sw.y : sw.y - 22, stroke: sw.on ? "#0f6e56" : "#dc2626", "stroke-width": 5, "stroke-linecap": "round" });
          ctx.shape(schemLayer, "text", { x: sw.x + 20, y: sw.y + 20, "text-anchor": "middle", "font-size": 11, "font-weight": 800, fill: "var(--cir-svg-ink)", text: sw.lbl });
        });
      }

      drawBattery(ctx, schemLayer, 326, 200, "24 V");
      H.drawBulb(ctx, schemLayer, 552, 200, loadOn ? 1.0 : 0, "24V Load");

      ctx.status(
        loadOn ? `🔘 ${state.mode} Relay Logic: 24 V Load ON!` : `🔘 ${state.mode} Relay Logic: Load OFF.`,
        loadOn ? "good" : "warn",
      );
      addReadout(ctx, [
        ["Logic Wiring", `${state.mode} Contacts`],
        ["5V Coils", `A=${state.a ? 1 : 0}, B=${state.b ? 1 : 0}`],
        ["24V Load", loadOn ? "ON (24.0 V)" : "OFF (0 V)", loadOn ? "var(--success)" : "var(--coral)"],
        ["Isolation", "Magnetic (Safe 5V ↔ 24V)"],
      ]);
    }

    render();
  }

  // 2.9 Multimeter Continuity Probe
  function mountMultimeterContinuity(ctx) {
    const svg = ctx.svg("Multimeter continuity and resistance probe", "0 0 640 400");
    ctx.stage.append(svg);

    const parts = [
      { id: "wire", name: "Good Copper Wire", r: 0.4, x: 140, y: 120, color: "#f59e0b" },
      { id: "res", name: "100 Ω Resistor", r: 100, x: 140, y: 210, color: "#0ea5e9" },
      { id: "crack", name: "Broken Trace", r: Infinity, x: 140, y: 300, color: "#ef4444" },
    ];
    const state = { selected: parts[0], probeX: 250, probeY: 120 };
    panelBox(ctx, svg, 22, 22, 596, 356, { rx: 22 });

    ctx.shape(svg, "text", { x: 185, y: 58, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--cir-svg-ink)", text: "Drag Red Probe to Test Each Trace!" });

    const traceBoxes = new Map();
    parts.forEach((p) => {
      const g = ctx.shape(svg, "g", {});
      const box = ctx.shape(g, "rect", { x: 54, y: p.y - 32, width: 256, height: 64, rx: 14, fill: "var(--cir-svg-panel)", stroke: "var(--cir-svg-panel-stroke)", "stroke-width": 2.2 });
      ctx.shape(g, "circle", { cx: 82, cy: p.y, r: 7, fill: "#0f172a" });
      ctx.shape(g, "circle", { cx: 282, cy: p.y, r: 7, fill: "#dc2626" });
      if (p.id === "crack") {
        ctx.shape(g, "line", { x1: 82, y1: p.y, x2: 165, y2: p.y, stroke: p.color, "stroke-width": 5 });
        ctx.shape(g, "line", { x1: 195, y1: p.y, x2: 282, y2: p.y, stroke: p.color, "stroke-width": 5 });
      } else if (p.id === "res") {
        ctx.shape(g, "line", { x1: 82, y1: p.y, x2: 282, y2: p.y, stroke: "#d97706", "stroke-width": 4 });
        ctx.shape(g, "rect", { x: 142, y: p.y - 14, width: 80, height: 28, rx: 8, fill: "#fef3c7", stroke: "#b45309", "stroke-width": 2 });
        ctx.shape(g, "text", { x: 182, y: p.y + 4, "text-anchor": "middle", "font-size": 11, "font-weight": 900, fill: "#78350f", text: "100 Ω" });
      } else {
        ctx.shape(g, "line", { x1: 82, y1: p.y, x2: 282, y2: p.y, stroke: p.color, "stroke-width": 6 });
      }
      ctx.shape(g, "text", { x: 182, y: p.y - 16, "text-anchor": "middle", "font-size": 11, "font-weight": 800, fill: "var(--cir-svg-muted)", text: p.name });
      makeClickable(g, `Probe ${p.name}`, () => {
        state.selected = p;
        state.probeX = 282;
        state.probeY = p.y;
        beepIfContinuity();
        render();
      });
      traceBoxes.set(p.id, box);
    });

    // Multimeter body on right
    ctx.shape(svg, "rect", { x: 368, y: 66, width: 220, height: 268, rx: 22, fill: "#eab308", stroke: "#854d0e", "stroke-width": 3 });
    ctx.shape(svg, "rect", { x: 390, y: 90, width: 176, height: 86, rx: 10, fill: "#0f172a", stroke: "#334155", "stroke-width": 2 });
    const meterVal = ctx.shape(svg, "text", { x: 478, y: 138, "text-anchor": "middle", "font-size": 26, "font-weight": 900, fill: "#4ade80", text: "0.4 Ω" });
    const meterBeep = ctx.shape(svg, "text", { x: 478, y: 162, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "#38bdf8", text: "🔊 CONTINUITY BEEP!" });
    ctx.shape(svg, "circle", { cx: 478, cy: 252, r: 42, fill: "#1e293b", stroke: "#475569", "stroke-width": 3 });
    ctx.shape(svg, "text", { x: 478, y: 257, "text-anchor": "middle", "font-size": 13, "font-weight": 900, fill: "#facc15", text: "Ω / 🔊" });

    const probeWire = ctx.shape(svg, "path", { d: "", fill: "none", stroke: "#dc2626", "stroke-width": 3.5 });
    const probeHandle = ctx.handle(svg, state.probeX, state.probeY, {
      color: "#dc2626",
      r: 13,
      hitR: 26,
      label: "🔴",
      pulse: true,
      attrs: { "aria-label": "Drag red multimeter probe" },
      onDrag: {
        onMove(px, py) {
          state.probeX = clamp(px, 210, 355);
          state.probeY = clamp(py, 90, 330);
          let best = parts[0];
          let bestD = Infinity;
          for (const p of parts) {
            const d = Math.hypot(state.probeX - 282, state.probeY - p.y);
            if (d < bestD) {
              bestD = d;
              best = p;
            }
          }
          if (best.id !== state.selected.id) {
            state.selected = best;
            beepIfContinuity();
          }
          render();
        },
        onEnd() {
          state.probeX = 282;
          state.probeY = state.selected.y;
          render();
        },
      },
    });

    ctrlRow(ctx, parts.map((p) =>
      ctx.btn(p.name.split(" ")[0], () => {
        state.selected = p;
        state.probeX = 282;
        state.probeY = p.y;
        beepIfContinuity();
        render();
      }, { primary: p.id === "wire" }),
    ));

    function beepIfContinuity() {
      if (state.selected.r < 10) ctx.sfx.win();
      else if (Number.isFinite(state.selected.r)) ctx.sfx.pop();
      else ctx.sfx.boing();
    }

    function render() {
      const p = state.selected;
      moveHandle(probeHandle, state.probeX, state.probeY);
      probeWire.setAttribute("d", `M 412 310 Q 340 340, ${state.probeX.toFixed(1)} ${state.probeY.toFixed(1)}`);

      for (const [id, box] of traceBoxes.entries()) {
        box.setAttribute("stroke", id === p.id ? "#0d7a5f" : "var(--cir-svg-panel-stroke)");
        box.setAttribute("stroke-width", id === p.id ? "3.2" : "2.2");
      }

      const isBeep = p.r < 10;
      const isOpen = !Number.isFinite(p.r);
      meterVal.textContent = isOpen ? "O.L." : `${p.r.toFixed(p.r < 10 ? 1 : 0)} Ω`;
      meterVal.setAttribute("fill", isBeep ? "#4ade80" : isOpen ? "#f87171" : "#facc15");
      meterBeep.textContent = isBeep ? "🔊 BEEP! (< 10 Ω)" : isOpen ? "Open Loop (∞ Ω)" : "Resistive (No Beep)";

      ctx.status(
        isBeep ? `🔊 Continuity Beep! ${p.name} = ${p.r} Ω` : isOpen ? "O.L. (Open Limit) — wire trace is broken!" : `Measured ${p.r} Ω across ${p.name}.`,
        isBeep ? "good" : isOpen ? "danger" : "warn",
      );
      addReadout(ctx, [
        ["Probed Trace", p.name],
        ["Meter Reading", isOpen ? "O.L. (∞ Ω)" : `${p.r} Ω`, isBeep ? "var(--success)" : isOpen ? "var(--coral)" : undefined],
        ["Continuity (<10Ω)", isBeep ? "BEEP ✓" : "Silent"],
        ["Loop Status", isOpen ? "Broken" : "Closed"],
      ]);
    }

    render();
  }

  const U2_CHAPTERS = [
    {
      id: "ohms-law-vi",
      tier: "7-12",
      icon: "⚡",
      title: "Ohm's Law V = I·R",
      prompt: "Drag Voltage and Resistance handles to watch current flow live!",
      speech: {
        en: "Drag voltage up to push more current, or raise resistance to slow the charges down.",
        fr: "Augmente la tension pour pousser plus de courant, ou augmente la résistance pour le freiner.",
        zh: "把电压拉高会增大电流，把电阻调大则会阻碍电荷流动，电流随之减小。",
        yue: "拉高電壓會推大電流，加大電阻就會阻住電荷流動，令電流變細。",
      },
      biggerIdea: {
        summary: "Georg Ohm discovered that steady electric current equals battery push (Voltage) divided by path opposition (Resistance). Double the voltage and current doubles!",
        formula: "I = V / R   ·   V = I · R   ·   P = V · I",
        note: "Try keeping current constant at 0.50 A by doubling both V and R together.",
      },
      mount: (ctx) => mountOhmsLawVI(wrapCtx(ctx)),
    },
    {
      id: "series-resistor-ladder",
      tier: "7-12",
      icon: "📶",
      title: "Series Resistor Ladder",
      prompt: "Tap steps on the resistor ladder to add R_eq and measure each drop!",
      speech: {
        en: "Tap each resistor on the ladder to see how every drop adds up to the full battery voltage.",
        fr: "Touche chaque résistance de l'échelle pour voir que la somme des chutes vaut la tension totale.",
        zh: "点击串联阶梯上的每个电阻，观察各段压降之和如何刚好等于电源总电压。",
        yue: "撳串聯階梯上面嘅電阻，睇下每段壓降加埋點樣啱啱好等於電源總電壓。",
      },
      biggerIdea: {
        summary: "In a series ladder, the exact same current marches through every resistor one after another. Bigger resistors grab a larger share of the battery's voltage drop!",
        formula: "R_eq = R₁ + R₂ + R₃   ·   ΔV_k = I · R_k   ·   Σ ΔV_k = V_s",
        note: "Notice the stacked Voltage Drops bar on the right always equals V_s.",
      },
      mount: (ctx) => mountSeriesResistorLadder(wrapCtx(ctx)),
    },
    {
      id: "parallel-current-split",
      tier: "7-12",
      icon: "🔀",
      title: "Parallel Current Split",
      prompt: "Adjust branch resistors to watch source current split inversely with R!",
      speech: {
        en: "Current splits across parallel paths, sending faster flow down whichever branch has fewer ohms.",
        fr: "Le courant se divise entre les branches parallèles en passant surtout par le chemin le plus facile.",
        zh: "电流在并联支路中分流，电阻越小的支路流过的电荷越多、越快。",
        yue: "電流喺並聯支路入面分流，電阻越細嗰條路流過嘅電荷就越多越快。",
      },
      biggerIdea: {
        summary: "Adding another parallel lane gives charges an extra highway! That's why total equivalent resistance R_eq is always smaller than the smallest single resistor.",
        formula: "1/R_eq = 1/R₁ + 1/R₂   ·   I_tot = V/R₁ + V/R₂",
        note: "Set R₁ = R₂ to watch the total current split cleanly 50/50.",
      },
      mount: (ctx) => mountParallelCurrentSplit(wrapCtx(ctx)),
    },
    {
      id: "ohms-divider",
      tier: "7-12",
      icon: "📏",
      title: "Ohm's Law & Divider",
      prompt: "Tap R1 & R2 color bands and drag the oscilloscope probe to test nodes!",
      speech: {
        en: "Tap the resistor color bands to change their ohms, and move the probe to measure how the voltage splits.",
        fr: "Touche les anneaux des résistances pour changer leur valeur et déplace la sonde pour mesurer le diviseur de tension.",
        zh: "点击电阻色环改变阻值，并拖动示波器探头测量分压电路各节点的电压。",
        yue: "撳電阻色環改阻值，再拖動示波器探棒度吓分壓電路唔同節點嘅電壓。",
      },
      biggerIdea: {
        summary: "By Ohm's Law V = I·R, two resistors in series share the same current I = Vin / (R1 + R2), so the middle node voltage is proportional to R2.",
        formula: "I = Vin / (R1 + R2)   |   Vout = Vin · R2 / (R1 + R2)",
        note: "Color bands follow standard EIA digits: Brown(1), Black(0), Red(2), Orange(3), Yellow(4), Violet(7).",
      },
      mount: (ctx) => mountOhmsDivider(wrapCtx(ctx)),
    },
    {
      id: "diode-polarity",
      tier: "7-12",
      icon: "🔺",
      title: "LED Polarity & Diodes",
      prompt: "Align both the 1N4007 diode and LED arrows, and pick a safe resistor!",
      speech: {
        en: "Diodes act like one-way doors for electric current, and a resistor protects the LED from too much current.",
        fr: "Les diodes agissent comme des portes à sens unique, et la résistance protège la DEL contre un courant trop fort.",
        zh: "二极管就像电流的单向门，而串联电阻能限制电流，保护发光二极管不被烧坏。",
        yue: "二極管好似電流嘅單行道，串聯電阻幫手限流，保護發光二極管唔會燒壞。",
      },
      biggerIdea: {
        summary: "Silicon diodes conduct forward current once V > 0.7 V, and LEDs drop ~2.0 V. Without a current-limiting resistor, current spikes and damages the LED.",
        formula: "I_LED = (V_source − V_diode − V_LED) / R",
        note: "Try flipping either component to see reverse-bias blocking.",
      },
      mount: (ctx) => mountDiodePolarity(wrapCtx(ctx)),
    },
    {
      id: "capacitor-bucket",
      tier: "7-12",
      icon: "💧",
      title: "Capacitor Charge Tank",
      prompt: "Flip Charge/Drain and resize plate area to fill the electric charge tank!",
      speech: {
        en: "Stretch the capacitor plates wider to store more charge Q at the same battery voltage.",
        fr: "Élargis les plaques du condensateur pour stocker plus de charge Q à la même tension.",
        zh: "把电容极板拉宽就能增大电容量，在相同电压下储存更多电荷并延长充放电时间。",
        yue: "拉闊電容器極板可以加大電容量，喺同樣電壓下儲起更多電荷。",
      },
      biggerIdea: {
        summary: "A capacitor acts like a stretchy water tank for electric charge: wider plates hold more coulombs Q = C·V for every volt of push!",
        formula: "Q = C · V   ·   E = ½ C V²",
        note: "Flip the switch to Drain to watch the stored charge empty back down to zero.",
      },
      mount: (ctx) => mountCapacitorBucket(wrapCtx(ctx)),
    },
    {
      id: "electromagnet-coil",
      tier: "7-12",
      icon: "🧲",
      title: "Electromagnet Coil Turns",
      prompt: "Drag coil turns and current to lift heavier steel paperclips!",
      speech: {
        en: "Wrap more copper turns or boost current to strengthen the electromagnet and pick up more paperclips.",
        fr: "Ajoute des spires de cuivre ou augmente le courant pour soulever plus de trombones.",
        zh: "增加漆包线匝数或增大电流，就能增强电磁铁的磁场，吸起更多回形针。",
        yue: "繞多啲銅線圈數或者加大電流，電磁鐵磁力就會變強，吸起更多萬字夾。",
      },
      biggerIdea: {
        summary: "Every loop of wire adds its magnetic push in the same direction. Total magnetic strength grows with amp-turns N·I!",
        formula: "B ≈ μ₀ · (N / L) · I",
        note: "Notice 24 turns at 1.5 A lifts the same load as 12 turns at 3.0 A (both equal 36 A-turns).",
      },
      mount: (ctx) => mountElectromagnetCoil(wrapCtx(ctx)),
    },
    {
      id: "relay-switch-logic",
      tier: "7-12",
      icon: "🔘",
      title: "Relay Switch Logic",
      prompt: "Use tiny 5 V coil buttons to snap heavy 24 V relays in AND/OR logic!",
      speech: {
        en: "Use small five-volt coils to click heavy relay switches on and off in series AND or parallel OR logic.",
        fr: "Utilise de petites bobines cinq volts pour commander de gros relais en logique ET ou OU.",
        zh: "用小小的五伏电磁线圈去吸合二十四伏强电触点，搭出与逻辑和或逻辑开关。",
        yue: "用細細個五伏線圈去吸合二十四伏重電開關，砌出與門同或門邏輯。",
      },
      biggerIdea: {
        summary: "A relay uses a safe, tiny electromagnet coil to mechanically pull shut a heavy high-voltage contact. Wiring two relays in series makes AND; wiring in parallel makes OR!",
        formula: "AND: Y = A · B   |   OR: Y = A + B",
        note: "Your car starter uses a relay so a small dashboard key switch doesn't melt!",
      },
      mount: (ctx) => mountRelaySwitchLogic(wrapCtx(ctx)),
    },
    {
      id: "multimeter-continuity",
      tier: "7-12",
      icon: "📟",
      title: "Multimeter Probe Lab",
      prompt: "Drag red and black meter probes to hunt down open wires and hidden ohms!",
      speech: {
        en: "Touch the red multimeter probe to each trace to hear a continuity beep on good wires and spot open breaks.",
        fr: "Touche chaque piste avec la sonde rouge pour entendre le bip de continuité et repérer les coupures.",
        zh: "拖动万用表红表笔去测量每条导线，听见蜂鸣声表示导通良好，显示 O.L. 表示断路。",
        yue: "拖動萬用錶紅探棒度每條線，聽到咇咇聲代表通電良好，O.L. 就代表斷路。",
      },
      biggerIdea: {
        summary: "Technicians use continuity mode to send a tiny safe test current through a wire. Under 10 Ω triggers an instant beep; a broken trace reads O.L. (Open Limit).",
        formula: "Beep if R < 10 Ω   |   Open Circuit ⇒ R → ∞ (O.L.)",
        note: "A 100 Ω resistor still conducts, so it measures 100 Ω without triggering the short-circuit beep.",
      },
      mount: (ctx) => mountMultimeterContinuity(wrapCtx(ctx)),
    },
  ];

  S.registerUnit("circuits", "u2-ohms-components", U2_CHAPTERS);
})();
