/* Unit 3 (High School): Trig, Conics, Logs & Complex Plane — 9 interactive chapters. */
(() => {
  const S = window.StemStudio;
  const C = window.StemEngines.common;
  const G = window.StemEngines.graph;
  const { clamp, fmt, safeDiv } = C;

  function H() {
    return window.HsmLab;
  }

  // 1. HS: Unit Circle & Trig Waves (existing)
  function mountUnitCircleWaves(ctx) {
    const lab = H();
    const svg = ctx.svg("Unit circle linked to sine cosine tangent waves", "0 0 640 400");
    ctx.stage.append(svg);

    const cx = 148;
    const cy = 196;
    const r = 98;
    const waveX0 = 286;
    const waveW = 312;

    let theta = Math.PI / 4;
    let waveMode = "both";

    const bgLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const waveLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const angleHandle = ctx.handle(handleLayer, cx + r * Math.cos(theta), cy - r * Math.sin(theta), {
      color: "var(--hsm-svg-amber)",
      r: 14,
      hitR: 24,
      label: "θ",
      pulse: true,
      attrs: { "aria-label": "Drag angle theta around the unit circle" },
      onDrag: {
        onMove: (px, py) => {
          let ang = Math.atan2(cy - py, px - cx);
          if (ang < 0) ang += Math.PI * 2;
          theta = ang;
          ctx.sfx.tone(240 + (Math.sin(theta) + 1) * 140, 0.05);
          render();
        },
      },
    });

    function render() {
      bgLayer.replaceChildren();
      waveLayer.replaceChildren();

      ctx.shape(bgLayer, "circle", { cx, cy, r, fill: "var(--surface-lowest)", stroke: "var(--line-strong)", "stroke-width": 2.2 });
      ctx.shape(bgLayer, "line", { x1: cx - r - 16, y1: cy, x2: cx + r + 16, y2: cy, stroke: "var(--line-strong)" });
      ctx.shape(bgLayer, "line", { x1: cx, y1: cy - r - 16, x2: cx, y2: cy + r + 16, stroke: "var(--line-strong)" });

      ctx.shape(bgLayer, "rect", { x: waveX0, y: cy - r - 16, width: waveW, height: 2 * r + 32, rx: 14, fill: "var(--surface-lowest)", stroke: "var(--line)", "stroke-width": 1.5 });
      ctx.shape(bgLayer, "line", { x1: waveX0, y1: cy, x2: waveX0 + waveW, y2: cy, stroke: "var(--line-strong)" });
      for (const frac of [0.25, 0.5, 0.75, 1]) {
        const xx = waveX0 + frac * waveW;
        ctx.shape(bgLayer, "line", { x1: xx, y1: cy - r, x2: xx, y2: cy + r, stroke: "var(--line)", "stroke-dasharray": "4 4" });
      }
      ctx.shape(bgLayer, "text", { x: waveX0 + waveW * 0.5, y: cy + r + 32, "text-anchor": "middle", "font-size": 11.5, fill: "var(--ink)" }, "π (180°)");
      ctx.shape(bgLayer, "text", { x: waveX0 + waveW, y: cy + r + 32, "text-anchor": "end", "font-size": 11.5, fill: "var(--ink)" }, "2π (360°)");

      const px = cx + r * Math.cos(theta);
      const py = cy - r * Math.sin(theta);

      ctx.shape(waveLayer, "line", { x1: cx, y1: cy, x2: px, y2: cy, stroke: "var(--hsm-svg-sky)", "stroke-width": 4 });
      ctx.shape(waveLayer, "line", { x1: px, y1: cy, x2: px, y2: py, stroke: "var(--hsm-svg-green)", "stroke-width": 4 });
      ctx.shape(waveLayer, "line", { x1: cx, y1: cy, x2: px, y2: py, stroke: "var(--hsm-svg-amber)", "stroke-width": 2.8 });

      const sinFull = [];
      const cosFull = [];
      const sinActive = [];
      const cosActive = [];
      for (let i = 0; i <= 96; i++) {
        const t = (i / 96) * Math.PI * 2;
        const xx = waveX0 + (t / (Math.PI * 2)) * waveW;
        const ys = cy - r * Math.sin(t);
        const yc = cy - r * Math.cos(t);
        sinFull.push([xx, ys]);
        cosFull.push([xx, yc]);
        if (t <= theta + 0.04) {
          sinActive.push([xx, ys]);
          cosActive.push([xx, yc]);
        }
      }

      if (waveMode === "sin" || waveMode === "both") {
        ctx.shape(waveLayer, "path", { d: lab.pathFromPoints(sinFull), fill: "none", stroke: "var(--hsm-svg-green)", "stroke-width": 1.6, opacity: 0.25 });
        ctx.shape(waveLayer, "path", { d: lab.pathFromPoints(sinActive), fill: "none", stroke: "var(--hsm-svg-green)", "stroke-width": 3.8 });
      }
      if (waveMode === "cos" || waveMode === "both") {
        ctx.shape(waveLayer, "path", { d: lab.pathFromPoints(cosFull), fill: "none", stroke: "var(--hsm-svg-sky)", "stroke-width": 1.6, opacity: 0.25 });
        ctx.shape(waveLayer, "path", { d: lab.pathFromPoints(cosActive), fill: "none", stroke: "var(--hsm-svg-sky)", "stroke-width": 3.5, "stroke-dasharray": waveMode === "both" ? "7 4" : "" });
      }
      if (waveMode === "tan") {
        let seg = [];
        for (let i = 0; i <= 120; i++) {
          const t = (i / 120) * Math.PI * 2;
          const tv = Math.tan(t);
          if (Math.abs(tv) > 2.2) {
            if (seg.length > 1) ctx.shape(waveLayer, "path", { d: lab.pathFromPoints(seg), fill: "none", stroke: "var(--hsm-svg-violet)", "stroke-width": 3 });
            seg = [];
          } else {
            seg.push([waveX0 + (t / (Math.PI * 2)) * waveW, cy - (tv / 2.2) * r]);
          }
        }
        if (seg.length > 1) ctx.shape(waveLayer, "path", { d: lab.pathFromPoints(seg), fill: "none", stroke: "var(--hsm-svg-violet)", "stroke-width": 3 });
      }

      const wx = waveX0 + (theta / (Math.PI * 2)) * waveW;
      const wySin = cy - r * Math.sin(theta);
      if (waveMode === "sin" || waveMode === "both") {
        ctx.shape(waveLayer, "line", { x1: px, y1: py, x2: wx, y2: wySin, stroke: "var(--hsm-svg-green)", "stroke-dasharray": "4 4", opacity: 0.65 });
        ctx.shape(waveLayer, "circle", { cx: wx, cy: wySin, r: 6, fill: "var(--hsm-svg-green)", stroke: "#fff", "stroke-width": 2 });
      }
      if (waveMode === "cos" || waveMode === "both") {
        ctx.shape(waveLayer, "circle", { cx: wx, cy: cy - r * Math.cos(theta), r: 5.5, fill: "var(--hsm-svg-sky)", stroke: "#fff", "stroke-width": 2 });
      }

      lab.moveHandle(angleHandle, px, py);

      const deg = Math.round((theta * 180) / Math.PI);
      const sVal = Math.sin(theta);
      const cVal = Math.cos(theta);
      const tanStr = Math.abs(cVal) < 0.03 ? "undefined (∞)" : fmt(sVal / cVal, 2);

      ctx.status(`θ = ${deg}°  |  sin θ = ${fmt(sVal, 2)}  |  cos θ = ${fmt(cVal, 2)}`);
      lab.addReadout(ctx, [
        ["Angle (θ)", `${deg}° (${fmt(theta / Math.PI, 2)}π rad)`],
        ["sin(θ) [height]", fmt(sVal, 3), "var(--hsm-svg-green)"],
        ["cos(θ) [width]", fmt(cVal, 3), "var(--hsm-svg-sky)"],
        ["tan(θ) [slope]", tanStr, "var(--hsm-svg-violet)"],
        ["sin²θ + cos²θ", fmt(sVal * sVal + cVal * cVal, 2)],
      ]);
    }

    lab.ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "both", label: "sin + cos" },
          { value: "sin", label: "sin θ" },
          { value: "cos", label: "cos θ" },
          { value: "tan", label: "tan θ" },
        ],
        waveMode,
        (v) => { waveMode = v; render(); },
      ),
    ]);
    lab.ctrlRow(ctx, [
      ctx.btn("30°", () => { theta = Math.PI / 6; ctx.sfx.pop(); render(); }),
      ctx.btn("45°", () => { theta = Math.PI / 4; ctx.sfx.pop(); render(); }),
      ctx.btn("90°", () => { theta = Math.PI / 2; ctx.sfx.pop(); render(); }),
      ctx.btn("180°", () => { theta = Math.PI; ctx.sfx.pop(); render(); }),
    ]);

    render();
  }

  // 2. HS: Double-Cone Conic Slicer (existing)
  function mountConicSlicer(ctx) {
    const lab = H();
    const svg = ctx.svg("Double-cone slicer morphing Circle Ellipse Parabola Hyperbola", "0 0 640 400");
    ctx.stage.append(svg);

    const apexX = 166;
    const apexY = 200;
    const coneHalfDeg = 30;
    let sliceDeg = 18;

    const coneLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const curveLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    function handleCoords(deg) {
      const rad = (deg * Math.PI) / 180;
      return [apexX + 94 * Math.cos(rad), apexY + 62 - 94 * Math.sin(rad)];
    }

    const tiltHandle = ctx.handle(handleLayer, ...handleCoords(sliceDeg), {
      color: "var(--hsm-svg-amber)",
      r: 14,
      hitR: 24,
      label: "∠",
      pulse: true,
      attrs: { "aria-label": "Tilt conic cutting plane angle" },
      onDrag: {
        onMove: (px, py) => {
          const dx = Math.max(20, px - apexX);
          const dy = apexY + 62 - py;
          const deg = clamp(Math.round((Math.atan2(dy, dx) * 180) / Math.PI), 0, 72);
          if (deg !== sliceDeg) { sliceDeg = deg; ctx.sfx.tone(240 + sliceDeg * 5, 0.05); render(); }
        },
      },
    });

    function conicKind(deg) {
      if (deg <= 2) return { name: "Circle", color: "var(--hsm-svg-green)", e: 0 };
      if (deg < coneHalfDeg - 2) {
        return { name: "Ellipse", color: "var(--hsm-svg-sky)", e: Math.sin((deg * Math.PI) / 180) / Math.sin((coneHalfDeg * Math.PI) / 180) };
      }
      if (deg <= coneHalfDeg + 2) return { name: "Parabola", color: "var(--hsm-svg-amber)", e: 1 };
      return { name: "Hyperbola", color: "var(--hsm-svg-violet)", e: Math.sin((deg * Math.PI) / 180) / Math.sin((coneHalfDeg * Math.PI) / 180) };
    }

    function render() {
      coneLayer.replaceChildren();
      curveLayer.replaceChildren();

      const h = 132;
      const w = h * Math.tan((coneHalfDeg * Math.PI) / 180);
      ctx.shape(coneLayer, "polygon", { points: `${apexX},${apexY} ${apexX - w},${apexY - h} ${apexX + w},${apexY - h}`, fill: "var(--hsm-sky)", "fill-opacity": 0.45, stroke: "var(--line-strong)", "stroke-width": 2 });
      ctx.shape(coneLayer, "polygon", { points: `${apexX},${apexY} ${apexX - w},${apexY + h} ${apexX + w},${apexY + h}`, fill: "var(--hsm-mint)", "fill-opacity": 0.45, stroke: "var(--line-strong)", "stroke-width": 2 });
      ctx.shape(coneLayer, "ellipse", { cx: apexX, cy: apexY - h, rx: w, ry: 12, fill: "none", stroke: "var(--line-strong)", "stroke-width": 1.6 });
      ctx.shape(coneLayer, "ellipse", { cx: apexX, cy: apexY + h, rx: w, ry: 12, fill: "none", stroke: "var(--line-strong)", "stroke-width": 1.6 });

      const info = conicKind(sliceDeg);
      const rad = (sliceDeg * Math.PI) / 180;
      const pCx = apexX;
      const pCy = apexY + 62;
      const dx = 112 * Math.cos(rad);
      const dy = 112 * Math.sin(rad);
      ctx.shape(coneLayer, "line", { x1: pCx - dx, y1: pCy + dy, x2: pCx + dx, y2: pCy - dy, stroke: info.color, "stroke-width": 4.5, "stroke-linecap": "round" });

      const cx2 = 462;
      const cy2 = 200;
      ctx.shape(curveLayer, "rect", { x: 318, y: 52, width: 284, height: 296, rx: 20, fill: "var(--surface-lowest)", stroke: "var(--line)", "stroke-width": 1.8 });
      ctx.shape(curveLayer, "line", { x1: 334, y1: cy2, x2: 586, y2: cy2, stroke: "var(--line)" });
      ctx.shape(curveLayer, "line", { x1: cx2, y1: 68, x2: cx2, y2: 332, stroke: "var(--line)" });

      if (info.name === "Circle") {
        ctx.shape(curveLayer, "circle", { cx: cx2, cy: cy2, r: 78, fill: "none", stroke: info.color, "stroke-width": 4 });
        ctx.shape(curveLayer, "circle", { cx: cx2, cy: cy2, r: 5.5, fill: "var(--hsm-svg-coral)" });
      } else if (info.name === "Ellipse") {
        const aLen = 104;
        const bLen = aLen * Math.sqrt(Math.max(0.18, 1 - info.e * info.e));
        const fDist = aLen * info.e;
        ctx.shape(curveLayer, "ellipse", { cx: cx2, cy: cy2, rx: aLen, ry: bLen, fill: "none", stroke: info.color, "stroke-width": 4 });
        ctx.shape(curveLayer, "circle", { cx: cx2 - fDist, cy: cy2, r: 5, fill: "var(--hsm-svg-coral)" });
        ctx.shape(curveLayer, "circle", { cx: cx2 + fDist, cy: cy2, r: 5, fill: "var(--hsm-svg-coral)" });
      } else if (info.name === "Parabola") {
        const pts = [];
        for (let u = -94; u <= 94; u += 4) pts.push([cx2 + u, cy2 + 72 - (u * u) / 52]);
        ctx.shape(curveLayer, "path", { d: lab.pathFromPoints(pts), fill: "none", stroke: info.color, "stroke-width": 4 });
        ctx.shape(curveLayer, "circle", { cx: cx2, cy: cy2 + 59, r: 5.5, fill: "var(--hsm-svg-coral)" });
      } else {
        const topBranch = [];
        const botBranch = [];
        const aHyp = 34;
        const bHyp = aHyp * Math.sqrt(Math.max(0.25, info.e * info.e - 1));
        for (let xOff = -88; xOff <= 88; xOff += 4) {
          const yOff = aHyp * Math.sqrt(1 + (xOff * xOff) / (bHyp * bHyp));
          if (cy2 - yOff >= 68) topBranch.push([cx2 + xOff, cy2 - yOff]);
          if (cy2 + yOff <= 332) botBranch.push([cx2 + xOff, cy2 + yOff]);
        }
        ctx.shape(curveLayer, "path", { d: lab.pathFromPoints(topBranch), fill: "none", stroke: info.color, "stroke-width": 4 });
        ctx.shape(curveLayer, "path", { d: lab.pathFromPoints(botBranch), fill: "none", stroke: info.color, "stroke-width": 4 });
        const fDist = clamp(aHyp * info.e, 38, 118);
        ctx.shape(curveLayer, "circle", { cx: cx2, cy: cy2 - fDist, r: 5, fill: "var(--hsm-svg-coral)" });
        ctx.shape(curveLayer, "circle", { cx: cx2, cy: cy2 + fDist, r: 5, fill: "var(--hsm-svg-coral)" });
      }

      ctx.shape(curveLayer, "text", { x: cx2, y: 82, "text-anchor": "middle", "font-size": 15, "font-weight": 800, fill: info.color }, `${info.name} Cross-Section`);
      lab.moveHandle(tiltHandle, ...handleCoords(sliceDeg));

      ctx.status(`Slice angle β = ${sliceDeg}° (cone α = ${coneHalfDeg}°) → ${info.name}`);
      lab.addReadout(ctx, [
        ["Conic Shape", info.name, info.color],
        ["Plane Tilt (β)", `${sliceDeg}° (vs α = ${coneHalfDeg}°)`],
        ["Eccentricity (e)", fmt(info.e, 2)],
        ["Red Dots", info.name === "Circle" ? "Center (F₁=F₂)" : "Foci (F)"],
      ]);
    }

    lab.ctrlRow(ctx, [
      ctx.btn("⭕ Circle", () => { sliceDeg = 0; ctx.sfx.pop(); render(); }, { className: "hsm-btn-mint" }),
      ctx.btn("🥚 Ellipse", () => { sliceDeg = 18; ctx.sfx.pop(); render(); }, { className: "hsm-btn-sky" }),
      ctx.btn("🏹 Parabola", () => { sliceDeg = 30; ctx.sfx.pop(); render(); }, { className: "hsm-btn-amber" }),
      ctx.btn("⏳ Hyperbola", () => { sliceDeg = 54; ctx.sfx.pop(); render(); }, { className: "hsm-btn-violet" }),
    ]);

    render();
  }

  // 3. HS: Parabola Focus, Directrix & Dish (existing)
  function mountParabolaFocusDish(ctx) {
    const lab = H();
    const svg = ctx.svg("Parabola focus, directrix equality, and reflective dish rays", "0 0 640 400");
    ctx.stage.append(svg);

    const defs = ctx.shape(svg, "defs", {});
    const clip = ctx.shape(defs, "clipPath", { id: "hsm-parabola-clip" });
    ctx.shape(clip, "rect", { x: 34, y: 22, width: 572, height: 356, rx: 14 });

    const ox = 320;
    const oy = 212;
    const sc = 32;
    const toPx = (x, y) => [ox + x * sc, oy - y * sc];

    let yF = 1.5;
    let yD = -1.5;
    let xP = 2.4;
    let showRays = true;
    let rayT = 0;
    let rafId = 0;
    let lastTs = 0;

    const bgLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const curveLayer = ctx.shape(svg, "g", { "clip-path": "url(#hsm-parabola-clip)", "pointer-events": "none" });
    const rayAnimLayer = ctx.shape(svg, "g", { "clip-path": "url(#hsm-parabola-clip)", "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    function params() {
      return { yV: (yF + yD) / 2, p: (yF - yD) / 2 };
    }

    function evalY(x) {
      const { yV, p } = params();
      return yV + (x * x) / (4 * p);
    }

    function clampXP(candX) {
      const { yV, p } = params();
      const maxSq = 4 * Math.abs(p) * (p > 0 ? Math.max(0.2, 5.2 - yV) : Math.max(0.2, yV + 4.8));
      return clamp(candX, -Math.min(7.5, Math.sqrt(maxSq)), Math.min(7.5, Math.sqrt(maxSq)));
    }

    const fHandle = ctx.handle(handleLayer, ...toPx(0, yF), {
      color: "var(--hsm-svg-coral)",
      r: 13,
      hitR: 24,
      label: "F",
      pulse: true,
      attrs: { "aria-label": "Drag parabola focus F" },
      onDrag: {
        onMove: (_px, py) => {
          let nextF = clamp(Math.round(((oy - py) / sc) * 10) / 10, -4.2, 5.0);
          if (Math.abs(nextF - yD) < 0.7) {
            nextF = nextF >= yD ? yD + 0.7 : yD - 0.7;
            if (nextF > 5.0) nextF = yD - 0.7;
            if (nextF < -4.2) nextF = yD + 0.7;
          }
          if (nextF !== yF) { yF = Number(nextF.toFixed(2)); xP = clampXP(xP); ctx.sfx.tone(240 + Math.abs(yF - yD) * 55, 0.05); render(); }
        },
      },
    });

    const dHandle = ctx.handle(handleLayer, ox - 205, toPx(0, yD)[1], {
      color: "var(--hsm-svg-amber)",
      r: 12,
      hitR: 24,
      label: "d",
      attrs: { "aria-label": "Drag directrix height" },
      onDrag: {
        onMove: (_px, py) => {
          let nextD = clamp(Math.round(((oy - py) / sc) * 10) / 10, -4.6, 4.2);
          if (Math.abs(yF - nextD) < 0.7) {
            nextD = nextD <= yF ? yF - 0.7 : yF + 0.7;
            if (nextD < -4.6) nextD = yF + 0.7;
            if (nextD > 4.2) nextD = yF - 0.7;
          }
          if (nextD !== yD) { yD = Number(nextD.toFixed(2)); xP = clampXP(xP); ctx.sfx.tone(220 + Math.abs(yF - yD) * 55, 0.05); render(); }
        },
      },
    });

    const pHandle = ctx.handle(handleLayer, ...toPx(xP, evalY(xP)), {
      color: "var(--hsm-svg-green)",
      r: 13,
      hitR: 24,
      label: "P",
      attrs: { "aria-label": "Drag point P along the parabola" },
      onDrag: {
        onMove: (px) => {
          const nextX = clampXP(Math.round(((px - ox) / sc) * 10) / 10);
          if (nextX !== xP) { xP = nextX; ctx.sfx.tone(280 + Math.abs(xP) * 45, 0.04); render(); }
        },
      },
    });

    function renderRayAnim() {
      rayAnimLayer.replaceChildren();
      if (!showRays) return;
      const { p } = params();
      const [fx, fy] = toPx(0, yF);
      const skyY = p > 0 ? 28 : 372;
      for (const rx of [-4.2, -2.1, 0, 2.1, 4.2]) {
        const ry = evalY(rx);
        if (ry < -5.2 || ry > 5.8) continue;
        const [hx, hy] = toPx(rx, ry);
        const seg1 = Math.abs(hy - skyY);
        const seg2 = Math.hypot(fx - hx, fy - hy);
        const split = seg1 / (seg1 + seg2 || 1);
        let dotX, dotY;
        if (rayT <= split) {
          const u = rayT / Math.max(0.01, split);
          dotX = hx;
          dotY = skyY + (hy - skyY) * u;
        } else {
          const u = (rayT - split) / Math.max(0.01, 1 - split);
          dotX = hx + (fx - hx) * u;
          dotY = hy + (fy - hy) * u;
        }
        ctx.shape(rayAnimLayer, "circle", { cx: dotX, cy: dotY, r: 4.5, fill: "#f59e0b", stroke: "#ffffff", "stroke-width": 1.2 });
      }
    }

    function render() {
      bgLayer.replaceChildren();
      curveLayer.replaceChildren();

      const { yV, p } = params();
      xP = clampXP(xP);
      const yP = evalY(xP);

      ctx.shape(bgLayer, "rect", { x: 34, y: 22, width: 572, height: 356, rx: 14, fill: "var(--surface-lowest)", stroke: "var(--line)" });
      for (let gx = -8; gx <= 8; gx += 2) ctx.shape(bgLayer, "line", { x1: toPx(gx, 0)[0], y1: 24, x2: toPx(gx, 0)[0], y2: 376, stroke: gx === 0 ? "var(--line-strong)" : "var(--line)", opacity: gx === 0 ? 0.8 : 0.5 });
      for (let gy = -4; gy <= 5; gy += 2) ctx.shape(bgLayer, "line", { x1: 36, y1: toPx(0, gy)[1], x2: 604, y2: toPx(0, gy)[1], stroke: gy === 0 ? "var(--line-strong)" : "var(--line)", opacity: gy === 0 ? 0.8 : 0.5 });

      const [, dirPy] = toPx(0, yD);
      ctx.shape(curveLayer, "line", { x1: 36, y1: dirPy, x2: 604, y2: dirPy, stroke: "var(--hsm-svg-amber)", "stroke-width": 2.8, "stroke-dasharray": "7 5" });
      ctx.shape(curveLayer, "text", { x: 590, y: clamp(dirPy - 8, 38, 368), "text-anchor": "end", "font-size": 12, "font-weight": 800, fill: "var(--hsm-svg-amber)" }, `Directrix y = ${fmt(yD, 2)}`);

      const pts = [];
      for (let xx = -8.5; xx <= 8.5; xx += 0.14) {
        const yy = evalY(xx);
        if (yy >= -6 && yy <= 6.5) pts.push(toPx(xx, yy));
      }
      if (pts.length >= 2) ctx.shape(curveLayer, "path", { d: lab.pathFromPoints(pts), fill: "none", stroke: "var(--hsm-svg-green)", "stroke-width": 4.2, "stroke-linecap": "round" });

      const [fx, fy] = toPx(0, yF);
      if (showRays) {
        const skyY = p > 0 ? 28 : 372;
        for (const rx of [-4.2, -2.1, 0, 2.1, 4.2]) {
          const ry = evalY(rx);
          if (ry < -5.2 || ry > 5.8) continue;
          const [hx, hy] = toPx(rx, ry);
          ctx.shape(curveLayer, "line", { x1: hx, y1: skyY, x2: hx, y2: hy, stroke: "var(--hsm-svg-sky)", "stroke-width": 2, opacity: 0.7 });
          ctx.shape(curveLayer, "line", { x1: hx, y1: hy, x2: fx, y2: fy, stroke: "var(--hsm-svg-coral)", "stroke-width": 2.2, opacity: 0.8 });
        }
      }
      renderRayAnim();

      const [px, py] = toPx(xP, yP);
      const slope = xP / (2 * p);
      const [tx1, ty1] = toPx(xP - 1.6, yP - slope * 1.6);
      const [tx2, ty2] = toPx(xP + 1.6, yP + slope * 1.6);
      ctx.shape(curveLayer, "line", { x1: tx1, y1: ty1, x2: tx2, y2: ty2, stroke: "var(--hsm-svg-violet)", "stroke-width": 2.4, "stroke-dasharray": "5 4" });
      ctx.shape(curveLayer, "line", { x1: px, y1: py, x2: fx, y2: fy, stroke: "var(--hsm-svg-green)", "stroke-width": 3 });
      ctx.shape(curveLayer, "line", { x1: px, y1: py, x2: px, y2: dirPy, stroke: "var(--hsm-svg-amber)", "stroke-width": 3 });
      ctx.shape(curveLayer, "rect", { x: px - 8, y: p > 0 ? dirPy - 8 : dirPy, width: 8, height: 8, fill: "none", stroke: "var(--hsm-svg-amber)", "stroke-width": 1.8 });

      const dPF = Math.hypot(xP, yP - yF);
      const dPD = Math.abs(yP - yD);
      const [vx, vy] = toPx(0, yV);
      ctx.shape(curveLayer, "circle", { cx: vx, cy: vy, r: 5, fill: "var(--hsm-svg-green)" });

      lab.moveHandle(fHandle, fx, fy);
      lab.moveHandle(dHandle, ox - 205, dirPy);
      lab.moveHandle(pHandle, px, py);

      ctx.status(`|PF| = ${fmt(dPF, 2)} = d(P, directrix) = ${fmt(dPD, 2)}  (p = ${fmt(p, 2)})`);
      lab.addReadout(ctx, [
        ["|PF| vs d(P, dir)", `${fmt(dPF, 2)} = ${fmt(dPD, 2)} ✓`, "var(--hsm-svg-green)"],
        ["Focal Length p", fmt(p, 2), "var(--hsm-svg-coral)"],
        ["Focus F", `(0, ${fmt(yF, 2)})`],
        ["Vertex V", `(0, ${fmt(yV, 2)})`],
      ]);
    }

    function tick(ts) {
      if (!lastTs) lastTs = ts;
      const dt = Math.min(0.05, (ts - lastTs) / 1000);
      lastTs = ts;
      if (showRays) { rayT = (rayT + dt * 0.55) % 1; renderRayAnim(); rafId = requestAnimationFrame(tick); }
      else { rafId = 0; lastTs = 0; }
    }
    rafId = requestAnimationFrame(tick);
    ctx.onCleanup(() => { if (rafId) cancelAnimationFrame(rafId); rafId = 0; });

    const raysBtn = ctx.btn("📡 Rays: ON", () => {
      showRays = !showRays;
      raysBtn.textContent = showRays ? "📡 Rays: ON" : "📡 Rays: OFF";
      raysBtn.classList.toggle("is-active", showRays);
      ctx.sfx.pop();
      if (showRays && !rafId) { lastTs = 0; rafId = requestAnimationFrame(tick); }
      render();
    }, { className: "hsm-btn-sky", active: true });

    lab.ctrlRow(ctx, [
      raysBtn,
      ctx.btn("🎯 Center V(0,0)", () => { yF = 1.5; yD = -1.5; xP = 2.4; ctx.sfx.pop(); render(); }, { className: "hsm-btn-mint" }),
      ctx.btn("↕ Flip Dish", () => {
        const { yV, p } = params();
        let nextF = Number((yV - p).toFixed(2));
        let nextD = Number((yV + p).toFixed(2));
        if (nextD > 4.2) { const s = nextD - 4.2; nextD = 4.2; nextF = clamp(Number((nextF - s).toFixed(2)), -4.2, 5.0); }
        else if (nextD < -4.6) { const s = -4.6 - nextD; nextD = -4.6; nextF = clamp(Number((nextF + s).toFixed(2)), -4.2, 5.0); }
        nextF = clamp(nextF, -4.2, 5.0);
        if (Math.abs(nextF - nextD) < 0.7) nextD = clamp(nextF >= 0 ? nextF - 0.7 : nextF + 0.7, -4.6, 4.2);
        yF = nextF; yD = nextD; xP = clampXP(xP);
        ctx.sfx.whoosh();
        render();
      }, { className: "hsm-btn-amber" }),
    ]);

    render();
  }

  // 4. HS: Law of Sines & Law of Cosines (existing)
  function mountLawOfSinesCosines(ctx) {
    const lab = H();
    const svg = ctx.svg("Law of Sines circumcircle and Law of Cosines area balance", "0 0 640 400");
    ctx.stage.append(svg);

    const defs = ctx.shape(svg, "defs", {});
    const clip = ctx.shape(defs, "clipPath", { id: "hsm-tri-clip" });
    ctx.shape(clip, "rect", { x: 18, y: 18, width: 392, height: 364, rx: 16 });

    const ox = 214;
    const oy = 200;
    const sc = 32;
    const toPx = (x, y) => [ox + x * sc, oy - y * sc];
    const toMath = (px, py) => ({
      x: clamp(Math.round(((px - ox) / sc) * 10) / 10, -5.2, 5.2),
      y: clamp(Math.round(((oy - py) / sc) * 10) / 10, -4.6, 4.6),
    });

    let A = { x: -2.4, y: -1.8 };
    let B = { x: 2.6, y: -1.8 };
    let Cpt = { x: 0.6, y: 2.1 };

    const bgLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const geoLayer = ctx.shape(svg, "g", { "clip-path": "url(#hsm-tri-clip)", "pointer-events": "none" });
    const panelLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    function analyze(pA, pB, pC) {
      const a = Math.hypot(pB.x - pC.x, pB.y - pC.y);
      const b = Math.hypot(pA.x - pC.x, pA.y - pC.y);
      const c = Math.hypot(pA.x - pB.x, pA.y - pB.y);
      const area2 = Math.abs((pB.x - pA.x) * (pC.y - pA.y) - (pB.y - pA.y) * (pC.x - pA.x));
      if (a < 1.2 || b < 1.2 || c < 1.2 || area2 < 1.2) return null;
      const sinA = area2 / (b * c);
      const sinB = area2 / (a * c);
      const sinC = area2 / (a * b);
      if (sinA < 0.12 || sinB < 0.12 || sinC < 0.12) return null;
      const det = 2 * (pA.x * (pB.y - pC.y) + pB.x * (pC.y - pA.y) + pC.x * (pA.y - pB.y));
      if (Math.abs(det) < 0.5) return null;
      const a2 = pA.x * pA.x + pA.y * pA.y;
      const b2 = pB.x * pB.x + pB.y * pB.y;
      const c2 = pC.x * pC.x + pC.y * pC.y;
      const Ox = (a2 * (pB.y - pC.y) + b2 * (pC.y - pA.y) + c2 * (pA.y - pB.y)) / det;
      const Oy = (a2 * (pC.x - pB.x) + b2 * (pA.x - pC.x) + c2 * (pB.x - pA.x)) / det;
      const R = (a * b * c) / (2 * area2);
      if (!Number.isFinite(R) || R > 16) return null;
      const cosC = clamp((a * a + b * b - c * c) / (2 * a * b), -1, 1);
      const angA = (Math.acos(clamp((b * b + c * c - a * a) / (2 * b * c), -1, 1)) * 180) / Math.PI;
      const angB = (Math.acos(clamp((a * a + c * c - b * b) / (2 * a * c), -1, 1)) * 180) / Math.PI;
      const angC = (Math.acos(cosC) * 180) / Math.PI;
      return { a, b, c, sinA, sinB, sinC, cosC, angA, angB, angC, Ox, Oy, R };
    }

    function tryMove(which, px, py) {
      const cand = toMath(px, py);
      const nA = which === "A" ? cand : A;
      const nB = which === "B" ? cand : B;
      const nC = which === "C" ? cand : Cpt;
      const res = analyze(nA, nB, nC);
      if (!res) { ctx.status("Keep A, B, C spread apart (non-collinear) so 2R stays finite!", "warn"); return; }
      A = nA; B = nB; Cpt = nC;
      ctx.sfx.tone(240 + res.angC * 2.2, 0.04);
      render();
    }

    const hA = ctx.handle(handleLayer, ...toPx(A.x, A.y), { color: "var(--hsm-svg-green)", r: 13, hitR: 24, label: "A", attrs: { "aria-label": "Drag triangle vertex A" }, onDrag: { onMove: (px, py) => tryMove("A", px, py) } });
    const hB = ctx.handle(handleLayer, ...toPx(B.x, B.y), { color: "var(--hsm-svg-violet)", r: 13, hitR: 24, label: "B", attrs: { "aria-label": "Drag triangle vertex B" }, onDrag: { onMove: (px, py) => tryMove("B", px, py) } });
    const hC = ctx.handle(handleLayer, ...toPx(Cpt.x, Cpt.y), { color: "var(--hsm-svg-coral)", r: 13, hitR: 24, label: "C", pulse: true, attrs: { "aria-label": "Drag triangle vertex C" }, onDrag: { onMove: (px, py) => tryMove("C", px, py) } });

    function render() {
      bgLayer.replaceChildren();
      geoLayer.replaceChildren();
      panelLayer.replaceChildren();

      const t = analyze(A, B, Cpt);
      if (!t) return;

      ctx.shape(bgLayer, "rect", { x: 18, y: 18, width: 392, height: 364, rx: 16, fill: "var(--surface-lowest)", stroke: "var(--line)" });
      const [pxA, pyA] = toPx(A.x, A.y);
      const [pxB, pyB] = toPx(B.x, B.y);
      const [pxC, pyC] = toPx(Cpt.x, Cpt.y);
      const [pxO, pyO] = toPx(t.Ox, t.Oy);

      ctx.shape(geoLayer, "circle", { cx: pxO, cy: pyO, r: t.R * sc, fill: "var(--hsm-svg-orbit-fill)", "fill-opacity": 0.06, stroke: "var(--hsm-svg-sky)", "stroke-width": 2.4, "stroke-dasharray": "6 4" });
      ctx.shape(geoLayer, "circle", { cx: pxO, cy: pyO, r: 4, fill: "var(--hsm-svg-sky)" });

      const isObtuse = t.angC > 90.8;
      const isRight = Math.abs(t.angC - 90) <= 0.8;
      const cColor = isObtuse ? "var(--hsm-svg-crimson)" : isRight ? "var(--hsm-svg-sky)" : "var(--hsm-svg-green-strong)";

      const angCA = Math.atan2(pyA - pyC, pxA - pxC);
      const angCB = Math.atan2(pyB - pyC, pxB - pxC);
      const rArc = 26;
      let diff = angCB - angCA;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      ctx.shape(geoLayer, "path", {
        d: `M ${pxC} ${pyC} L ${pxC + rArc * Math.cos(angCA)} ${pyC + rArc * Math.sin(angCA)} A ${rArc} ${rArc} 0 ${Math.abs(diff) > Math.PI ? 1 : 0} ${diff > 0 ? 1 : 0} ${pxC + rArc * Math.cos(angCA + diff)} ${pyC + rArc * Math.sin(angCA + diff)} Z`,
        fill: cColor,
        "fill-opacity": 0.25,
      });

      ctx.shape(geoLayer, "polygon", { points: `${pxA},${pyA} ${pxB},${pyB} ${pxC},${pyC}`, fill: cColor, "fill-opacity": 0.08 });
      ctx.shape(geoLayer, "line", { x1: pxB, y1: pyB, x2: pxC, y2: pyC, stroke: "var(--hsm-svg-green)", "stroke-width": 4 });
      ctx.shape(geoLayer, "line", { x1: pxA, y1: pyA, x2: pxC, y2: pyC, stroke: "var(--hsm-svg-violet)", "stroke-width": 4 });
      ctx.shape(geoLayer, "line", { x1: pxA, y1: pyA, x2: pxB, y2: pyB, stroke: "var(--hsm-svg-coral)", "stroke-width": 4.5 });

      const triBounds = { minX: 22, maxX: 406, minY: 22, maxY: 378 };
      C.callout(ctx, geoLayer, (pxB + pxC) / 2 + 18, (pyB + pyC) / 2, `a=${fmt(t.a, 1)}`, { fontSize: 11.5, padX: 6, padY: 3, stroke: "var(--hsm-svg-green)", color: "var(--hsm-svg-green)", bounds: triBounds });
      C.callout(ctx, geoLayer, (pxA + pxC) / 2 - 18, (pyA + pyC) / 2, `b=${fmt(t.b, 1)}`, { fontSize: 11.5, padX: 6, padY: 3, stroke: "var(--hsm-svg-violet)", color: "var(--hsm-svg-violet)", bounds: triBounds });
      C.callout(ctx, geoLayer, (pxA + pxB) / 2, (pyA + pyB) / 2 + 20, `c=${fmt(t.c, 1)}`, { fontSize: 11.5, padX: 6, padY: 3, stroke: "var(--hsm-svg-coral)", color: "var(--hsm-svg-coral)", bounds: triBounds });
      C.callout(ctx, geoLayer, pxC, pyC - 22, `∠C=${Math.round(t.angC)}°`, { fontSize: 11.5, padX: 6, padY: 3, stroke: cColor, color: cColor, bounds: triBounds });

      ctx.shape(panelLayer, "rect", { x: 420, y: 18, width: 202, height: 364, rx: 16, fill: "var(--surface-lowest)", stroke: "var(--line)" });
      ctx.shape(panelLayer, "text", { x: 521, y: 44, "text-anchor": "middle", "font-size": 13.5, "font-weight": 900, fill: "var(--ink)" }, "Law of Cosines Area");
      ctx.shape(panelLayer, "text", { x: 521, y: 64, "text-anchor": "middle", "font-size": 11.5, "font-weight": 700, fill: cColor }, isObtuse ? "Obtuse ∠C (>90°): +Extra" : isRight ? "Right ∠C (90°): Zero!" : "Acute ∠C (<90°): −Trim");

      const abSq = t.a * t.a + t.b * t.b;
      const corr = -2 * t.a * t.b * t.cosC;
      const cSq = t.c * t.c;
      const maxSq = Math.max(abSq, cSq, 25) * 1.1;
      const barMaxW = 166;

      ctx.shape(panelLayer, "text", { x: 436, y: 94, "font-size": 12, "font-weight": 800, fill: "var(--ink)" }, `a² + b² = ${fmt(abSq, 1)}`);
      ctx.shape(panelLayer, "rect", { x: 436, y: 102, width: clamp((abSq / maxSq) * barMaxW, 8, barMaxW), height: 22, rx: 7, fill: "var(--hsm-svg-sky)" });

      const corrSign = corr >= 0 ? "+" : "−";
      ctx.shape(panelLayer, "text", { x: 436, y: 152, "font-size": 12, "font-weight": 800, fill: cColor }, `−2ab cos C = ${corrSign}${fmt(Math.abs(corr), 1)}`);
      ctx.shape(panelLayer, "rect", { x: 436, y: 160, width: clamp((Math.abs(corr) / maxSq) * barMaxW, 6, barMaxW), height: 22, rx: 7, fill: isObtuse ? "var(--hsm-svg-crimson)" : isRight ? "var(--hsm-svg-slate)" : "var(--hsm-svg-green-strong)" });

      ctx.shape(panelLayer, "text", { x: 436, y: 210, "font-size": 12.5, "font-weight": 900, fill: "var(--hsm-svg-coral)" }, `c² = ${fmt(cSq, 1)}`);
      ctx.shape(panelLayer, "rect", { x: 436, y: 218, width: clamp((cSq / maxSq) * barMaxW, 8, barMaxW), height: 24, rx: 7, fill: "var(--hsm-svg-coral)" });

      ctx.shape(panelLayer, "rect", { x: 432, y: 264, width: 178, height: 102, rx: 12, fill: "var(--surface-low)", stroke: "var(--line)" });
      ctx.shape(panelLayer, "text", { x: 521, y: 286, "text-anchor": "middle", "font-size": 12.5, "font-weight": 900, fill: "var(--hsm-svg-sky)" }, "Law of Sines = 2R");
      ctx.shape(panelLayer, "text", { x: 521, y: 309, "text-anchor": "middle", "font-size": 12, "font-weight": 700, fill: "var(--ink)" }, `a/sin A = ${fmt(t.a / t.sinA, 2)}`);
      ctx.shape(panelLayer, "text", { x: 521, y: 329, "text-anchor": "middle", "font-size": 12, "font-weight": 700, fill: "var(--ink)" }, `b/sin B = ${fmt(t.b / t.sinB, 2)}`);
      ctx.shape(panelLayer, "text", { x: 521, y: 349, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--hsm-svg-green)" }, `c/sin C = 2R = ${fmt(2 * t.R, 2)}`);

      lab.moveHandle(hA, pxA, pyA);
      lab.moveHandle(hB, pxB, pyB);
      lab.moveHandle(hC, pxC, pyC);

      ctx.status(`a/sin A = b/sin B = c/sin C = 2R = ${fmt(2 * t.R, 2)}  |  ∠C = ${Math.round(t.angC)}°`);
      lab.addReadout(ctx, [
        ["Law of Sines (2R)", fmt(2 * t.R, 2), "var(--hsm-svg-sky)"],
        ["Angle C", `${fmt(t.angC, 1)}° (${isObtuse ? "Obtuse" : isRight ? "Right" : "Acute"})`, cColor],
        ["a² + b²", fmt(abSq, 2)],
        ["−2ab cos C", `${corr >= 0 ? "+" : "−"}${fmt(Math.abs(corr), 2)}`, cColor],
        ["c² = a²+b²−2ab cosC", fmt(cSq, 2), "var(--hsm-svg-coral)"],
      ]);
    }

    lab.ctrlRow(ctx, [
      ctx.btn("🟢 Acute ∠C", () => { A = { x: -2.8, y: -2.1 }; B = { x: 3.1, y: -2.1 }; Cpt = { x: 0.7, y: 2.5 }; ctx.sfx.pop(); render(); }, { className: "hsm-btn-mint" }),
      ctx.btn("📐 Right 90°", () => { A = { x: -2.5, y: -2.0 }; B = { x: 2.5, y: -2.0 }; Cpt = { x: 0.0, y: 0.5 }; ctx.sfx.pop(); render(); }, { className: "hsm-btn-sky" }),
      ctx.btn("🔴 Obtuse ∠C", () => { A = { x: -3.2, y: -2.1 }; B = { x: 3.2, y: -2.1 }; Cpt = { x: 0.1, y: -0.6 }; ctx.sfx.pop(); render(); }, { className: "hsm-btn-amber" }),
    ]);

    render();
  }

  // 5. HS: Trig Identities & Equations (StemEngines.graph)
  function mountTrigIdentitiesEquations(ctx) {
    G.create(ctx, {
      ariaLabel: "Trigonometric identities and equation solver",
      domain: [0, 6.283],
      range: [-1.4, 1.4],
      axesOpts: { xLabel: "θ (rad)", yLabel: "y", xStep: 1.5708, xTickFmt: (v) => (Math.abs(v) < 0.05 ? "0" : `${fmt(v / Math.PI, 1)}π`) },
      params: { mode: "double" },
      handles: [
        { id: "level", x: 1.2, y: 0.5, lockX: true, label: "k", color: "var(--hsm-svg-amber)", pulse: true, ariaLabel: "Drag target level y = k" },
      ],
      fns: (st) => {
        const k = st.handles.level.y;
        const waveFn =
          st.params.mode === "double"
            ? (x) => 2 * Math.sin(x) * Math.cos(x)
            : st.params.mode === "pyth"
              ? (x) => Math.sin(x) * Math.sin(x) + Math.cos(x) * Math.cos(x)
              : (x) => Math.sin(x) * Math.cos(0.6) + Math.cos(x) * Math.sin(0.6);
        const exactFn =
          st.params.mode === "double"
            ? (x) => Math.sin(2 * x)
            : st.params.mode === "pyth"
              ? () => 1
              : (x) => Math.sin(x + 0.6);
        return [
          { fn: waveFn, color: "var(--hsm-svg-green)" },
          { fn: exactFn, color: "var(--hsm-svg-violet)", dash: "5 4" },
          { fn: () => k, color: "var(--hsm-svg-amber)" },
        ];
      },
      markers: (st) => {
        const k = st.handles.level.y;
        const f =
          st.params.mode === "double"
            ? (x) => Math.sin(2 * x) - k
            : st.params.mode === "pyth"
              ? () => 1 - k
              : (x) => Math.sin(x + 0.6) - k;
        const raw = G.findRoots(f, 0, Math.PI * 2, 120);
        const dedup = [];
        for (const rx of raw) {
          if (!dedup.length || Math.abs(rx - dedup[dedup.length - 1]) > 0.2) dedup.push(rx);
        }
        return dedup.map((rx) => ({
          x: rx,
          y: k,
          color: "var(--hsm-svg-coral)",
          label: `${Math.round((rx * 180) / Math.PI)}°`,
        }));
      },
      controls: [
        {
          type: "chips",
          value: "double",
          options: [
            { value: "double", label: "sin 2θ" },
            { value: "sum", label: "sin(θ+φ)" },
            { value: "pyth", label: "sin²+cos²" },
          ],
          onChange: (v, st) => { st.params.mode = v; },
        },
      ],
      onEval: (st) => {
        const k = clamp(st.handles.level.y, -1.2, 1.2);
        const f =
          st.params.mode === "double"
            ? (x) => Math.sin(2 * x) - k
            : st.params.mode === "pyth"
              ? () => 1 - k
              : (x) => Math.sin(x + 0.6) - k;
        const roots = G.findRoots(f, 0, Math.PI * 2, 120);
        return {
          status: `Target y = ${fmt(k, 2)} crosses wave ${roots.length} time(s) in [0, 2π]`,
          readout: [
            ["Identity", st.params.mode === "double" ? "sin 2θ = 2sinθ cosθ" : st.params.mode === "pyth" ? "sin²θ + cos²θ = 1" : "sin(θ+φ) = sinθcosφ + cosθsinφ"],
            ["Level y = k", fmt(k, 2), "var(--hsm-svg-amber)"],
            ["Solutions", roots.length ? roots.map((r) => `${Math.round((r * 180) / Math.PI)}°`).join(", ") : "None", "var(--hsm-svg-coral)"],
          ],
        };
      },
    });
  }

  // 6. HS: Logarithms & Slide Rule
  function mountLogarithmSlideRule(ctx) {
    const lab = H();
    const svg = ctx.svg("Logarithmic C and D slide rule multiplier", "0 0 640 400");
    ctx.stage.append(svg);

    let a = 2.0;
    let b = 3.0;
    let divMode = false;

    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const x0 = 60;
    const decW = 170; // 3 decades: 0.1 -> 60, 1 -> 230, 10 -> 400, 100 -> 570
    const toX = (val) => x0 + (Math.log10(clamp(val, 0.1, 100)) + 1) * decW;

    const aHandle = ctx.handle(handleLayer, toX(a), 162, {
      color: "var(--hsm-svg-sky)",
      r: 13,
      hitR: 24,
      label: "a",
      attrs: { "aria-label": "Drag factor a along scale" },
      onDrag: {
        onMove: (px) => {
          const v = clamp(Math.pow(10, (px - x0) / decW - 1), 1, 10);
          a = Math.round(v * 10) / 10;
          ctx.sfx.tone(240 + a * 26, 0.04);
          render();
        },
      },
    });

    const bHandle = ctx.handle(handleLayer, toX(divMode ? a / b : a * b), 248, {
      color: "var(--hsm-svg-green)",
      r: 13,
      hitR: 24,
      label: "b",
      pulse: true,
      attrs: { "aria-label": "Drag result cursor along D scale" },
      onDrag: {
        onMove: (px) => {
          const cursorVal = clamp(Math.pow(10, (px - x0) / decW - 1), 0.1, 100);
          b = clamp(Math.round((divMode ? a / cursorVal : cursorVal / a) * 10) / 10, 1, 10);
          ctx.sfx.tone(280 + b * 24, 0.04);
          render();
        },
      },
    });

    function render() {
      layer.replaceChildren();
      const prod = divMode ? a / b : a * b;
      const shiftPx = (Math.log10(a) - (divMode ? Math.log10(b) : 0)) * decW;

      // D Scale (fixed bottom, 0.1 to 100)
      ctx.shape(layer, "rect", { x: 34, y: 204, width: 572, height: 84, rx: 14, fill: "var(--surface-lowest)", stroke: "var(--line-strong)", "stroke-width": 2 });
      ctx.shape(layer, "text", { x: 46, y: 252, "font-size": 14, "font-weight": 900, fill: "var(--hsm-svg-green)" }, "D");
      for (const n of [0.1, 0.2, 0.3, 0.5, 1, 2, 3, 5, 10, 20, 30, 50, 100]) {
        const tx = toX(n);
        ctx.shape(layer, "line", { x1: tx, y1: 206, x2: tx, y2: 224, stroke: "var(--ink)", "stroke-width": 1.8 });
        ctx.shape(layer, "text", { x: tx, y: 240, "text-anchor": "middle", "font-size": 10.5, "font-weight": 800, fill: "var(--ink)" }, String(n));
      }

      // C Scale (sliding top: index 1 sits at a in Multiply, or at a/b in Divide so b sits above a)
      const cStart = toX(1) + shiftPx;
      const cBoxX = clamp(cStart - 36, 34, 414);
      ctx.shape(layer, "rect", { x: cBoxX, y: 102, width: clamp(decW + 58, 120, 606 - cBoxX), height: 84, rx: 14, fill: "var(--hsm-sky)", stroke: "var(--hsm-svg-sky)", "stroke-width": 2 });
      ctx.shape(layer, "text", { x: clamp(cBoxX + 12, 42, 560), y: 130, "font-size": 14, "font-weight": 900, fill: "var(--hsm-sky-ink)" }, "C");
      for (const n of [1, 2, 3, 4, 5, 6, 8, 10]) {
        const tx = cStart + Math.log10(n) * decW;
        if (tx < 48 || tx > 598) continue;
        ctx.shape(layer, "line", { x1: tx, y1: 104, x2: tx, y2: 118, stroke: "var(--hsm-sky-ink)", "stroke-width": 1.8 });
        ctx.shape(layer, "text", { x: tx, y: 132, "text-anchor": "middle", "font-size": 11, "font-weight": 800, fill: "var(--hsm-sky-ink)" }, n);
      }

      // Hairline cursor: at a*b in Multiply, or at C's index 1 (= a/b on D) in Divide
      const curX = divMode ? cStart : toX(clamp(prod, 0.1, 100));
      ctx.shape(layer, "line", { x1: curX, y1: 72, x2: curX, y2: 316, stroke: "var(--hsm-svg-coral)", "stroke-width": 2.4, "stroke-dasharray": "5 3" });
      C.callout(ctx, layer, curX, 58, `${fmt(a, 1)} ${divMode ? "÷" : "×"} ${fmt(b, 1)} = ${fmt(prod, 2)}`, { fontSize: 12.5 });

      lab.moveHandle(aHandle, toX(a), 162);
      lab.moveHandle(bHandle, toX(clamp(prod, 0.1, 100)), 248);

      const logA = Math.log10(a);
      const logB = Math.log10(b);
      ctx.status(
        divMode
          ? `Align ${fmt(b, 1)} on C above ${fmt(a, 1)} on D → index 1 reads ${fmt(prod, 2)} (log a − log b = ${fmt(logA - logB, 3)})`
          : `Slide length log₁₀(${fmt(a, 1)}) + log₁₀(${fmt(b, 1)}) = ${fmt(logA + logB, 3)} → ${fmt(prod, 2)}`,
      );
      lab.addReadout(ctx, [
        ["Factors (a, b)", `${fmt(a, 1)}, ${fmt(b, 1)}`],
        ["log₁₀(a), log₁₀(b)", `${fmt(logA, 3)}, ${fmt(logB, 3)}`, "var(--hsm-svg-sky)"],
        [divMode ? "Quotient a ÷ b" : "Product a × b", fmt(prod, 2), "var(--hsm-svg-green)"],
      ]);
    }

    lab.ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "mul", label: "× Multiply (Add Logs)" },
          { value: "div", label: "÷ Divide (Subtract)" },
        ],
        divMode ? "div" : "mul",
        (v) => { divMode = v === "div"; render(); },
      ),
    ]);

    render();
  }

  // 7. HS: Polynomials & End Behavior (StemEngines.graph)
  function mountPolynomialEndBehavior(ctx) {
    G.create(ctx, {
      ariaLabel: "Polynomial roots, multiplicity, and end behavior",
      domain: [-4.5, 4.5],
      range: [-8, 8],
      axesOpts: { xLabel: "x", yLabel: "P(x)" },
      params: { lead: 0.4 },
      handles: [
        { id: "r1", x: -2.2, y: 0, lockY: true, step: 0.2, label: "r₁", color: "var(--hsm-svg-sky)" },
        { id: "r2", x: 0.2, y: 0, lockY: true, step: 0.2, label: "r₂", color: "var(--hsm-svg-green)", pulse: true },
        { id: "r3", x: 2.2, y: 0, lockY: true, step: 0.2, label: "r₃", color: "var(--hsm-svg-amber)" },
      ],
      fns: (st) => {
        const { r1, r2, r3 } = st.handles;
        const a = st.params.lead;
        return [{ fn: (x) => a * (x - r1.x) * (x - r2.x) * (x - r3.x), color: "var(--hsm-svg-green)" }];
      },
      controls: [
        {
          type: "button",
          label: "↕ Flip Lead Sign ±a",
          opts: { className: "hsm-btn-amber" },
          onClick: (st) => { st.params.lead = -st.params.lead; },
        },
        {
          type: "button",
          label: "🏀 Bounce (r₁=r₂)",
          opts: { className: "hsm-btn-mint" },
          onClick: (st) => { st.handles.r1.x = -1.2; st.handles.r2.x = -1.2; st.handles.r3.x = 2.0; },
        },
      ],
      onEval: (st) => {
        const { r1, r2, r3 } = st.handles;
        const a = st.params.lead;
        const endTxt = a > 0 ? "↙ (−∞) … ↗ (+∞)" : "↖ (+∞) … ↘ (−∞)";
        return {
          status: `Roots (${fmt(r1.x, 1)}, ${fmt(r2.x, 1)}, ${fmt(r3.x, 1)}) · End Behavior: ${endTxt}`,
          readout: [
            ["Lead Coeff a", fmt(a, 2), "var(--hsm-svg-amber)"],
            ["Roots r₁, r₂, r₃", `${fmt(r1.x, 1)}, ${fmt(r2.x, 1)}, ${fmt(r3.x, 1)}`],
            ["End Behavior", endTxt, "var(--hsm-svg-green)"],
          ],
        };
      },
    });
  }

  // 8. HS: Complex Plane Rotations
  function mountComplexPlaneRotations(ctx) {
    const lab = H();
    const svg = ctx.svg("Argand complex plane multiplication and rotation", "0 0 640 400");
    ctx.stage.append(svg);

    const ox = 320;
    const oy = 200;
    const sc = 42;
    const toPx = (z) => [ox + z.re * sc, oy - z.im * sc];

    let z1 = { re: 1.8, im: 1.0 };
    let z2 = { re: 0.8, im: 1.2 };

    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const h1 = ctx.handle(handleLayer, ...toPx(z1), {
      color: "#0284c7",
      r: 13,
      hitR: 24,
      label: "z₁",
      attrs: { "aria-label": "Drag complex number z1" },
      onDrag: {
        onMove: (px, py) => {
          z1 = { re: clamp(Math.round(((px - ox) / sc) * 10) / 10, -3.5, 3.5), im: clamp(Math.round(((oy - py) / sc) * 10) / 10, -3.5, 3.5) };
          ctx.sfx.tone(240 + Math.hypot(z1.re, z1.im) * 45, 0.04);
          render();
        },
      },
    });

    const h2 = ctx.handle(handleLayer, ...toPx(z2), {
      color: "#6d28d9",
      r: 13,
      hitR: 24,
      label: "z₂",
      pulse: true,
      attrs: { "aria-label": "Drag complex number z2" },
      onDrag: {
        onMove: (px, py) => {
          z2 = { re: clamp(Math.round(((px - ox) / sc) * 10) / 10, -3.5, 3.5), im: clamp(Math.round(((oy - py) / sc) * 10) / 10, -3.5, 3.5) };
          ctx.sfx.tone(280 + Math.hypot(z2.re, z2.im) * 45, 0.04);
          render();
        },
      },
    });

    function render() {
      layer.replaceChildren();
      ctx.shape(layer, "circle", { cx: ox, cy: oy, r: sc, fill: "none", stroke: "var(--line-strong)", "stroke-dasharray": "4 4" });
      ctx.shape(layer, "line", { x1: 60, y1: oy, x2: 580, y2: oy, stroke: "var(--line-strong)" });
      ctx.shape(layer, "line", { x1: ox, y1: 24, x2: ox, y2: 376, stroke: "var(--line-strong)" });

      const prod = { re: z1.re * z2.re - z1.im * z2.im, im: z1.re * z2.im + z1.im * z2.re };
      const [p1x, p1y] = toPx(z1);
      const [p2x, p2y] = toPx(z2);
      const [ppx, ppy] = toPx({ re: clamp(prod.re, -6, 6), im: clamp(prod.im, -4.2, 4.2) });

      ctx.shape(layer, "line", { x1: ox, y1: oy, x2: p1x, y2: p1y, stroke: "var(--hsm-svg-sky)", "stroke-width": 3.5 });
      ctx.shape(layer, "line", { x1: ox, y1: oy, x2: p2x, y2: p2y, stroke: "var(--hsm-svg-violet)", "stroke-width": 3.5 });
      ctx.shape(layer, "line", { x1: ox, y1: oy, x2: ppx, y2: ppy, stroke: "var(--hsm-svg-green)", "stroke-width": 4.2 });
      ctx.shape(layer, "circle", { cx: ppx, cy: ppy, r: 7, fill: "var(--hsm-svg-green)", stroke: "#ffffff", "stroke-width": 2 });
      C.callout(ctx, layer, ppx, ppy - 20, `z₁·z₂ = ${fmt(prod.re, 1)} + ${fmt(prod.im, 1)}i`, { fontSize: 11.5 });

      const r1 = Math.hypot(z1.re, z1.im);
      const r2 = Math.hypot(z2.re, z2.im);
      const th1 = Math.round((Math.atan2(z1.im, z1.re) * 180) / Math.PI);
      const th2 = Math.round((Math.atan2(z2.im, z2.re) * 180) / Math.PI);
      const thP = Math.round((Math.atan2(prod.im, prod.re) * 180) / Math.PI);

      lab.moveHandle(h1, p1x, p1y);
      lab.moveHandle(h2, p2x, p2y);

      ctx.status(`Lengths multiply (${fmt(r1, 2)} × ${fmt(r2, 2)} = ${fmt(r1 * r2, 2)}) & angles add (${th1}° + ${th2}°)!`);
      lab.addReadout(ctx, [
        ["z₁ (r₁, θ₁)", `${fmt(r1, 2)}, ${th1}°`, "var(--hsm-svg-sky)"],
        ["z₂ (r₂, θ₂)", `${fmt(r2, 2)}, ${th2}°`, "var(--hsm-svg-violet)"],
        ["z₁·z₂", `${fmt(prod.re, 2)} + ${fmt(prod.im, 2)}i (${thP}°)`, "var(--hsm-svg-green)"],
      ]);
    }

    lab.ctrlRow(ctx, [
      ctx.btn("× i (90° Turn)", () => { z2 = { re: 0, im: 1 }; ctx.sfx.chime(); render(); }, { className: "hsm-btn-violet" }),
      ctx.btn("Unit Circle", () => { z1 = { re: 0.8, im: 0.6 }; z2 = { re: 0.6, im: 0.8 }; ctx.sfx.pop(); render(); }, { className: "hsm-btn-mint" }),
    ]);

    render();
  }

  // 9. HS: Sequences & Series Convergence
  function mountSequencesSeriesConvergence(ctx) {
    const lab = H();
    const svg = ctx.svg("Geometric series partial sums and infinite limit", "0 0 640 400");
    ctx.stage.append(svg);

    let r = 0.6;
    let terms = 8;

    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const trackX0 = 90;
    const trackX1 = 550;
    const rToX = (val) => trackX0 + ((val + 0.9) / 2.1) * (trackX1 - trackX0);

    const rHandle = ctx.handle(handleLayer, rToX(r), 336, {
      color: "#d97706",
      r: 13,
      hitR: 24,
      label: "r",
      pulse: true,
      attrs: { "aria-label": "Drag common ratio r" },
      onDrag: {
        onMove: (px) => {
          const nr = clamp(Math.round((-0.9 + ((px - trackX0) / (trackX1 - trackX0)) * 2.1) * 20) / 20, -0.9, 1.2);
          if (nr !== r) { r = nr; ctx.sfx.tone(240 + (r + 1) * 120, 0.04); render(); }
        },
      },
    });

    function render() {
      layer.replaceChildren();
      ctx.shape(layer, "rect", { x: 40, y: 28, width: 560, height: 256, rx: 16, fill: "var(--surface-lowest)", stroke: "var(--line)" });

      const baseY = 236;
      const scaleY = 58;
      ctx.shape(layer, "line", { x1: 60, y1: baseY, x2: 580, y2: baseY, stroke: "var(--line-strong)" });

      const converges = Math.abs(r) < 1;
      const infSum = converges ? 1 / (1 - r) : null;
      if (infSum !== null && infSum > 0 && infSum <= 3.5) {
        const ly = baseY - infSum * scaleY;
        ctx.shape(layer, "line", { x1: 60, y1: ly, x2: 580, y2: ly, stroke: "var(--hsm-svg-coral)", "stroke-width": 2.2, "stroke-dasharray": "6 4" });
        ctx.shape(layer, "text", { x: 572, y: ly - 6, "text-anchor": "end", "font-size": 11.5, "font-weight": 800, fill: "var(--hsm-svg-coral)" }, `Limit 1/(1−r) = ${fmt(infSum, 2)}`);
      }

      let sum = 0;
      const pts = [];
      for (let k = 0; k < terms; k++) {
        const term = Math.pow(r, k);
        sum += term;
        const bx = 76 + k * 48;
        const barH = clamp(Math.abs(term) * scaleY, 3, 175);
        const by = term >= 0 ? baseY - barH : baseY;
        ctx.shape(layer, "rect", { x: bx, y: by, width: 26, height: barH, rx: 5, fill: term >= 0 ? "var(--hsm-svg-sky)" : "var(--hsm-svg-violet)", opacity: 0.72 });
        const sy = clamp(baseY - sum * scaleY, 42, 266);
        pts.push([bx + 13, sy]);
        ctx.shape(layer, "text", { x: bx + 13, y: 260, "text-anchor": "middle", "font-size": 10.5, "font-weight": 700, fill: "var(--ink)" }, `r^${k}`);
      }
      ctx.shape(layer, "path", { d: lab.pathFromPoints(pts), fill: "none", stroke: "var(--hsm-svg-green)", "stroke-width": 3.5 });
      pts.forEach(([px, py]) => ctx.shape(layer, "circle", { cx: px, cy: py, r: 4.5, fill: "var(--hsm-svg-green)", stroke: "#ffffff", "stroke-width": 1.5 }));

      ctx.shape(layer, "line", { x1: trackX0, y1: 336, x2: trackX1, y2: 336, stroke: "var(--line-strong)", "stroke-width": 6, "stroke-linecap": "round" });
      ctx.shape(layer, "text", { x: 320, y: 372, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--ink)" }, `Ratio r = ${fmt(r, 2)} (Converges when |r| < 1)`);
      lab.moveHandle(rHandle, rToX(r), 336);

      ctx.status(converges ? `Converges! S_${terms} = ${fmt(sum, 3)} → ${fmt(infSum, 3)}` : `|r| ≥ 1 — series diverges (S_${terms} = ${fmt(sum, 2)})!`);
      lab.addReadout(ctx, [
        ["Ratio r", fmt(r, 2), "var(--hsm-svg-amber)"],
        [`Partial Sum S_${terms}`, fmt(sum, 3), "var(--hsm-svg-green)"],
        ["Infinite Limit", converges ? fmt(infSum, 3) : "Diverges ∞", converges ? "var(--hsm-svg-coral)" : "var(--hsm-svg-crimson)"],
      ]);
    }

    lab.ctrlRow(ctx, [
      ctx.btn("r = 0.5", () => { r = 0.5; ctx.sfx.chime(); render(); }, { className: "hsm-btn-mint" }),
      ctx.btn("r = −0.6", () => { r = -0.6; ctx.sfx.pop(); render(); }, { className: "hsm-btn-violet" }),
      ctx.btn("r = 1.15", () => { r = 1.15; ctx.sfx.boing(); render(); }, { className: "hsm-btn-amber" }),
    ]);

    render();
  }

  const chapters = [
    {
      id: "unit-circle-waves",
      tier: "hs",
      icon: "🌊",
      title: "Unit Circle & Trig Waves",
      prompt: "Drag θ around the unit circle to unroll live sine, cosine, and tangent waves!",
      speech: {
        en: "Spin around the circle and watch height unroll into a smooth sine wave!",
        fr: "Fais tourner l'angle sur le cercle trigonométrique et déroule les ondes sinus et cosinus !",
        zh: "沿单位圆转动角度 θ，把纵坐标展开成平滑的正弦和余弦波！",
        yue: "沿住單位圓轉動角度 θ，將高度展開成平滑嘅正弦同餘弦波！",
      },
      biggerIdea: {
        summary: "On a circle of radius 1, every point sits at (cos θ, sin θ). By Pythagoras, their squares always sum to 1, and plotting θ horizontally unrolls circular spin into waves.",
        formula: "sin²θ + cos²θ = 1,   tan θ = sin θ / cos θ",
        note: "Notice cos θ leads sin θ by 90° (π/2 radians).",
      },
      mount: (ctx) => mountUnitCircleWaves(H().wrapCtx(ctx)),
    },
    {
      id: "conic-slicer",
      tier: "hs",
      icon: "🔦",
      title: "Double-Cone Conic Slicer",
      prompt: "Tilt the cutting plane across the double cone to morph all four conics!",
      speech: {
        en: "Slice a double cone flat for a circle, tilt for an ellipse, match the slope for a parabola, or go steeper for a hyperbola!",
        fr: "Coupe le cône pour obtenir cercle, ellipse, parabole ou hyperbole !",
        zh: "倾斜截面角度，依次切出圆、椭圆、抛物线和双曲线！",
        yue: "傾斜截面角度，依次切出圓形、橢圓、拋物線同雙曲線！",
      },
      biggerIdea: {
        summary: "Apollonius discovered that circles, ellipses, parabolas, and hyperbolas are all shadows of one 3D cone cut at different tilt angles β relative to the cone angle α.",
        formula: "e = sin(β) / sin(α)   (e=0 circle, e<1 ellipse, e=1 parabola, e>1 hyperbola)",
        note: "Match β = 30° to hit the exact parabolic boundary.",
      },
      mount: (ctx) => mountConicSlicer(H().wrapCtx(ctx)),
    },
    {
      id: "parabola-focus-dish",
      tier: "hs",
      icon: "📡",
      title: "Parabola Focus, Directrix & Dish",
      prompt: "Move the glowing focus F, slide the directrix floor, and watch sunbeams bounce straight home!",
      speech: {
        en: "Every point on a parabola sits equally far from the focus dot and the flat directrix line, catching parallel beams right into the dish!",
        fr: "Chaque point de la parabole est à égale distance du foyer et de la directrice, concentrant tous les rayons au foyer !",
        zh: "抛物线上的每一点到焦点和准线的距离永远相等，能把平行光束全部反射聚集到焦点！",
        yue: "拋物線上每一點去到焦點同準線嘅距離永遠一樣，可以將平行光線全部反射集中去焦點！",
      },
      biggerIdea: {
        summary: "Picture a cozy campfire point F and a straight garden fence below it. A parabola traces the exact footpath that stays just as close to the warm fire as to the fence—and because of that perfect balance, every incoming starlight beam bounces straight to F.",
        formula: "|PF| = d(P, directrix),   y − k = x² / (4p)   (|p| ≥ 0.35)",
        note: "The tangent at P bisects the angle between the vertical incoming ray and segment PF.",
      },
      mount: (ctx) => mountParabolaFocusDish(H().wrapCtx(ctx)),
    },
    {
      id: "law-of-sines-cosines",
      tier: "hs",
      icon: "📐",
      title: "Law of Sines & Cosines",
      prompt: "Drag corners A, B, and C inside the circle and watch obtuse angles grow an extra square!",
      speech: {
        en: "Pull the triangle corners inside the circle to see every side match its opposite sine and watch Pythagoras bend!",
        fr: "Déplace les sommets du triangle dans le cercle pour vérifier la loi des sinus et la correction de Pythagore !",
        zh: "拖动圆内的三角形顶点，看看对边与正弦之比如何永远等于直径，并观察勾股定理的修正项！",
        yue: "拖動圓形入面嘅三角形頂點，睇下對邊同正弦之比點樣永遠等於直徑，仲有畢氏定理嘅修正項！",
      },
      biggerIdea: {
        summary: "Right triangles obey a neat square rule, but lean a corner wide open or pinch it tight and Pythagoras needs a friendly helper. Meanwhile, the circumcircle holds every side in perfect lockstep with the sine of its opposite angle.",
        formula: "c² = a² + b² − 2ab·cos(C),   a/sin(A) = b/sin(B) = c/sin(C) = 2R",
        note: "When ∠C < 90°, −2ab cos C trims area off a² + b²; when ∠C > 90°, it adds area.",
      },
      mount: (ctx) => mountLawOfSinesCosines(H().wrapCtx(ctx)),
    },
    {
      id: "trig-identities-equations",
      tier: "hs",
      icon: "〰️",
      title: "Trig Identities & Equations",
      prompt: "Drag the horizontal target line k across the wave to solve trig equations and test identities!",
      speech: {
        en: "Slide the golden line up and down to catch every angle where the wave hits your target height!",
        fr: "Déplace la ligne dorée pour trouver tous les angles où l'onde atteint la hauteur cible !",
        zh: "上下拖动目标水平线，观察正弦恒等式重合以及方程在一个周期内的所有解！",
        yue: "上下拖動目標水平線，睇下正弦恆等式重合以及方程喺一個週期內嘅全部解！",
      },
      biggerIdea: {
        summary: "Because trig waves repeat forever, a single horizontal target line y = k cuts across the wave at symmetric angle pairs inside [0, 2π].",
        formula: "sin(2θ) = 2sin θ cos θ,   sin²θ + cos²θ = 1",
        note: "Notice the dashed exact curve overlaps the expanded identity everywhere.",
      },
      mount: (ctx) => mountTrigIdentitiesEquations(H().wrapCtx(ctx)),
    },
    {
      id: "logarithm-slide-rule",
      tier: "hs",
      icon: "📏",
      title: "Logarithms & Slide Rule",
      prompt: "Slide ruler C over ruler D to multiply and divide numbers just by adding ruler lengths!",
      speech: {
        en: "Slide the top log ruler to turn hard multiplication into simple length addition!",
        fr: "Fais glisser la règle logarithmique pour transformer la multiplication en simple addition de longueurs !",
        zh: "滑动对数尺，把棘手的乘法变成直观的尺长相加！",
        yue: "拉動對數尺，將複雜嘅乘法變成直觀嘅尺長相加！",
      },
      biggerIdea: {
        summary: "Because log(a·b) = log(a) + log(b), spacing tick marks at log₁₀ distances turns every multiplication into sliding two wooden rulers end to end.",
        formula: "log₁₀(a·b) = log₁₀(a) + log₁₀(b)",
        note: "Engineers used slide rules to design bridges and Apollo rockets before electronic calculators.",
      },
      mount: (ctx) => mountLogarithmSlideRule(H().wrapCtx(ctx)),
    },
    {
      id: "polynomial-end-behavior",
      tier: "hs",
      icon: "🎢",
      title: "Polynomials & End Behavior",
      prompt: "Drag roots r₁, r₂, r₃ together to see double roots bounce and flip the leading sign!",
      speech: {
        en: "Slide the polynomial zeros around the axis and collide two roots to watch the curve bounce!",
        fr: "Déplace les racines sur l'axe et fais-en coïncider deux pour voir la courbe rebondir !",
        zh: "拖动多项式根的位置，让两个根重合，看看图像怎样从穿过变成弹回！",
        yue: "拖動多項式根嘅位置，令兩個根重合，睇下曲線點樣由穿過變成反彈！",
      },
      biggerIdea: {
        summary: "A polynomial crosses the x-axis at simple roots, kisses and bounces at double roots, and obeys its highest power term at both far ends.",
        formula: "P(x) = a(x − r₁)(x − r₂)(x − r₃)",
        note: "Odd degree ends point in opposite directions; flipping a flips both ends.",
      },
      mount: (ctx) => mountPolynomialEndBehavior(H().wrapCtx(ctx)),
    },
    {
      id: "complex-plane-rotations",
      tier: "hs",
      icon: "🌀",
      title: "Complex Plane Rotations",
      prompt: "Drag arrows z₁ and z₂ on the Argand plane to watch multiplication multiply lengths and add angles!",
      speech: {
        en: "Pull the blue and purple arrows to see complex multiplication spin angles and stretch lengths!",
        fr: "Déplace les flèches complexes pour voir la multiplication additionner les angles et multiplier les longueurs !",
        zh: "拖动复平面上的两个向量，体验复数乘法如何让长度相乘、角度相加！",
        yue: "拖動複平面上嘅兩個向量，體驗複數乘法點樣令長度相乘、角度相加！",
      },
      biggerIdea: {
        summary: "Multiplying by i rotates any arrow 90° counterclockwise. In general, multiplying two complex numbers adds their angles and multiplies their lengths.",
        formula: "r₁e^{iθ₁} · r₂e^{iθ₂} = (r₁r₂)e^{i(θ₁+θ₂)}",
        note: "Tap × i to lock z₂ = i and verify exact 90° turns.",
      },
      mount: (ctx) => mountComplexPlaneRotations(H().wrapCtx(ctx)),
    },
    {
      id: "sequences-series-convergence",
      tier: "hs",
      icon: "📶",
      title: "Sequences & Series Sums",
      prompt: "Drag ratio r inside (−1, 1) to watch shrinking bars add up to a crisp finite ceiling!",
      speech: {
        en: "Slide the common ratio r and watch the stacked bars either settle under a dashed roof or run off to infinity!",
        fr: "Fais glisser la raison r pour voir la série converger sous un plafond ou diverger vers l'infini !",
        zh: "拖动公比 r，看看当绝对值小于一时部分和如何稳稳逼近有限极限！",
        yue: "拉動公比 r，睇下當絕對值細過一時部分和點樣穩步逼近有限極限！",
      },
      biggerIdea: {
        summary: "Even infinitely many positive pieces can add up to a finite number—as long as each new piece shrinks by a fixed fraction |r| < 1.",
        formula: "∑_{k=0}^∞ rᵏ = 1 / (1 − r)   (|r| < 1)",
        note: "Negative ratios oscillate above and below the limit like a damped spring.",
      },
      mount: (ctx) => mountSequencesSeriesConvergence(H().wrapCtx(ctx)),
    },
  ];

  S.registerUnit("high_school_math", "u3-trig-conics-precalc", chapters);
})();
