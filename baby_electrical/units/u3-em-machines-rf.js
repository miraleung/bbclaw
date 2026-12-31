/* Unit 3 (High School): Faraday, Maxwell-Ampère, Phasors, Impedance Matching, Induction Slip, RLC PF & RF (9 chapters). */
(() => {
  const S = window.StemStudio;
  const K = window.BabyElectricalKit;
  const { clamp, fmt, safeDiv, addReadout, ctrlRow, rafLoop, moveHandle, svgBtn, wrapCtx, C } = K;

  // 3.1 (Preserved) Faraday Induction — preserves Auto Slide Magnet & Induced EMF > 5 V
  function mountFaradayInduction(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Faraday electromagnetic induction", "0 0 640 400");
    ctx.stage.append(svg);

    const state = { magX: 165, prevX: 165, polarity: 1, turns: 12, emf: 0, slideRaf: 0 };
    const coilX = 355, coilY = 230;
    ctx.onCleanup(() => {
      if (state.slideRaf) cancelAnimationFrame(state.slideRaf);
    });

    ctx.shape(svg, "rect", { x: 20, y: 20, width: 600, height: 360, rx: 22, fill: "var(--el-svg-panel-alt)", stroke: "var(--el-svg-stroke)", "stroke-width": 2 });
    ctx.shape(svg, "line", { x1: 75, y1: coilY, x2: 565, y2: coilY, stroke: "var(--el-svg-stroke)", "stroke-width": 4, "stroke-dasharray": "6 6" });

    for (let i = -3; i <= 3; i++) {
      ctx.shape(svg, "ellipse", { cx: coilX + i * 16, cy: coilY, rx: 14, ry: 44, fill: "none", stroke: "#b45309", "stroke-width": 5 });
    }

    const magGroup = ctx.shape(svg, "g", { class: "stem-draggable", style: "cursor: grab" });
    const magLeft = ctx.shape(magGroup, "rect", { x: -55, y: -20, width: 55, height: 40, rx: 6, fill: "#b91c1c" });
    const magRight = ctx.shape(magGroup, "rect", { x: 0, y: -20, width: 55, height: 40, rx: 6, fill: "#1d4ed8" });
    const magN = ctx.shape(magGroup, "text", { x: -28, y: 6, "text-anchor": "middle", "font-size": 16, "font-weight": 900, fill: "#ffffff", text: "N" });
    const magS = ctx.shape(magGroup, "text", { x: 28, y: 6, "text-anchor": "middle", "font-size": 16, "font-weight": 900, fill: "#ffffff", text: "S" });
    ctx.shape(magGroup, "rect", { x: -65, y: -32, width: 130, height: 64, fill: "transparent" });

    for (let i = -3; i <= 3; i++) {
      ctx.shape(svg, "path", {
        d: `M ${coilX + i * 16} ${coilY - 44} A 14 44 0 0 1 ${coilX + i * 16} ${coilY + 44}`,
        fill: "none",
        stroke: "#f59e0b",
        "stroke-width": 5.5,
        "stroke-linecap": "round",
      });
    }

    ctx.shape(svg, "path", { d: `M ${coilX - 48} ${coilY - 44} L ${coilX - 48} 88 L 220 88`, fill: "none", stroke: "#d97706", "stroke-width": 4.5 });
    ctx.shape(svg, "path", { d: `M ${coilX + 48} ${coilY - 44} L ${coilX + 48} 88 L 495 88`, fill: "none", stroke: "#d97706", "stroke-width": 4.5 });

    ctx.shape(svg, "circle", { cx: 220, cy: 96, r: 44, fill: "var(--el-svg-panel)", stroke: "var(--el-svg-ink)", "stroke-width": 2.5 });
    ctx.shape(svg, "path", { d: "M 188 96 A 32 32 0 0 1 252 96", fill: "none", stroke: "var(--el-svg-stroke)", "stroke-width": 4 });
    const needle = ctx.shape(svg, "line", { x1: 220, y1: 112, x2: 220, y2: 68, stroke: "#ef4444", "stroke-width": 3.5, "stroke-linecap": "round" });
    ctx.shape(svg, "text", { x: 220, y: 128, "text-anchor": "middle", "font-size": 11, "font-weight": 800, text: "EMF Meter" });

    const bulbHalo = ctx.shape(svg, "circle", { cx: 495, cy: 88, r: 44, fill: "#fde047", opacity: 0 });
    const bulbGlass = ctx.shape(svg, "circle", { cx: 495, cy: 88, r: 22, fill: "var(--el-svg-panel)", stroke: "var(--el-svg-ink)", "stroke-width": 2.5 });
    ctx.shape(svg, "text", { x: 495, y: 128, "text-anchor": "middle", "font-size": 11, "font-weight": 800, text: "Induced Bulb" });

    ctx.drag(magGroup, {
      onStart() {
        if (state.slideRaf) {
          cancelAnimationFrame(state.slideRaf);
          state.slideRaf = 0;
        }
      },
      onMove(px) {
        state.magX = clamp(px, 95, 545);
        magGroup.setAttribute("transform", `translate(${fmt(state.magX, 1)}, ${coilY})`);
      },
    });
    magGroup.setAttribute("transform", `translate(${state.magX}, ${coilY})`);

    const turnChips = ctx.chipGroup(
      [
        { value: 6, label: "6 Turns" },
        { value: 12, label: "12 Turns" },
        { value: 24, label: "24 Turns" },
      ],
      state.turns,
      (v) => {
        state.turns = Number(v);
      },
    );
    const btnFlip = ctx.btn("Flip Magnet N↔S", () => {
      state.polarity *= -1;
      magLeft.setAttribute("fill", state.polarity > 0 ? "#b91c1c" : "#1d4ed8");
      magRight.setAttribute("fill", state.polarity > 0 ? "#1d4ed8" : "#b91c1c");
      magN.textContent = state.polarity > 0 ? "N" : "S";
      magS.textContent = state.polarity > 0 ? "S" : "N";
      ctx.sfx.pop();
    });
    const btnPulse = ctx.btn("Auto Slide Magnet", () => {
      if (state.slideRaf) cancelAnimationFrame(state.slideRaf);
      const startX = state.magX;
      const targetX = state.magX < coilX ? 515 : 135;
      const startTime = performance.now();
      const duration = 680;
      ctx.sfx.whoosh();
      function stepSlide(now) {
        const p = clamp((now - startTime) / duration, 0, 1);
        const ease = 0.5 - 0.5 * Math.cos(Math.PI * p);
        state.magX = startX + (targetX - startX) * ease;
        magGroup.setAttribute("transform", `translate(${fmt(state.magX, 1)}, ${coilY})`);
        if (p < 1) state.slideRaf = requestAnimationFrame(stepSlide);
        else state.slideRaf = 0;
      }
      state.slideRaf = requestAnimationFrame(stepSlide);
    }, { primary: true });
    ctrlRow(ctx, [turnChips, btnFlip, btnPulse]);

    function fluxAt(x) {
      const dx = (x - coilX) / 58;
      return state.polarity * Math.exp(-dx * dx);
    }

    rafLoop(ctx, (dt) => {
      const phiPrev = fluxAt(state.prevX);
      const phiNow = fluxAt(state.magX);
      const dPhiDt = (phiNow - phiPrev) / dt;
      state.prevX = state.magX;

      const targetEmf = -state.turns * dPhiDt * 0.65;
      state.emf += (targetEmf - state.emf) * Math.min(1, dt * 12);

      const mag = Math.abs(state.emf);
      const glow = clamp(mag / 8, 0, 1);
      bulbHalo.setAttribute("opacity", fmt(glow * 0.7, 2));
      bulbGlass.setAttribute("fill", glow > 0.08 ? `rgba(253,224,71,${fmt(clamp(0.2 + glow * 0.8, 0.2, 1), 2)})` : "var(--el-svg-panel)");

      const ang = ((clamp(state.emf * 5, -52, 52) - 90) * Math.PI) / 180;
      needle.setAttribute("x2", fmt(220 + Math.cos(ang) * 40, 1));
      needle.setAttribute("y2", fmt(112 + Math.sin(ang) * 40, 1));

      ctx.status(
        mag > 0.6
          ? `⚡ Induced EMF = ${fmt(state.emf, 1)} V! Motion generates electricity!`
          : "Drag the magnet quickly back & forth inside the coil!",
        mag > 0.6 ? "good" : "",
      );
      addReadout(ctx, [
        ["Induced EMF", fmt(state.emf, 2) + " V", mag > 0.6 ? "var(--el-svg-green)" : undefined],
        ["Coil Turns N", String(state.turns)],
        ["Magnetic Flux Φ", fmt(phiNow, 2) + " mWb"],
        ["Bulb Power", fmt(glow * 100, 0) + "%"],
      ]);
    });
  }

  // 3.2 Maxwell-Ampère Magnetic Loop
  function mountMaxwellAmpere(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Maxwell-Ampere magnetic loop", "0 0 640 400");
    ctx.stage.append(svg);

    const cx = 320, cy = 200;
    const state = {
      loopR: 105,
      wires: [
        { x: 275, y: 200, i: 4.0, color: "#ef4444", label: "+4A" },
        { x: 365, y: 200, i: -2.0, color: "#38bdf8", label: "−2A" },
      ],
      dPhiEdt: 0,
    };

    ctx.shape(svg, "rect", { x: 18, y: 18, width: 604, height: 364, rx: 22, fill: "#0f172a", stroke: "#334155", "stroke-width": 2 });
    const loopCircle = ctx.shape(svg, "circle", { cx, cy, r: state.loopR, fill: "rgba(56, 189, 248, 0.09)", stroke: "#fde047", "stroke-width": 3, "stroke-dasharray": "8 6" });
    const bArrows = Array.from({ length: 12 }, (_, k) => {
      const a = (k / 12) * Math.PI * 2;
      return ctx.shape(svg, "line", { x1: 0, y1: 0, x2: 0, y2: 0, stroke: "#4ade80", "stroke-width": 3, "stroke-linecap": "round" });
    });

    const wireHandles = state.wires.map((w) =>
      ctx.handle(svg, w.x, w.y, {
        color: w.color,
        r: 14,
        hitR: 26,
        label: w.i > 0 ? "⊙" : "⊗",
        onDrag: {
          onMove(px, py) {
            w.x = clamp(px, 60, 580);
            w.y = clamp(py, 60, 340);
            render();
          },
        },
      }),
    );

    const rHandle = ctx.handle(svg, cx + state.loopR, cy, {
      color: "#fde047",
      r: 12,
      hitR: 26,
      label: "R",
      pulse: true,
      onDrag: {
        onMove(px, py) {
          state.loopR = clamp(Math.hypot(px - cx, py - cy), 45, 165);
          render();
        },
      },
    });

    const btnDisp = ctx.btn("Displacement I_d: 0 A", () => {
      state.dPhiEdt = state.dPhiEdt === 0 ? 3.0 : 0;
      btnDisp.textContent = state.dPhiEdt ? "Displacement I_d: +3.0 A" : "Displacement I_d: 0 A";
      ctx.sfx.chime();
      render();
    });
    ctrlRow(ctx, [
      ctx.btn("Flip Wire 2 (±2A)", () => {
        state.wires[1].i *= -1;
        ctx.sfx.pop();
        render();
      }, { primary: true }),
      btnDisp,
    ]);

    function render() {
      loopCircle.setAttribute("r", fmt(state.loopR, 1));
      moveHandle(rHandle, cx + state.loopR, cy);

      let iEnc = 0;
      state.wires.forEach((w, idx) => {
        moveHandle(wireHandles[idx], w.x, w.y, { label: w.i > 0 ? "⊙" : "⊗" });
        if (Math.hypot(w.x - cx, w.y - cy) <= state.loopR) iEnc += w.i;
      });
      const iEff = iEnc + state.dPhiEdt;
      const rMeters = state.loopR / 100;
      const mu0 = 1.2566; // uT·m/A
      const bMicroT = (mu0 * iEff) / (2 * Math.PI * rMeters);
      const circ = mu0 * iEff;

      bArrows.forEach((ln, k) => {
        const a = (k / 12) * Math.PI * 2;
        const px = cx + Math.cos(a) * state.loopR;
        const py = cy + Math.sin(a) * state.loopR;
        const sign = iEff >= 0 ? 1 : -1;
        const tx = -Math.sin(a) * sign;
        const ty = Math.cos(a) * sign;
        const len = clamp(Math.abs(bMicroT) * 14, 0, 22);
        ln.setAttribute("x1", fmt(px - tx * len * 0.4, 1));
        ln.setAttribute("y1", fmt(py - ty * len * 0.4, 1));
        ln.setAttribute("x2", fmt(px + tx * len * 0.6, 1));
        ln.setAttribute("y2", fmt(py + ty * len * 0.6, 1));
        ln.setAttribute("opacity", Math.abs(iEff) < 0.05 ? "0.15" : "0.95");
      });

      ctx.status(`∮ B·dl = μ₀·I_eff = ${fmt(circ, 2)} µT·m (I_enc = ${fmt(iEnc, 1)} A, I_d = ${fmt(state.dPhiEdt, 1)} A)`, "good");
      addReadout(ctx, [
        ["Loop Radius r", fmt(rMeters, 2) + " m"],
        ["Enclosed I_enc", fmt(iEnc, 1) + " A"],
        ["∮ B·dl", fmt(circ, 2) + " µT·m", "var(--el-svg-green)"],
        ["Mean B(r)", fmt(bMicroT, 2) + " µT"],
      ]);
    }
    render();
  }

  // 3.3 Three-Phase Balanced 120° Phasors
  function mountThreePhasePhasors(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Three-phase 120 degree phasor diagram", "0 0 640 400");
    ctx.stage.append(svg);

    const cx = 215, cy = 205, scale = 12;
    const state = { ia: 8, ib: 8, ic: 8 };
    const angles = [0, -120, -240];
    const colors = ["#ef4444", "#f59e0b", "#0ea5e9"];

    ctx.shape(svg, "rect", { x: 18, y: 18, width: 604, height: 364, rx: 22, fill: "#0f172a", stroke: "#334155", "stroke-width": 2 });
    [4, 8, 12].forEach((r) => ctx.shape(svg, "circle", { cx, cy, r: r * scale, fill: "none", stroke: "#334155", "stroke-width": 1.3 }));
    ctx.shape(svg, "line", { x1: cx - 150, y1: cy, x2: cx + 150, y2: cy, stroke: "#334155", "stroke-width": 1.5 });
    ctx.shape(svg, "line", { x1: cx, y1: cy - 150, x2: cx, y2: cy + 150, stroke: "#334155", "stroke-width": 1.5 });

    const vecLines = [0, 1, 2].map((i) =>
      ctx.shape(svg, "line", { x1: cx, y1: cy, x2: cx, y2: cy, stroke: colors[i], "stroke-width": 4.5, "stroke-linecap": "round" }),
    );
    const neutralLine = ctx.shape(svg, "line", { x1: cx, y1: cy, x2: cx, y2: cy, stroke: "#4ade80", "stroke-width": 5, "stroke-linecap": "round" });

    // Tip-to-tail panel on right
    ctx.shape(svg, "rect", { x: 405, y: 46, width: 198, height: 308, rx: 16, fill: "#1e293b", stroke: "#334155", "stroke-width": 2 });
    ctx.shape(svg, "text", { x: 504, y: 74, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "#f8fafc", text: "Tip-to-Tail Sum = I_N" });
    const sumPaths = [0, 1, 2].map((i) =>
      ctx.shape(svg, "line", { x1: 504, y1: 205, x2: 504, y2: 205, stroke: colors[i], "stroke-width": 3.5, "stroke-linecap": "round" }),
    );
    const sumIn = ctx.shape(svg, "line", { x1: 504, y1: 205, x2: 504, y2: 205, stroke: "#4ade80", "stroke-width": 4, "stroke-dasharray": "4 4" });
    const inBadge = ctx.shape(svg, "text", { x: 504, y: 332, "text-anchor": "middle", "font-size": 14, "font-weight": 900, fill: "#4ade80", text: "|I_N| = 0.0 A" });

    const keys = ["ia", "ib", "ic"];
    const handles = keys.map((k, idx) => {
      const th = (angles[idx] * Math.PI) / 180;
      return ctx.handle(svg, cx + Math.cos(th) * state[k] * scale, cy - Math.sin(th) * state[k] * scale, {
        color: colors[idx],
        r: 11,
        hitR: 25,
        label: ["A", "B", "C"][idx],
        pulse: idx === 0,
        onDrag: {
          onMove(px, py) {
            const proj = (px - cx) * Math.cos(th) + (cy - py) * Math.sin(th);
            state[k] = clamp(proj / scale, 0, 12);
            render();
          },
        },
      });
    });

    ctrlRow(ctx, [
      ctx.btn("Balance (8, 8, 8 A)", () => {
        state.ia = 8;
        state.ib = 8;
        state.ic = 8;
        ctx.sfx.win();
        render();
      }, { primary: true }),
      ctx.btn("Drop Phase C (Fault)", () => {
        state.ia = 8;
        state.ib = 8;
        state.ic = 0;
        ctx.sfx.boing();
        render();
      }),
    ]);

    function render() {
      let sx = 0, sy = 0;
      let tx = 504, ty = 215;
      keys.forEach((k, i) => {
        const mag = state[k];
        const th = (angles[i] * Math.PI) / 180;
        const dx = Math.cos(th) * mag * scale;
        const dy = -Math.sin(th) * mag * scale;
        vecLines[i].setAttribute("x2", fmt(cx + dx, 1));
        vecLines[i].setAttribute("y2", fmt(cy + dy, 1));
        moveHandle(handles[i], cx + dx, cy + dy);

        sumPaths[i].setAttribute("x1", fmt(tx, 1));
        sumPaths[i].setAttribute("y1", fmt(ty, 1));
        tx += dx * 0.55;
        ty += dy * 0.55;
        sumPaths[i].setAttribute("x2", fmt(tx, 1));
        sumPaths[i].setAttribute("y2", fmt(ty, 1));

        sx += Math.cos(th) * mag;
        sy += Math.sin(th) * mag;
      });
      neutralLine.setAttribute("x2", fmt(cx + sx * scale, 1));
      neutralLine.setAttribute("y2", fmt(cy - sy * scale, 1));
      sumIn.setAttribute("x1", "504");
      sumIn.setAttribute("y1", "215");
      sumIn.setAttribute("x2", fmt(tx, 1));
      sumIn.setAttribute("y2", fmt(ty, 1));

      const iN = Math.hypot(sx, sy);
      inBadge.textContent = `|I_N| = ${fmt(iN, 2)} A`;
      inBadge.setAttribute("fill", iN < 0.3 ? "#4ade80" : "#facc15");

      ctx.status(
        iN < 0.3 ? "✅ Balanced 120° phasors form a closed triangle — Zero neutral current!" : `Unbalanced load! Neutral carries I_N = ${fmt(iN, 2)} A`,
        iN < 0.3 ? "good" : "warn",
      );
      addReadout(ctx, [
        ["Phase Currents", `${fmt(state.ia, 1)} / ${fmt(state.ib, 1)} / ${fmt(state.ic, 1)} A`],
        ["Neutral |I_N|", fmt(iN, 2) + " A", iN < 0.3 ? "var(--el-svg-green)" : "var(--el-svg-amber)"],
      ]);
    }
    render();
  }

  // 3.4 Transformer Turns & Impedance Reflection
  function mountImpedanceReflection(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Transformer impedance reflection Z1 = a^2 Z2", "0 0 640 400");
    ctx.stage.append(svg);

    const state = { turnsA: 5.0, zSource: 200, zLoad: 8 }; // optimal a = sqrt(200/8) = 5.0
    ctx.shape(svg, "rect", { x: 18, y: 18, width: 604, height: 364, rx: 22, fill: "var(--el-svg-panel-alt)", stroke: "var(--el-svg-stroke)", "stroke-width": 2 });

    // Power transfer curve Z_in vs Power % (top x=70..570, y=50..215)
    const gx0 = 70, gx1 = 570, gy0 = 56, gy1 = 215;
    ctx.shape(svg, "rect", { x: 40, y: 34, width: 560, height: 206, rx: 16, fill: "#0f172a", stroke: "#334155", "stroke-width": 2 });
    ctx.shape(svg, "text", { x: 320, y: 54, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "#f8fafc", text: "Power Delivered to 8 Ω Speaker vs Turns Ratio a = N1/N2" });
    ctx.shape(svg, "line", { x1: gx0, y1: gy1, x2: gx1, y2: gy1, stroke: "#475569", "stroke-width": 2 });
    const pCurve = ctx.shape(svg, "path", { d: "", fill: "none", stroke: "#38bdf8", "stroke-width": 3.5 });

    // Bottom schematic Z_s = 200 Ω -> Transformer (a:1) -> Z_L = 8 Ω
    ctx.shape(svg, "rect", { x: 40, y: 254, width: 560, height: 110, rx: 16, fill: "var(--el-svg-panel)", stroke: "var(--el-svg-stroke)", "stroke-width": 2 });
    ctx.shape(svg, "text", { x: 135, y: 300, "text-anchor": "middle", "font-size": 14, "font-weight": 900, text: "Amp Z_s = 200 Ω" });
    const reflTxt = ctx.shape(svg, "text", { x: 320, y: 300, "text-anchor": "middle", "font-size": 15, "font-weight": 900, fill: "var(--el-svg-blue)", text: "a = 5.0 → Z_in = 200 Ω" });
    ctx.shape(svg, "text", { x: 505, y: 300, "text-anchor": "middle", "font-size": 14, "font-weight": 900, text: "Speaker Z_L = 8 Ω" });
    ctx.shape(svg, "text", { x: 320, y: 334, "text-anchor": "middle", "font-size": 12, "font-weight": 700, fill: "var(--el-svg-muted)", text: "Drag the gold handle to match Z_in = Z_s!" });

    const aToX = (a) => gx0 + ((a - 1) / 9) * (gx1 - gx0);
    const xToA = (px) => clamp(1 + ((px - gx0) / (gx1 - gx0)) * 9, 1, 10);

    function powerRatio(a) {
      const zin = a * a * state.zLoad;
      const pMax = 1 / (4 * state.zSource);
      const p = zin / Math.pow(state.zSource + zin, 2);
      return p / pMax; // 0..1
    }

    const aHandle = ctx.handle(svg, aToX(state.turnsA), gy0 + 20, {
      color: "#facc15",
      r: 12,
      hitR: 26,
      label: "a",
      pulse: true,
      onDrag: {
        onMove(px) {
          state.turnsA = xToA(px);
          render();
        },
      },
    });

    ctrlRow(ctx, [
      ctx.btn("Match Z_in = 200 Ω (a = 5.0)", () => {
        state.turnsA = 5.0;
        ctx.sfx.win();
        render();
      }, { primary: true }),
      ctx.btn("1:1 Direct (No Match)", () => {
        state.turnsA = 1.0;
        ctx.sfx.pop();
        render();
      }),
    ]);

    function render() {
      let d = "";
      for (let i = 0; i <= 80; i++) {
        const a = 1 + (i / 80) * 9;
        const pr = powerRatio(a);
        const x = aToX(a);
        const y = gy1 - pr * (gy1 - gy0 - 10);
        d += (i === 0 ? "M " : " L ") + `${fmt(x, 1)} ${fmt(y, 1)}`;
      }
      pCurve.setAttribute("d", d);

      const zin = state.turnsA * state.turnsA * state.zLoad;
      const pr = powerRatio(state.turnsA);
      const hx = aToX(state.turnsA);
      const hy = gy1 - pr * (gy1 - gy0 - 10);
      moveHandle(aHandle, hx, hy);
      reflTxt.textContent = `a = ${fmt(state.turnsA, 2)} → Z_in = ${fmt(zin, 0)} Ω`;

      const matched = Math.abs(zin - state.zSource) < 25;
      ctx.status(
        matched
          ? `✅ Impedance Matched! Z_in = ${fmt(zin, 0)} Ω delivers ${fmt(pr * 100, 1)}% max speaker power!`
          : `Mismatch: Z_in = ${fmt(zin, 0)} Ω vs 200 Ω — only ${fmt(pr * 100, 1)}% power transferred!`,
        matched ? "good" : "warn",
      );
      addReadout(ctx, [
        ["Turns Ratio a", fmt(state.turnsA, 2) + " : 1"],
        ["Reflected Z_in", fmt(zin, 1) + " Ω"],
        ["Power Transfer", fmt(pr * 100, 1) + "%", matched ? "var(--el-svg-green)" : "var(--el-svg-coral)"],
      ]);
    }
    render();
  }

  // 3.5 Induction Motor Slip & Torque-Speed Curve
  function mountInductionSlip(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Induction motor torque-speed curve", "0 0 640 400");
    ctx.stage.append(svg);

    const state = { tLoad: 0.45, r2Scale: 1.0 }; // normalized load torque 0..1.15
    const gx0 = 64, gx1 = 588, gy0 = 56, gy1 = 326;

    ctx.shape(svg, "rect", { x: 18, y: 18, width: 604, height: 364, rx: 22, fill: "#0f172a", stroke: "#334155", "stroke-width": 2 });
    ctx.shape(svg, "text", { x: 320, y: 42, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "#f8fafc", text: "Induction Motor Torque τ(s) vs Speed (0 → 1800 RPM)" });
    ctx.shape(svg, "line", { x1: gx0, y1: gy1, x2: gx1, y2: gy1, stroke: "#64748b", "stroke-width": 2 });
    ctx.shape(svg, "line", { x1: gx0, y1: gy0, x2: gx0, y2: gy1, stroke: "#64748b", "stroke-width": 2 });

    const klossPath = ctx.shape(svg, "path", { d: "", fill: "none", stroke: "#38bdf8", "stroke-width": 3.5 });
    const loadLine = ctx.shape(svg, "line", { x1: gx0, y1: 220, x2: gx1, y2: 220, stroke: "#facc15", "stroke-width": 2.2, "stroke-dasharray": "6 5" });
    const opDot = ctx.shape(svg, "circle", { cx: 500, cy: 220, r: 8, fill: "#4ade80", stroke: "#ffffff", "stroke-width": 2 });

    const tToY = (t) => gy1 - clamp(t / 1.2, 0, 1) * (gy1 - gy0);
    const yToT = (py) => clamp(((gy1 - py) / (gy1 - gy0)) * 1.2, 0.05, 1.12);

    const loadHandle = ctx.handle(svg, gx0 + 50, tToY(state.tLoad), {
      color: "#facc15",
      r: 12,
      hitR: 26,
      label: "τL",
      pulse: true,
      onDrag: {
        onMove(_, py) {
          state.tLoad = yToT(py);
          render();
        },
      },
    });

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: 0.6, label: "Low R2 (High Eff)" },
          { value: 1.0, label: "Standard R2" },
          { value: 2.2, label: "High R2 (Soft Start)" },
        ],
        state.r2Scale,
        (v) => {
          state.r2Scale = Number(v);
          render();
        },
      ),
    ]);

    function torqueKloss(s) {
      const sm = 0.18 * state.r2Scale;
      const denom = s / sm + sm / Math.max(1e-4, s);
      return (2 * 1.0) / denom; // peak = 1.0 at s = sm
    }

    function render() {
      let d = "";
      for (let i = 0; i <= 100; i++) {
        const rpmFrac = i / 100;
        const s = Math.max(0.001, 1 - rpmFrac);
        const tau = torqueKloss(s);
        const x = gx0 + rpmFrac * (gx1 - gx0);
        const y = tToY(tau);
        d += (i === 0 ? "M " : " L ") + `${fmt(x, 1)} ${fmt(y, 1)}`;
      }
      klossPath.setAttribute("d", d);

      const ly = tToY(state.tLoad);
      loadLine.setAttribute("y1", fmt(ly, 1));
      loadLine.setAttribute("y2", fmt(ly, 1));
      moveHandle(loadHandle, gx0 + 48, ly);

      // Find stable operating slip on right side of peak (0 <= s <= sm)
      const sm = 0.18 * state.r2Scale;
      let sOp = 1.0;
      const stalled = state.tLoad > 1.0;
      if (!stalled) {
        let lo = 0.001, hi = Math.min(1, sm);
        for (let it = 0; it < 30; it++) {
          const mid = 0.5 * (lo + hi);
          if (torqueKloss(mid) < state.tLoad) lo = mid;
          else hi = mid;
        }
        sOp = 0.5 * (lo + hi);
      }
      const rpm = 1800 * (1 - sOp);
      const opX = gx0 + (1 - sOp) * (gx1 - gx0);
      opDot.setAttribute("cx", fmt(opX, 1));
      opDot.setAttribute("cy", fmt(stalled ? tToY(torqueKloss(1)) : ly, 1));
      opDot.setAttribute("fill", stalled ? "#ef4444" : "#4ade80");

      ctx.status(
        stalled ? "🛑 Pull-out stall! Load exceeds breakdown torque (1.0 pu)!" : `Running at ${Math.round(rpm)} RPM · Slip s = ${fmt(sOp * 100, 1)}%`,
        stalled ? "danger" : "good",
      );
      addReadout(ctx, [
        ["Load Torque τ_L", fmt(state.tLoad, 2) + " pu"],
        ["Rotor Slip s", stalled ? "100% (Stalled)" : fmt(sOp * 100, 2) + "%", stalled ? "var(--el-svg-coral)" : "var(--el-svg-green)"],
        ["Rotor Speed", `${Math.round(rpm)} / 1800 RPM`],
      ]);
    }
    render();
  }

  // 3.6 RLC Power Factor cos φ Correction
  function mountRlcPowerFactor(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("RLC Power Triangle and Power Factor Correction", "0 0 640 400");
    ctx.stage.append(svg);

    const P = 80; // 80 kW real power
    const QL = 60; // 60 kVAR inductive motor bank
    const state = { qc: 20 };

    ctx.shape(svg, "rect", { x: 18, y: 18, width: 604, height: 364, rx: 22, fill: "#0f172a", stroke: "#334155", "stroke-width": 2 });
    const ox = 110, oy = 250, sc = 3.8;
    ctx.shape(svg, "line", { x1: ox, y1: oy, x2: ox + P * sc, y2: oy, stroke: "#4ade80", "stroke-width": 5, "stroke-linecap": "round" });
    ctx.shape(svg, "text", { x: ox + (P * sc) / 2, y: oy + 24, "text-anchor": "middle", "font-size": 14, "font-weight": 900, fill: "#4ade80", text: "Real Power P = 80 kW" });

    const qIndLine = ctx.shape(svg, "line", { x1: ox + P * sc, y1: oy, x2: ox + P * sc, y2: oy - QL * sc, stroke: "#f97316", "stroke-width": 3, "stroke-dasharray": "5 4" });
    void qIndLine;
    const qNetLine = ctx.shape(svg, "line", { x1: ox + P * sc, y1: oy, x2: ox + P * sc, y2: oy - 40 * sc, stroke: "#38bdf8", "stroke-width": 5, "stroke-linecap": "round" });
    const sLine = ctx.shape(svg, "line", { x1: ox, y1: oy, x2: ox + P * sc, y2: oy - 40 * sc, stroke: "#fde047", "stroke-width": 4.5, "stroke-linecap": "round" });
    const qLbl = ctx.shape(svg, "text", { x: ox + P * sc + 14, y: oy - 90, "font-size": 13, "font-weight": 800, fill: "#38bdf8", text: "Q_net" });
    const sLbl = ctx.shape(svg, "text", { x: ox + 135, y: oy - 85, "font-size": 14, "font-weight": 900, fill: "#fde047", text: "S = 100 kVA" });

    const qcToY = (qc) => oy - (QL - qc) * sc;
    const yToQc = (py) => clamp(QL - (oy - py) / sc, 0, 85);

    const qcHandle = ctx.handle(svg, ox + P * sc, qcToY(state.qc), {
      color: "#38bdf8",
      r: 13,
      hitR: 26,
      label: "C",
      pulse: true,
      onDrag: {
        onMove(_, py) {
          state.qc = yToQc(py);
          render();
        },
      },
    });

    ctrlRow(ctx, [
      ctx.btn("Unity PF (Qc = 60 kVAR)", () => {
        state.qc = 60;
        ctx.sfx.win();
        render();
      }, { primary: true }),
      ctx.btn("No Capacitor (Qc = 0)", () => {
        state.qc = 0;
        ctx.sfx.pop();
        render();
      }),
    ]);

    function render() {
      const qNet = QL - state.qc;
      const S = Math.hypot(P, qNet);
      const pf = safeDiv(P, S, 1);
      const qy = qcToY(state.qc);
      qNetLine.setAttribute("y2", fmt(qy, 1));
      sLine.setAttribute("y2", fmt(qy, 1));
      moveHandle(qcHandle, ox + P * sc, qy);
      qLbl.textContent = `Q = ${fmt(qNet, 0)} kVAR`;
      qLbl.setAttribute("y", fmt(clamp((oy + qy) / 2, 55, 340), 1));
      sLbl.textContent = `S = ${fmt(S, 1)} kVA`;

      ctx.status(
        pf > 0.98 ? `✅ Unity Power Factor cos φ = ${fmt(pf, 3)}! Minimum grid current!` : `Power Factor cos φ = ${fmt(pf, 3)} · Drag C down to cancel lagging Q_L!`,
        pf > 0.98 ? "good" : "warn",
      );
      addReadout(ctx, [
        ["Real / Reactive", `${P} kW / ${fmt(qNet, 1)} kVAR`],
        ["Apparent Power S", `${fmt(S, 1)} kVA`],
        ["Power Factor cos φ", fmt(pf, 3), pf > 0.98 ? "var(--el-svg-green)" : "var(--el-svg-amber)"],
      ]);
    }
    render();
  }

  // 3.7 (Preserved) RF Antennas & VSWR
  function mountRfAntennas(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("RF dipole standing wave and polar radiation lobe", "0 0 640 400");
    ctx.stage.append(svg);

    const state = { lenLambda: 0.34, stub: false, phase: 0 };
    ctx.shape(svg, "rect", { x: 18, y: 18, width: 604, height: 364, rx: 22, fill: "var(--el-svg-panel-alt)", stroke: "var(--el-svg-stroke)", "stroke-width": 2 });

    ctx.shape(svg, "rect", { x: 32, y: 36, width: 316, height: 328, rx: 16, fill: "#0f172a", stroke: "#334155", "stroke-width": 2 });
    ctx.shape(svg, "text", { x: 190, y: 58, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "#cbd5e1", text: "Feedline Standing Wave & Dipole" });
    ctx.shape(svg, "line", { x1: 56, y1: 200, x2: 266, y2: 200, stroke: "#475569", "stroke-width": 2 });
    const swPath = ctx.shape(svg, "path", { d: "", fill: "none", stroke: "#38bdf8", "stroke-width": 3 });

    const rodTop = ctx.shape(svg, "line", { x1: 286, y1: 192, x2: 286, y2: 110, stroke: "#facc15", "stroke-width": 7, "stroke-linecap": "round" });
    const rodBot = ctx.shape(svg, "line", { x1: 286, y1: 208, x2: 286, y2: 290, stroke: "#facc15", "stroke-width": 7, "stroke-linecap": "round" });
    const lenTxt = ctx.shape(svg, "text", { x: 286, y: 344, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "#facc15", text: "L = 0.50λ" });

    const pcx = 482, pcy = 205;
    ctx.shape(svg, "rect", { x: 364, y: 36, width: 242, height: 328, rx: 16, fill: "var(--el-svg-panel)", stroke: "var(--el-svg-stroke)", "stroke-width": 2 });
    ctx.shape(svg, "text", { x: pcx, y: 58, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, text: "Polar Radiation Pattern" });
    [35, 70, 100].forEach((r) => ctx.shape(svg, "circle", { cx: pcx, cy: pcy, r, fill: "none", stroke: "var(--el-svg-stroke)", "stroke-width": 1.3 }));
    const lobePath = ctx.shape(svg, "path", { d: "", fill: "rgba(14, 165, 233, 0.25)", stroke: "var(--el-svg-blue)", "stroke-width": 3 });

    const lenToY = (l) => 190 - ((l - 0.15) / 0.7) * 110;
    const yToLen = (y) => clamp(0.15 + ((190 - y) / 110) * 0.7, 0.15, 0.85);

    const lenHandle = ctx.handle(svg, 286, lenToY(state.lenLambda), {
      color: "#facc15",
      r: 12,
      hitR: 26,
      pulse: true,
      onDrag: {
        onMove(_, py) {
          state.lenLambda = yToLen(py);
          updateStatic();
        },
      },
    });

    const btnStub = ctx.btn("Stub Match: OFF", () => {
      state.stub = !state.stub;
      btnStub.textContent = "Stub Match: " + (state.stub ? "ON" : "OFF");
      ctx.sfx.pop();
      updateStatic();
    });
    const btnTune = ctx.btn("Tune λ/2 (0.50λ)", () => {
      state.lenLambda = 0.5;
      ctx.sfx.win();
      updateStatic();
    }, { primary: true });
    ctrlRow(ctx, [btnStub, btnTune]);

    function calcMetrics() {
      const dL = state.lenLambda - 0.5;
      const R = clamp(73 * Math.pow(state.lenLambda / 0.5, 2.2), 12, 180);
      const X = state.stub ? dL * 40 : dL * 460;
      const z0 = 50;
      const num = Math.hypot(R - z0, X);
      const den = Math.hypot(R + z0, X);
      const gamma = clamp(num / den, 0.02, 0.96);
      const vswr = (1 + gamma) / (1 - gamma);
      const eff = (1 - gamma * gamma) * 100;
      return { R, X, gamma, vswr, eff };
    }

    function updateStatic() {
      const topY = lenToY(state.lenLambda);
      const span = 192 - topY;
      rodTop.setAttribute("y2", fmt(topY, 1));
      rodBot.setAttribute("y2", fmt(208 + span, 1));
      moveHandle(lenHandle, 286, topY);
      lenTxt.textContent = `L = ${fmt(state.lenLambda, 2)} λ`;

      const m = calcMetrics();
      const scale = (m.eff / 100) * 95;
      let dLobe = "";
      for (let i = 0; i <= 72; i++) {
        const ang = (i / 72) * Math.PI * 2;
        const pattern = Math.pow(Math.abs(Math.cos(ang)), state.lenLambda > 0.65 ? 0.7 : 1.1);
        const r = pattern * scale;
        const x = pcx + Math.cos(ang) * r;
        const y = pcy + Math.sin(ang) * r;
        dLobe += (i === 0 ? "M " : " L ") + `${fmt(x, 1)} ${fmt(y, 1)}`;
      }
      lobePath.setAttribute("d", dLobe + " Z");

      ctx.status(
        m.vswr < 1.6 ? `📡 Tuned! VSWR = ${fmt(m.vswr, 2)} : 1 · ${fmt(m.eff, 0)}% Radiated` : `Mismatch! VSWR = ${fmt(m.vswr, 2)} : 1 · Reflected wave bouncing back!`,
        m.vswr < 1.6 ? "good" : "warn",
      );
      addReadout(ctx, [
        ["Dipole Length", fmt(state.lenLambda, 2) + " λ"],
        ["Antenna Z_A", `${fmt(m.R, 0)} ${m.X >= 0 ? "+" : "−"} j${fmt(Math.abs(m.X), 0)} Ω`],
        ["VSWR", fmt(m.vswr, 2) + " : 1", m.vswr < 1.6 ? "var(--el-svg-green)" : "var(--el-svg-coral)"],
        ["Radiated Power", fmt(m.eff, 1) + "%"],
      ]);
    }

    rafLoop(ctx, (dt) => {
      state.phase += dt * 4.5;
      const m = calcMetrics();
      let d = "";
      for (let i = 0; i <= 90; i++) {
        const u = i / 90;
        const x = 56 + u * 210;
        const fwd = Math.sin(u * 14 - state.phase);
        const ref = m.gamma * Math.sin(u * 14 + state.phase);
        const y = 200 - (fwd + ref) * 28;
        d += (i === 0 ? "M " : " L ") + `${fmt(x, 1)} ${fmt(y, 1)}`;
      }
      swPath.setAttribute("d", d);
    });
    updateStatic();
  }

  // 3.8 (Preserved) AM/FM Radio Tuning
  function mountAmFmRadio(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("AM FM radio spectrum and modulated carrier", "0 0 640 400");
    ctx.stage.append(svg);

    const stations = [
      { freq: 91.5, name: "91.5 Jazz", msgFreq: 2 },
      { freq: 98.7, name: "98.7 STEM", msgFreq: 3 },
      { freq: 104.3, name: "104.3 Pop", msgFreq: 4.5 },
    ];
    const state = { freq: 98.7, mod: "FM", phase: 0 };

    ctx.shape(svg, "rect", { x: 18, y: 18, width: 604, height: 364, rx: 22, fill: "var(--el-svg-panel-alt)", stroke: "var(--el-svg-stroke)", "stroke-width": 2 });

    const sx0 = 48, sx1 = 592, syBase = 148;
    ctx.shape(svg, "rect", { x: 32, y: 34, width: 576, height: 136, rx: 16, fill: "#0f172a", stroke: "#334155", "stroke-width": 2 });
    ctx.shape(svg, "line", { x1: sx0, y1: syBase, x2: sx1, y2: syBase, stroke: "#475569", "stroke-width": 2 });

    const fToX = (f) => sx0 + ((f - 88) / 20) * (sx1 - sx0);
    const xToF = (x) => clamp(88 + ((x - sx0) / (sx1 - sx0)) * 20, 88, 108);

    for (const st of stations) {
      const x = fToX(st.freq);
      ctx.shape(svg, "path", { d: `M ${x - 24} ${syBase} Q ${x} ${syBase - 95} ${x + 24} ${syBase}`, fill: "rgba(56, 189, 248, 0.28)", stroke: "#38bdf8", "stroke-width": 2.5 });
      ctx.shape(svg, "text", { x, y: 54, "text-anchor": "middle", "font-size": 11, "font-weight": 800, fill: "#bae6fd", text: st.name });
    }

    const tunerLine = ctx.shape(svg, "line", { x1: fToX(state.freq), y1: 42, x2: fToX(state.freq), y2: syBase, stroke: "#facc15", "stroke-width": 3 });
    const tunerHandle = ctx.handle(svg, fToX(state.freq), 116, {
      color: "#facc15",
      r: 12,
      hitR: 26,
      pulse: true,
      onDrag: {
        onMove(px) {
          state.freq = xToF(px);
          updateTuner();
        },
      },
    });

    ctx.shape(svg, "rect", { x: 32, y: 184, width: 576, height: 182, rx: 16, fill: "#0f172a", stroke: "#334155", "stroke-width": 2 });
    const modTitle = ctx.shape(svg, "text", { x: 48, y: 206, "font-size": 12, "font-weight": 800, fill: "#cbd5e1", text: "FM Modulated Carrier (Gold) & Audio (Green)" });
    const carrierPath = ctx.shape(svg, "path", { d: "", fill: "none", stroke: "#facc15", "stroke-width": 2.2 });
    const audioPath = ctx.shape(svg, "path", { d: "", fill: "none", stroke: "#4ade80", "stroke-width": 2.8 });

    const modChips = ctx.chipGroup(["AM", "FM"], state.mod, (v) => {
      state.mod = v;
      updateTuner();
    });
    const btnLock = ctx.btn("Tune 98.7 STEM", () => {
      state.freq = 98.7;
      ctx.sfx.chime();
      updateTuner();
    }, { primary: true });
    ctrlRow(ctx, [modChips, btnLock]);

    function nearestStation() {
      let best = stations[0];
      let minD = Infinity;
      for (const st of stations) {
        const d = Math.abs(state.freq - st.freq);
        if (d < minD) {
          minD = d;
          best = st;
        }
      }
      return { st: best, dist: minD, strength: Math.exp(-(minD * minD) / 0.35) };
    }

    function updateTuner() {
      const x = fToX(state.freq);
      tunerLine.setAttribute("x1", fmt(x, 1));
      tunerLine.setAttribute("x2", fmt(x, 1));
      moveHandle(tunerHandle, x, 116);
      modTitle.textContent = `${state.mod} Modulated RF Carrier (Gold) & Recovered Audio (Green)`;
    }

    rafLoop(ctx, (dt) => {
      state.phase += dt * 3.0;
      const { st, strength } = nearestStation();
      const locked = strength > 0.55;

      let dCar = "", dAud = "";
      for (let i = 0; i <= 150; i++) {
        const u = i / 150;
        const x = sx0 + u * (sx1 - sx0);
        const msg = Math.sin(u * Math.PI * 2 * st.msgFreq - state.phase);
        const noise = (1 - strength) * (Math.sin(i * 19.3 + state.phase * 9) * 0.7);
        const yAud = 326 - (msg * strength + noise * 0.6) * 24;

        let yCar;
        if (state.mod === "AM") {
          const env = 0.55 + 0.4 * msg * strength;
          yCar = 248 - env * Math.sin(u * Math.PI * 36) * 34;
        } else {
          const instPhase = u * Math.PI * 32 + 3.8 * strength * Math.cos(u * Math.PI * 2 * st.msgFreq - state.phase);
          yCar = 248 - Math.sin(instPhase) * 34;
        }
        dCar += (i === 0 ? "M " : " L ") + `${fmt(x, 1)} ${fmt(yCar, 1)}`;
        dAud += (i === 0 ? "M " : " L ") + `${fmt(x, 1)} ${fmt(yAud, 1)}`;
      }
      carrierPath.setAttribute("d", dCar);
      audioPath.setAttribute("d", dAud);

      ctx.status(
        locked ? `📻 Locked: ${st.name} (${state.mod}) · Signal ${fmt(strength * 100, 0)}%` : `Tuning ${fmt(state.freq, 1)} MHz · Static noise — slide toward 91.5, 98.7, or 104.3`,
        locked ? "good" : "warn",
      );
      addReadout(ctx, [
        ["Tuner Freq", fmt(state.freq, 1) + " MHz"],
        ["Station Lock", locked ? st.name : "Static / Searching", locked ? "var(--el-svg-green)" : "var(--el-svg-coral)"],
        ["Modulation", state.mod === "AM" ? "AM (Amplitude)" : "FM (Frequency)"],
        ["Signal SNR", fmt(strength * 32, 1) + " dB"],
      ]);
    });
    updateTuner();
  }

  // 3.9 (Preserved) Fourier Harmonics
  function mountFourierHarmonics(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Fourier harmonic spectrum and synthesized waveform", "0 0 640 400");
    ctx.stage.append(svg);

    const state = { amps: [1.0, 0.33, 0.2, 0.14], signs: [1, 1, 1, 1] };
    const orders = [1, 3, 5, 7];

    ctx.shape(svg, "rect", { x: 18, y: 18, width: 604, height: 364, rx: 22, fill: "var(--el-svg-panel-alt)", stroke: "var(--el-svg-stroke)", "stroke-width": 2 });

    const wx0 = 46, wx1 = 594, wyMid = 115, wyAmp = 68;
    ctx.shape(svg, "rect", { x: 32, y: 34, width: 576, height: 162, rx: 16, fill: "#0f172a", stroke: "#334155", "stroke-width": 2 });
    ctx.shape(svg, "line", { x1: wx0, y1: wyMid, x2: wx1, y2: wyMid, stroke: "#334155", "stroke-width": 1.5 });
    const wavePath = ctx.shape(svg, "path", { d: "", fill: "none", stroke: "#38bdf8", "stroke-width": 3.5, "stroke-linejoin": "round" });

    ctx.shape(svg, "rect", { x: 32, y: 208, width: 576, height: 158, rx: 16, fill: "var(--el-svg-panel)", stroke: "var(--el-svg-stroke)", "stroke-width": 2 });
    const barBaseY = 336, barMaxH = 98;
    const barXs = [125, 255, 385, 515];
    const barColors = ["#0ea5e9", "#7c3aed", "#f59e0b", "#16a34a"];

    const bars = orders.map((n, idx) => {
      const x = barXs[idx];
      ctx.shape(svg, "line", { x1: x, y1: barBaseY - barMaxH, x2: x, y2: barBaseY, stroke: "var(--el-svg-stroke)", "stroke-width": 8, "stroke-linecap": "round" });
      const rect = ctx.shape(svg, "rect", { x: x - 24, y: barBaseY - 40, width: 48, height: 40, rx: 8, fill: barColors[idx], opacity: 0.85 });
      const lbl = ctx.shape(svg, "text", { x, y: 356, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, text: `${n}f` });
      const h = ctx.handle(svg, x, barBaseY - state.amps[idx] * barMaxH, {
        color: barColors[idx],
        r: 11,
        hitR: 25,
        pulse: idx === 1,
        onDrag: {
          onMove(_, py) {
            state.amps[idx] = clamp((barBaseY - py) / barMaxH, 0, 1.0);
            state.signs[idx] = 1;
            render();
          },
        },
      });
      return { rect, lbl, h, x };
    });

    ctrlRow(ctx, [
      ctx.btn("Square Wave", () => {
        state.amps = [1.0, 1 / 3, 1 / 5, 1 / 7];
        state.signs = [1, 1, 1, 1];
        ctx.sfx.chime();
        render();
      }, { primary: true }),
      ctx.btn("Triangle Wave", () => {
        state.amps = [1.0, 1 / 9, 1 / 25, 1 / 49];
        state.signs = [1, -1, 1, -1];
        ctx.sfx.chime();
        render();
      }),
      ctx.btn("Pure Sine (f)", () => {
        state.amps = [1.0, 0, 0, 0];
        state.signs = [1, 1, 1, 1];
        ctx.sfx.pop();
        render();
      }),
    ]);

    function render() {
      bars.forEach((b, i) => {
        const hPx = state.amps[i] * barMaxH;
        b.rect.setAttribute("y", fmt(barBaseY - hPx, 1));
        b.rect.setAttribute("height", fmt(Math.max(4, hPx), 1));
        moveHandle(b.h, b.x, barBaseY - hPx);
        b.lbl.textContent = `${orders[i]}f: ${fmt(state.signs[i] * state.amps[i], 2)}`;
      });

      let d = "";
      for (let s = 0; s <= 180; s++) {
        const u = s / 180;
        const theta = u * Math.PI * 4;
        let yVal = 0;
        for (let k = 0; k < 4; k++) {
          yVal += state.signs[k] * state.amps[k] * Math.sin(orders[k] * theta);
        }
        const x = wx0 + u * (wx1 - wx0);
        const y = wyMid - (yVal / 1.35) * wyAmp;
        d += (s === 0 ? "M " : " L ") + `${fmt(x, 1)} ${fmt(y, 1)}`;
      }
      wavePath.setAttribute("d", d);

      const fund = Math.max(0.01, state.amps[0]);
      const harmSq = state.amps[1] ** 2 + state.amps[2] ** 2 + state.amps[3] ** 2;
      const thd = (Math.sqrt(harmSq) / fund) * 100;

      ctx.status(`Fourier Synthesis · Total Harmonic Distortion (THD) = ${fmt(thd, 1)}%`, "good");
      addReadout(ctx, [
        ["Fundamental (1f)", fmt(state.amps[0], 2)],
        ["3f / 5f / 7f", `${fmt(state.amps[1], 2)} / ${fmt(state.amps[2], 2)} / ${fmt(state.amps[3], 2)}`],
        ["THD", fmt(thd, 1) + "%"],
      ]);
    }
    render();
  }

  S.registerUnit("electrical", "u3-em-machines-rf", [
    {
      id: "faraday-induction",
      tier: "hs",
      icon: "🧲",
      title: "Magnets & Induction",
      prompt: "Drag the bar magnet quickly through the copper coil to light the bulb!",
      speech: {
        en: "Move the magnet fast through the copper coil to create electricity by Faraday's law of induction.",
        fr: "Déplace rapidement l'aimant dans la bobine de cuivre pour produire du courant par induction de Faraday.",
        zh: "在铜线圈中快速来回移动磁铁，利用法拉第电磁感应产生电流点亮灯泡。",
        yue: "喺銅線圈入面快速郁動磁石，用電磁感應發電點著個燈泡。",
      },
      biggerIdea: {
        summary: "A stationary magnet produces zero voltage. Only a CHANGING magnetic flux through the coil induces electromotive force (EMF) and lights the bulb.",
        formula: "EMF = −N · (dΦ_B / dt)",
        note: "Reversing direction flips the meter needle to the opposite polarity!",
      },
      mount: mountFaradayInduction,
    },
    {
      id: "maxwell-ampere-loop",
      tier: "hs",
      icon: "⭕",
      title: "Maxwell-Ampère Magnetic Loop",
      prompt: "Drag the Amperian loop radius and move wires in or out to measure ∮ B·dl = μ₀ I_enc!",
      speech: {
        en: "Resize the Amperian loop and slide current-carrying wires inside or outside to test Maxwell-Ampere's law.",
        fr: "Ajuste le rayon du contour d'Ampère et déplace les fils pour vérifier le théorème d'Ampère-Maxwell.",
        zh: "拖动安培环路半径并移动载流导线进出环路，验证环路磁感应强度积分与包围电流成正比。",
        yue: "拖動安培環路半徑同埋移動載流導線進出環路，驗證磁場環路積分定律。",
      },
      biggerIdea: {
        summary: "Draw any closed loop around currents: the magnetic swirl added around the loop depends ONLY on the total current piercing the loop—plus changing electric flux (Maxwell's displacement current)!",
        formula: "∮ B · dl = μ₀ (I_enclosed + ε₀ dΦ_E/dt)",
        note: "Notice that moving a wire outside the loop instantly drops its contribution to zero.",
      },
      mount: mountMaxwellAmpere,
    },
    {
      id: "three-phase-phasors",
      tier: "hs",
      icon: "📐",
      title: "3-Phase 120° Phasors",
      prompt: "Drag Phase A, B, C load currents to unbalance the Y-load and watch neutral current I_N!",
      speech: {
        en: "Drag the three phase phasors spaced 120 degrees apart and watch when they cancel to zero neutral current.",
        fr: "Modifie les trois phaseurs espacés de 120 degrés pour observer l'apparition du courant neutre.",
        zh: "拖动相隔 120 度的三相电流相量，观察平衡时中性线电流为零、不平衡时矢量合成的过程。",
        yue: "拖動相隔 120 度嘅三相電流相量，睇吓平衡時零線電流歸零、唔平衡時點樣合成。",
      },
      biggerIdea: {
        summary: "Three equal currents spaced 120° apart form an equilateral triangle that closes right back to zero! Unbalance any phase and the leftover arrow flows down the neutral wire.",
        formula: "I_N = I_A∠0° + I_B∠−120° + I_C∠−240°",
        note: "Power utilities balance neighborhood houses across phases A, B, and C to keep I_N tiny.",
      },
      mount: mountThreePhasePhasors,
    },
    {
      id: "transformer-impedance-reflection",
      tier: "hs",
      icon: "🔊",
      title: "Impedance Reflection & Matching",
      prompt: "Drag transformer turns ratio a = N1/N2 to match an 8 Ω speaker to a 200 Ω tube amp!",
      speech: {
        en: "Tune the transformer turns ratio to reflect an eight-ohm speaker up to two hundred ohms for maximum audio power.",
        fr: "Ajuste le rapport de transformation pour adapter le haut-parleur de 8 ohms à l'ampli de 200 ohms.",
        zh: "调节变压器匝数比，把 8 欧姆扬声器阻抗折算为 200 欧姆，实现最大功率传输匹配。",
        yue: "調校變壓器匝數比，將 8 歐姆喇叭阻抗折算成 200 歐姆實現最大功率傳輸。",
      },
      biggerIdea: {
        summary: "A transformer multiplies impedance by the SQUARE of its turns ratio! Choosing a = √(200/8) = 5 makes an 8 Ω speaker look like a perfect 200 Ω match to the amplifier.",
        formula: "Z_in = (N₁ / N₂)² Z_L   |   Max Power when Z_in = Z_source",
        note: "Audio output transformers and RF baluns rely on this exact Z_in = a² Z_L rule.",
      },
      mount: mountImpedanceReflection,
    },
    {
      id: "induction-motor-slip",
      tier: "hs",
      icon: "🏭",
      title: "Induction Motor Slip & Torque",
      prompt: "Drag shaft load torque along the Kloss curve to watch slip s and breakdown torque!",
      speech: {
        en: "Drag the shaft load torque up and down the Kloss torque-speed curve to observe rotor slip and pull-out stall.",
        fr: "Déplace le couple résistant sur la courbe de Kloss pour suivre le glissement et le décrochage.",
        zh: "沿克洛斯转矩曲线拖动负载转矩，观察异步电机的转差率变化与临界失速点。",
        yue: "沿住轉矩曲線拖動負載轉矩，睇吓感應電機嘅轉差率同埋失速臨界點。",
      },
      biggerIdea: {
        summary: "An induction rotor must spin slightly slower than the stator magnetic wave—that small speed gap is called slip s. Slip induces rotor currents that create torque, up to a peak breakdown limit!",
        formula: "s = (ω_s − ω_r) / ω_s   |   τ(s) = 2 τ_max / (s/s_m + s_m/s)",
        note: "Adding rotor resistance R₂ moves peak torque to lower speeds for heavy starting loads.",
      },
      mount: mountInductionSlip,
    },
    {
      id: "rlc-power-factor",
      tier: "hs",
      icon: "🔺",
      title: "RLC Power Factor cos φ",
      prompt: "Drag capacitor bank Q_C on the power triangle to correct lagging power factor toward 1.00!",
      speech: {
        en: "Slide the capacitor bank on the power triangle to cancel inductive reactive power and raise power factor toward one.",
        fr: "Ajuste la batterie de condensateurs sur le triangle des puissances pour ramener le cos phi vers 1.",
        zh: "在功率三角形上拖动补偿电容无功功率，抵消感性无功并把功率因数校正到 1。",
        yue: "喺功率三角形拖動電容補償，抵消感性無功並將功率因數拉高到 1。",
      },
      biggerIdea: {
        summary: "Motors borrow magnetic reactive power Q_L back and forth every AC cycle, inflating wire current S without doing real work P! Adding local capacitors supplies Q_C right on site.",
        formula: "S = √(P² + (Q_L − Q_C)²)   |   PF = cos φ = P / S",
        note: "Factories install switched capacitor banks to avoid utility low-power-factor penalties.",
      },
      mount: mountRlcPowerFactor,
    },
    {
      id: "rf-antennas",
      tier: "hs",
      icon: "📡",
      title: "RF Antennas & VSWR",
      prompt: "Drag dipole length toward 0.50λ to eliminate standing waves & focus the lobe!",
      speech: {
        en: "Resize the dipole antenna toward half a wavelength to minimize VSWR reflection and radiate maximum power.",
        fr: "Ajuste le dipôle vers une demi-longueur d'onde pour minimiser le TOS et maximiser le rayonnement.",
        zh: "把偶极子天线臂长调节到半波长附近，降低驻波比反射并增强辐射方向图。",
        yue: "將偶極天線長度調去半波長附近，減低駐波比反射同時集中輻射能量。",
      },
      biggerIdea: {
        summary: "A half-wave dipole (L = 0.50λ) cancels reactive impedance (X ≈ 0, R_r ≈ 73 Ω), closely matching a 50 Ω coax feedline for low VSWR and clean figure-8 radiation.",
        formula: "Γ = (Z_A − Z0)/(Z_A + Z0)   |   VSWR = (1 + |Γ|) / (1 − |Γ|)",
        note: "A quarter-wave stub match cancels remaining mismatch reactance to pull VSWR toward 1.0.",
      },
      mount: mountRfAntennas,
    },
    {
      id: "am-fm-radio",
      tier: "hs",
      icon: "📻",
      title: "AM/FM Radio Tuning",
      prompt: "Slide the tuner needle onto a carrier peak and compare AM vs FM waves!",
      speech: {
        en: "Slide the radio tuner onto a carrier peak to lock the signal and compare AM amplitude with FM frequency shifts.",
        fr: "Fais glisser le curseur sur un pic de fréquence pour capter la station et comparer l'AM à la FM.",
        zh: "拖动收音机调谐指针锁定电台载波峰值，对比调幅波的振幅变化与调频波的疏密变化。",
        yue: "拖動收音機調諧指針鎖定電台載波峰值，比較調幅 AM 同調頻 FM 嘅波形變化。",
      },
      biggerIdea: {
        summary: "Radio stations ride audio m(t) onto a fast carrier cos(ωc·t). AM varies carrier height; FM varies carrier frequency—making FM much tougher against static noise!",
        formula: "AM: [1 + m(t)]·cos(ωc t)   |   FM: cos(ωc t + β∫m(τ)dτ)",
        note: "Locking within ±0.8 MHz of 91.5, 98.7, or 104.3 MHz clears out the static.",
      },
      mount: mountAmFmRadio,
    },
    {
      id: "fourier-harmonics",
      tier: "hs",
      icon: "〰️",
      title: "Fourier Harmonics",
      prompt: "Drag the f, 3f, 5f, 7f bars up and down to sculpt a square or triangle wave!",
      speech: {
        en: "Drag the harmonic bars to see how adding odd sine waves builds a sharp square wave or triangle wave.",
        fr: "Ajuste la hauteur des harmoniques pour voir comment des sinus impairs forment une onde carrée ou triangulaire.",
        zh: "拖动各次谐波柱的高度，看看奇次正弦波叠加如何拼出方波和三角波。",
        yue: "拖動唔同諧波柱嘅高度，睇吓奇次正弦波點樣砌出方波同埋三角波。",
      },
      biggerIdea: {
        summary: "Jean-Baptiste Fourier proved any periodic signal can be synthesized from sine waves. Adding odd harmonics 1, 1/3, 1/5, 1/7 forms a square wave!",
        formula: "Square: y(t) = (4/π) Σ [sin((2k−1)ωt) / (2k−1)]",
        note: "Alternating the sign of 3f and 7f with 1/n² decay produces a triangle wave.",
      },
      mount: mountFourierHarmonics,
    },
  ]);
})();
