/* Unit 3 (High School): Polar Form, De Moivre, Euler & Polynomials — 8 interactive chapters. */
(() => {
  const S = window.StemStudio;
  const C = window.StemEngines.common;
  const L = window.ComplexLab;
  const { clamp, fmt, fmtComplex, wrapCtx, setStatus, makeClickable, moveHandle, addReadout, ctrlRow, drawArrow, drawArcPath, clipSegment, buildClippedPath, drawPlane } = L;

  // 3.1 (preserved existing): Polar r∠θ ↔ x + iy
  function mountPolarUnitCircle(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Polar radius and angle linked to x + iy coordinates", "0 0 640 400");
    ctx.stage.append(svg);

    let r = 2.0;
    let deg = 45;
    let snapSpecial = true;

    const ox = 320;
    const oy = 200;
    const sc = 52;
    const specialAngles = [0, 30, 45, 60, 90, 120, 135, 150, 180, 210, 225, 240, 270, 300, 315, 330];

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const zHandle = ctx.handle(handleLayer, ox, oy, {
      color: "var(--cx-mint)",
      r: 13,
      hitR: 26,
      label: "z",
      pulse: true,
      attrs: { "aria-label": "Drag z along polar circles and rays" },
      onDrag: {
        onMove: (px, py) => {
          const dx = (px - ox) / sc;
          const dy = (oy - py) / sc;
          r = clamp(Math.round(Math.hypot(dx, dy) * 10) / 10, 0.5, 2.8);
          const rawDeg = ((Math.atan2(dy, dx) * 180) / Math.PI + 360) % 360;
          if (snapSpecial) {
            let best = rawDeg;
            let bestDiff = 999;
            for (const sa of specialAngles) {
              const d = Math.min(Math.abs(rawDeg - sa), 360 - Math.abs(rawDeg - sa));
              if (d < bestDiff) {
                bestDiff = d;
                best = sa;
              }
            }
            deg = bestDiff <= 9 ? best : Math.round(rawDeg);
          } else {
            deg = Math.round(rawDeg);
          }
          ctx.sfx.tone(260 + deg * 0.7, 0.04);
          render();
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      drawPlane(ctx, drawLayer, ox, oy, sc, 4, 3, { labels: false });

      for (const rad of [1, 2, 2.8]) {
        ctx.shape(drawLayer, "circle", {
          cx: ox, cy: oy, r: rad * sc, fill: "none",
          stroke: rad === 1 ? "var(--cx-mint)" : "var(--cx-grid)",
          "stroke-width": rad === 1 ? 2 : 1.2,
          "stroke-dasharray": rad === 1 ? "5 4" : null,
        });
      }
      for (const sa of [30, 45, 60, 120, 135, 150]) {
        const rad = (sa * Math.PI) / 180;
        const len = 2.95 * sc;
        ctx.shape(drawLayer, "line", {
          x1: ox - len * Math.cos(rad), y1: oy + len * Math.sin(rad),
          x2: ox + len * Math.cos(rad), y2: oy - len * Math.sin(rad),
          stroke: "var(--cx-grid)", "stroke-width": 1, "stroke-dasharray": "3 4",
        });
      }

      const th = (deg * Math.PI) / 180;
      const xVal = r * Math.cos(th);
      const yVal = r * Math.sin(th);
      const zx = ox + xVal * sc;
      const zy = oy - yVal * sc;

      ctx.shape(drawLayer, "polygon", {
        points: `${ox},${oy} ${zx.toFixed(1)},${oy} ${zx.toFixed(1)},${zy.toFixed(1)}`,
        fill: "var(--cx-mint-fill)", stroke: "none",
      });
      ctx.shape(drawLayer, "line", { x1: ox, y1: oy, x2: zx, y2: oy, stroke: "var(--cx-blue)", "stroke-width": 3.5 });
      ctx.shape(drawLayer, "line", { x1: zx, y1: oy, x2: zx, y2: zy, stroke: "var(--cx-coral)", "stroke-width": 3.5 });

      if (deg > 0) {
        ctx.shape(drawLayer, "path", {
          d: drawArcPath(ox, oy, 28, 0, deg),
          fill: "none", stroke: "var(--cx-amber)", "stroke-width": 3,
        });
      }
      drawArrow(ctx, drawLayer, ox, oy, zx, zy, "var(--cx-mint)", 4.5);
      moveHandle(zHandle, zx, zy, "var(--cx-mint)");

      setStatus(ctx, `${fmt(r, 1)}∠${deg}° = ${fmtComplex(xVal, yVal)}`, "");
      addReadout(ctx, [
        ["Polar (r, θ)", `${fmt(r, 1)} ∠ ${deg}° (${fmt(th, 2)} rad)`, "var(--cx-amber)"],
        ["x = r cos θ", fmt(xVal), "var(--cx-blue)"],
        ["y = r sin θ", fmt(yVal), "var(--cx-coral)"],
        ["Cartesian", fmtComplex(xVal, yVal), "var(--cx-mint)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("30°", () => { deg = 30; ctx.sfx.pop(); render(); }, { className: "cx-btn-sky" }),
      ctx.btn("45°", () => { deg = 45; ctx.sfx.pop(); render(); }, { className: "cx-btn-mint" }),
      ctx.btn("60°", () => { deg = 60; ctx.sfx.pop(); render(); }, { className: "cx-btn-amber" }),
      ctx.btn("r = 1", () => { r = 1.0; ctx.sfx.chime(); render(); }, { className: "cx-btn-violet" }),
    ]);

    const snapChips = ctx.chipGroup(
      [
        ["snap", "Snap 30°/45°"],
        ["free", "Free Drag"],
      ],
      "snap",
      (v) => { snapSpecial = v === "snap"; render(); },
    );
    ctrlRow(ctx, [snapChips]);

    render();
  }

  // 3.2: De Moivre's Theorem
  function mountDeMoivrePowers(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("De Moivre's theorem (r(cos θ + i sin θ))^n = r^n(cos nθ + i sin nθ)", "0 0 640 400");
    ctx.stage.append(svg);

    let r = 1.1;
    let deg = 35;
    let n = 4;

    const ox = 320, oy = 200, sc = 56;
    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const zH = ctx.handle(handleLayer, ox, oy, {
      color: "var(--cx-mint)", r: 12, hitR: 25, label: "z", pulse: true,
      attrs: { "aria-label": "Drag base z on the polar plane" },
      onDrag: {
        onMove: (px, py) => {
          const dx = (px - ox) / sc;
          const dy = (oy - py) / sc;
          r = clamp(Math.round(Math.hypot(dx, dy) * 20) / 20, 0.7, 1.3);
          deg = Math.round(((Math.atan2(dy, dx) * 180) / Math.PI + 360) % 360);
          ctx.sfx.tone(240 + deg * 0.8, 0.04);
          render();
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      drawPlane(ctx, drawLayer, ox, oy, sc, 5, 3.3, { unitCircle: true });

      const th = (deg * Math.PI) / 180;
      const rn = Math.pow(r, n);
      const nDeg = (n * deg) % 360;
      const nth = (n * th);

      for (let k = 1; k <= Math.abs(n); k++) {
        const sgn = n >= 0 ? 1 : -1;
        const rk = Math.pow(r, sgn * k);
        const tk = sgn * k * th;
        const px = ox + clamp(rk, 0.1, 3.0) * Math.cos(tk) * sc;
        const py = oy - clamp(rk, 0.1, 3.0) * Math.sin(tk) * sc;
        ctx.shape(drawLayer, "circle", {
          cx: px, cy: py, r: k === Math.abs(n) ? 7 : 4.5,
          fill: k === Math.abs(n) ? "var(--cx-amber)" : "var(--cx-blue)",
        });
      }

      const zx = ox + r * Math.cos(th) * sc;
      const zy = oy - r * Math.sin(th) * sc;
      const nx = ox + clamp(rn, 0.1, 3.0) * Math.cos(nth) * sc;
      const ny = oy - clamp(rn, 0.1, 3.0) * Math.sin(nth) * sc;

      drawArrow(ctx, drawLayer, ox, oy, zx, zy, "var(--cx-mint)", 4);
      drawArrow(ctx, drawLayer, ox, oy, nx, ny, "var(--cx-amber)", 5);
      moveHandle(zH, zx, zy, "var(--cx-mint)");

      setStatus(ctx, `z^${n} = ${fmt(rn)} ∠(nθ=${((n * deg) % 360 + 360) % 360}°)`, Math.abs(r - 1) < 0.03 ? "good" : "");
      addReadout(ctx, [
        ["Base z", `${fmt(r)} ∠ ${deg}°`, "var(--cx-mint)"],
        ["Exponent n", `n = ${n}`, "var(--cx-violet)"],
        ["De Moivre zⁿ", `${fmt(rn)} ∠ ${((n * deg) % 360 + 360) % 360}°`, "var(--cx-amber)"],
        ["Re + i·Im", fmtComplex(rn * Math.cos(nth), rn * Math.sin(nth))],
      ]);
    }

    const nChips = ctx.chipGroup(
      [-2, 1, 2, 3, 4, 5, 6].map((v) => [String(v), `n=${v}`]),
      String(n),
      (v) => { n = Number(v); render(); },
    );
    ctrlRow(ctx, [nChips]);
    ctrlRow(ctx, [
      ctx.btn("Unit r=1, θ=30°", () => { r = 1.0; deg = 30; ctx.sfx.win(); render(); }, { className: "cx-btn-mint" }),
      ctx.btn("Expand cos(3θ)", () => { r = 1.0; deg = 40; n = 3; ctx.sfx.chime(); render(); }, { className: "cx-btn-sky" }),
    ]);

    render();
  }

  // 3.3 (preserved existing): Roots of Unity (z^n = 1)
  function mountRootsOfUnity(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Regular polygon of nth roots of unity on the unit circle", "0 0 640 400");
    ctx.stage.append(svg);

    let n = 5;
    let k = 1;
    let shownPowers = n;
    let dragAng = null;

    const ox = 320;
    const oy = 200;
    const R = 132;

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const clickLayer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});

    const rootPt = (j) => {
      const ang = (2 * Math.PI * j) / n;
      return [ox + R * Math.cos(ang), oy - R * Math.sin(ang)];
    };

    const selectorHandle = ctx.handle(handleLayer, ...rootPt(k), {
      color: "var(--cx-amber)",
      r: 13,
      hitR: 26,
      label: "ζ",
      pulse: true,
      attrs: { "aria-label": "Drag selector around the unit circle to pick root zeta_k" },
      onDrag: {
        onMove: (px, py) => {
          dragAng = (Math.atan2(oy - py, px - ox) + 2 * Math.PI) % (2 * Math.PI);
          const nextK = Math.round((dragAng * n) / (2 * Math.PI)) % n;
          if (nextK !== k) {
            k = nextK;
            shownPowers = n;
            ctx.sfx.tone(330 + k * 45, 0.05);
          }
          render();
        },
        onEnd: () => {
          dragAng = null;
          ctx.sfx.pop();
          render();
        },
      },
    });

    function gcd(a, b) {
      let x = Math.abs(a), y = Math.abs(b);
      while (y) { const t = y; y = x % y; x = t; }
      return x || 1;
    }

    function render() {
      drawLayer.replaceChildren();
      clickLayer.replaceChildren();

      ctx.shape(drawLayer, "line", { x1: ox - R - 28, y1: oy, x2: ox + R + 28, y2: oy, stroke: "var(--cx-grid)", "stroke-width": 1.6 });
      ctx.shape(drawLayer, "line", { x1: ox, y1: oy - R - 28, x2: ox, y2: oy + R + 28, stroke: "var(--cx-grid)", "stroke-width": 1.6 });
      ctx.shape(drawLayer, "circle", { cx: ox, cy: oy, r: R, fill: "none", stroke: "var(--cx-blue)", "stroke-width": 2.4 });

      const polyPts = [];
      for (let j = 0; j < n; j++) polyPts.push(rootPt(j));
      ctx.shape(drawLayer, "polygon", {
        points: polyPts.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" "),
        fill: "var(--cx-blue-fill)", stroke: "var(--cx-blue)", "stroke-width": 2,
      });

      let curX = ox + R;
      let curY = oy;
      const visited = new Set([0]);
      for (let p = 1; p <= shownPowers; p++) {
        const idx = (p * k) % n;
        visited.add(idx);
        const [nx, ny] = rootPt(idx);
        drawArrow(ctx, drawLayer, curX, curY, nx, ny, "var(--cx-amber)", 3.2);
        curX = nx;
        curY = ny;
      }

      for (let j = 0; j < n; j++) {
        const [rx, ry] = rootPt(j);
        const isPicked = j === k;
        const isHit = visited.has(j);
        const node = makeClickable(
          ctx.shape(clickLayer, "g", {}),
          `Select root zeta_${j}`,
          () => {
            k = j;
            shownPowers = n;
            ctx.sfx.chime();
            render();
          },
        );
        ctx.shape(node, "circle", { cx: rx, cy: ry, r: 22, fill: "transparent" });
        ctx.shape(node, "circle", {
          cx: rx, cy: ry, r: isPicked ? 9 : 7,
          fill: isHit ? "var(--cx-mint)" : "var(--cx-panel)",
          stroke: "var(--cx-mint)", "stroke-width": 2.5,
        });
        const ang = (2 * Math.PI * j) / n;
        const lx = ox + (R + 22) * Math.cos(ang);
        const ly = oy - (R + 22) * Math.sin(ang) + 4;
        ctx.shape(drawLayer, "text", {
          x: lx, y: ly, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800,
          fill: isPicked ? "var(--cx-amber)" : "var(--cx-ink)",
        }, j === 0 ? "1" : `ζ${j}`);
      }

      if (dragAng !== null) moveHandle(selectorHandle, ox + R * Math.cos(dragAng), oy - R * Math.sin(dragAng), "var(--cx-amber)");
      else moveHandle(selectorHandle, ...rootPt(k), "var(--cx-amber)");

      const cycleLen = n / gcd(n, k);
      const angDeg = Math.round((360 * k) / n);
      const zRe = Math.cos((2 * Math.PI * k) / n);
      const zIm = Math.sin((2 * Math.PI * k) / n);
      setStatus(
        ctx,
        cycleLen === n ? `ζ${k} visits all ${n} corners and returns to 1!` : `ζ${k} hops in a ${cycleLen}-step loop back to 1!`,
        cycleLen === n ? "good" : "",
      );

      addReadout(ctx, [
        ["Order n", `z^${n} = 1`, "var(--cx-blue)"],
        [
          dragAng !== null ? `Near ζ${k}` : `Picked ζ${k}`,
          dragAng !== null ? `${fmtComplex(zRe, zIm)} (${Math.round((dragAng * 180) / Math.PI)}°)` : `${fmtComplex(zRe, zIm)} (${angDeg}°)`,
          "var(--cx-amber)",
        ],
        ["Powers Shown", `${shownPowers} / ${n} (${cycleLen}-cycle)`, "var(--cx-mint)"],
        ["Primitive?", cycleLen === n ? "Yes (visits all)" : `No (${cycleLen} corners)`],
      ]);
    }

    const nChips = ctx.chipGroup(
      ["2", "3", "4", "5", "6", "8"].map((v) => [v, `n=${v}`]),
      String(n),
      (val) => { n = Number(val); k = Math.min(1, n - 1); shownPowers = n; render(); },
    );
    ctrlRow(ctx, [nChips]);

    ctrlRow(ctx, [
      ctx.btn("Step Power ×ζ", () => {
        shownPowers = shownPowers >= n ? 1 : shownPowers + 1;
        if (shownPowers === n) ctx.sfx.win();
        else ctx.sfx.chime();
        render();
      }, { primary: true }),
      ctx.btn("Show All Powers", () => { shownPowers = n; ctx.sfx.pop(); render(); }, { className: "cx-btn-mint" }),
    ]);

    render();
  }

  // 3.4 (preserved existing): Euler's Formula & Spirals
  function mountEulersSpiral(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Euler spiral e^((a+ib)t) on Argand plane and waveform graph", "0 0 640 400");
    ctx.stage.append(svg);

    let a = -0.15;
    let b = 2.0;
    let t = 4.5;
    let rafId = null;

    const defs = ctx.shape(svg, "defs", {});
    const clip = ctx.shape(defs, "clipPath", { id: "cx-spiral-clip" });
    ctx.shape(clip, "rect", { x: 24, y: 24, width: 336, height: 352, rx: 14 });

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const spiralClipped = ctx.shape(svg, "g", { "clip-path": "url(#cx-spiral-clip)", "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const ox = 192, oy = 200, sc = 48;
    const padX = 382, padY = 42, padW = 232, padH = 136;
    const sOx = padX + padW / 2, sOy = padY + padH / 2, sAx = 210, sBy = 19;
    const trkX1 = 396, trkX2 = 602, trkY = 352, tMax = Math.PI * 2;

    const sHandle = ctx.handle(handleLayer, sOx + a * sAx, sOy - b * sBy, {
      color: "var(--cx-violet)", r: 11, hitR: 24, label: "s", pulse: true,
      attrs: { "aria-label": "Drag s = a + ib pole to change growth a and spin b" },
      onDrag: {
        onMove: (px, py) => {
          a = clamp(Math.round(((px - sOx) / sAx) * 20) / 20, -0.45, 0.45);
          if (Math.abs(a) < 0.04) a = 0;
          b = clamp(Math.round(((sOy - py) / sBy) * 4) / 4, -3.0, 3.0);
          ctx.sfx.tone(240 + (a + 0.5) * 180, 0.04);
          render();
        },
      },
    });

    const tHandle = ctx.handle(handleLayer, trkX1, trkY, {
      color: "var(--cx-amber)", r: 11, hitR: 24, label: "t",
      attrs: { "aria-label": "Scrub time t along Euler spiral" },
      onDrag: {
        onMove: (px) => {
          const frac = clamp((px - trkX1) / (trkX2 - trkX1), 0.04, 1);
          t = Number((frac * tMax).toFixed(2));
          render();
        },
      },
    });

    function stopAnim() {
      if (rafId != null) { cancelAnimationFrame(rafId); rafId = null; }
    }
    ctx.onCleanup(stopAnim);

    function render() {
      drawLayer.replaceChildren();
      spiralClipped.replaceChildren();

      ctx.shape(drawLayer, "rect", {
        x: 24, y: 24, width: 336, height: 352, rx: 14,
        fill: "var(--cx-panel)", stroke: "var(--cx-panel-stroke)", "stroke-width": 1.5,
      });
      drawPlane(ctx, spiralClipped, ox, oy, sc, 3.2, 3.2, { unitCircle: true });

      const rawPts = [];
      const steps = 160;
      for (let i = 0; i <= steps; i++) {
        const tau = (t * i) / steps;
        const mag = Math.min(25, Math.exp(a * tau));
        rawPts.push([ox + mag * Math.cos(b * tau) * sc, oy - mag * Math.sin(b * tau) * sc]);
      }
      const spiralD = buildClippedPath(rawPts, 28, 28, 356, 372);
      if (spiralD) {
        ctx.shape(spiralClipped, "path", {
          d: spiralD, fill: "none",
          stroke: a > 0.01 ? "var(--cx-coral)" : a < -0.01 ? "var(--cx-blue)" : "var(--cx-mint)",
          "stroke-width": 3, "stroke-linecap": "round", "stroke-linejoin": "round",
        });
      }

      const curMag = Math.exp(a * t);
      const curRe = curMag * Math.cos(b * t);
      const curIm = curMag * Math.sin(b * t);
      const trueTipX = ox + curRe * sc;
      const trueTipY = oy - curIm * sc;
      const arrowSeg = clipSegment(ox, oy, trueTipX, trueTipY, 32, 32, 352, 368);
      if (arrowSeg) drawArrow(ctx, spiralClipped, arrowSeg[0], arrowSeg[1], arrowSeg[2], arrowSeg[3], "var(--cx-amber)", 4);
      if (trueTipX >= 30 && trueTipX <= 354 && trueTipY >= 30 && trueTipY <= 370) {
        ctx.shape(spiralClipped, "circle", { cx: trueTipX, cy: trueTipY, r: 6.5, fill: "var(--cx-amber)" });
      }

      ctx.shape(drawLayer, "rect", {
        x: padX, y: padY, width: padW, height: padH, rx: 12,
        fill: "var(--cx-panel)", stroke: "var(--cx-panel-stroke)", "stroke-width": 1.5,
      });
      ctx.shape(drawLayer, "text", { x: padX + 8, y: padY - 7, "font-size": 12, "font-weight": 800, fill: "var(--cx-muted)" }, "Pole s = a + ib (drag)");
      ctx.shape(drawLayer, "line", { x1: sOx, y1: padY + 8, x2: sOx, y2: padY + padH - 8, stroke: "var(--cx-mint)", "stroke-width": 2, "stroke-dasharray": "4 4" });
      ctx.shape(drawLayer, "line", { x1: padX + 8, y1: sOy, x2: padX + padW - 8, y2: sOy, stroke: "var(--cx-grid)", "stroke-width": 1.4 });
      ctx.shape(drawLayer, "text", { x: padX + 12, y: padY + 18, "font-size": 10.5, "font-weight": 700, fill: "var(--cx-blue)" }, "a<0 decay");
      ctx.shape(drawLayer, "text", { x: padX + padW - 12, y: padY + 18, "text-anchor": "end", "font-size": 10.5, "font-weight": 700, fill: "var(--cx-coral)" }, "a>0 bloom");

      const wX = 382, wY = 198, wW = 232, wH = 110, wMid = wY + wH / 2;
      ctx.shape(drawLayer, "rect", {
        x: wX, y: wY, width: wW, height: wH, rx: 12,
        fill: "var(--cx-panel)", stroke: "var(--cx-panel-stroke)", "stroke-width": 1.5,
      });
      ctx.shape(drawLayer, "line", { x1: wX + 8, y1: wMid, x2: wX + wW - 8, y2: wMid, stroke: "var(--cx-grid)", "stroke-width": 1.2 });
      const rePts = [], imPts = [], waveScale = 22;
      for (let i = 0; i <= 70; i++) {
        const tau = (tMax * i) / 70;
        const px = wX + 10 + ((wW - 20) * tau) / tMax;
        const mag = Math.min(2.1, Math.exp(a * tau));
        rePts.push(`${px.toFixed(1)},${clamp(wMid - mag * Math.cos(b * tau) * waveScale, wY + 8, wY + wH - 8).toFixed(1)}`);
        imPts.push(`${px.toFixed(1)},${clamp(wMid - mag * Math.sin(b * tau) * waveScale, wY + 8, wY + wH - 8).toFixed(1)}`);
      }
      ctx.shape(drawLayer, "polyline", { points: rePts.join(" "), fill: "none", stroke: "var(--cx-blue)", "stroke-width": 2.2 });
      ctx.shape(drawLayer, "polyline", { points: imPts.join(" "), fill: "none", stroke: "var(--cx-coral)", "stroke-width": 2.2 });
      const markerX = wX + 10 + ((wW - 20) * t) / tMax;
      ctx.shape(drawLayer, "line", { x1: markerX, y1: wY + 6, x2: markerX, y2: wY + wH - 6, stroke: "var(--cx-amber)", "stroke-width": 2, "stroke-dasharray": "4 3" });
      ctx.shape(drawLayer, "text", { x: wX + 10, y: wY + 15, "font-size": 10.5, "font-weight": 800, fill: "var(--cx-blue)" }, "Re(z)");
      ctx.shape(drawLayer, "text", { x: wX + 52, y: wY + 15, "font-size": 10.5, "font-weight": 800, fill: "var(--cx-coral)" }, "Im(z)");

      ctx.shape(drawLayer, "text", { x: trkX1, y: trkY - 17, "font-size": 12, "font-weight": 800, fill: "var(--cx-muted)" }, `Time t = ${fmt(t)} rad`);
      ctx.shape(drawLayer, "line", { x1: trkX1, y1: trkY, x2: trkX2, y2: trkY, stroke: "var(--cx-grid)", "stroke-width": 6, "stroke-linecap": "round" });
      const tx = trkX1 + ((trkX2 - trkX1) * t) / tMax;
      ctx.shape(drawLayer, "line", { x1: trkX1, y1: trkY, x2: tx, y2: trkY, stroke: "var(--cx-amber)", "stroke-width": 6, "stroke-linecap": "round" });

      moveHandle(sHandle, sOx + a * sAx, sOy - b * sBy, "var(--cx-violet)");
      moveHandle(tHandle, tx, trkY, "var(--cx-amber)");

      if (a === 0) setStatus(ctx, "a = 0 orbits the unit circle: e^(iθ) = cos θ + i sin θ!", "good");
      else if (a < 0) setStatus(ctx, `a = ${fmt(a)} < 0 spirals inward toward 0!`, "");
      else setStatus(ctx, `a = ${fmt(a)} > 0 spirals outward exponentially!`, "");

      addReadout(ctx, [
        ["Exponent s", fmtComplex(a, b), "var(--cx-violet)"],
        ["Time t", `${fmt(t)} rad (${fmt((t * 180) / Math.PI, 0)}°)`, "var(--cx-amber)"],
        ["Radius e^(at)", fmt(curMag, 3), a > 0 ? "var(--cx-coral)" : "var(--cx-blue)"],
        ["e^(st)", fmtComplex(curRe, curIm)],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Circle (a=0)", () => { stopAnim(); a = 0; b = 1; t = 6.28; ctx.sfx.win(); render(); }, { className: "cx-btn-mint" }),
      ctx.btn("Decay (a<0)", () => { stopAnim(); a = -0.25; b = 2.5; t = 5.5; ctx.sfx.pop(); render(); }, { className: "cx-btn-sky" }),
      ctx.btn("Bloom (a>0)", () => { stopAnim(); a = 0.2; b = 2.2; t = 4.2; ctx.sfx.pop(); render(); }, { className: "cx-btn-amber" }),
    ]);

    ctrlRow(ctx, [
      ctx.btn("▶ Animate t", () => {
        stopAnim();
        t = 0.2;
        ctx.sfx.chime();
        const step = () => {
          t += 0.05;
          if (t >= tMax) { t = tMax; render(); rafId = null; return; }
          render();
          rafId = requestAnimationFrame(step);
        };
        rafId = requestAnimationFrame(step);
      }, { primary: true }),
    ]);

    render();
  }

  // 3.5 (preserved existing): Roots Collide & Split Off Axis
  function mountPolynomialRoots(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Quadratic parabola and complex roots colliding and splitting off the real axis", "0 0 640 400");
    ctx.stage.append(svg);

    let h = 0.5;
    let k = -1.0;

    const lx = 164, ly = 200, lsc = 40;
    const rx = 476, ry = 200, rsc = 40;

    const defs = ctx.shape(svg, "defs", {});
    const pClip = ctx.shape(defs, "clipPath", { id: "cx-para-clip" });
    ctx.shape(pClip, "rect", { x: 24, y: 36, width: 280, height: 328, rx: 12 });

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const paraClipped = ctx.shape(svg, "g", { "clip-path": "url(#cx-para-clip)", "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const vertexHandle = ctx.handle(handleLayer, lx + h * lsc, ly - k * lsc, {
      color: "var(--cx-violet)", r: 12, hitR: 25, label: "V", pulse: true,
      attrs: { "aria-label": "Drag vertex (h, k) of parabola y = x^2 + bx + c" },
      onDrag: {
        onMove: (px, py) => {
          const snap = (v, lo, hi) => clamp(Math.round(v * 10) / 10, lo, hi);
          h = snap((px - lx) / lsc, -1.8, 1.8);
          k = snap((ly - py) / lsc, -2.2, 2.2);
          if (Math.abs(k) < 0.08) k = 0;
          ctx.sfx.tone(240 + (k + 2.5) * 65, 0.04);
          render();
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      paraClipped.replaceChildren();

      const b = -2 * h;
      const c = h * h + k;
      const disc = -4 * k;

      ctx.shape(drawLayer, "rect", { x: 24, y: 36, width: 280, height: 328, rx: 12, fill: "var(--cx-panel)", stroke: "var(--cx-panel-stroke)", "stroke-width": 1.5 });
      ctx.shape(drawLayer, "text", { x: 164, y: 26, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--cx-muted)" }, "Real Graph y = x² + bx + c");
      drawPlane(ctx, paraClipped, lx, ly, lsc, 3.3, 3.8, { xLabel: "x", yLabel: "y" });

      const yCap = 3.8;
      const span = Math.sqrt(Math.max(0, yCap - k));
      const xStart = Math.max(-3.2, h - span);
      const xEnd = Math.min(3.2, h + span);
      const curvePts = [];
      for (let i = 0; i <= 60; i++) {
        const xv = xStart + ((xEnd - xStart) * i) / 60;
        const yv = clamp((xv - h) * (xv - h) + k, -yCap, yCap);
        curvePts.push(`${(lx + xv * lsc).toFixed(1)},${(ly - yv * lsc).toFixed(1)}`);
      }
      ctx.shape(paraClipped, "polyline", { points: curvePts.join(" "), fill: "none", stroke: "var(--cx-blue)", "stroke-width": 3 });

      ctx.shape(drawLayer, "rect", { x: 336, y: 36, width: 280, height: 328, rx: 12, fill: "var(--cx-panel)", stroke: "var(--cx-panel-stroke)", "stroke-width": 1.5 });
      ctx.shape(drawLayer, "text", { x: 476, y: 26, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--cx-muted)" }, "Argand Roots z₁, z₂");
      drawPlane(ctx, drawLayer, rx, ry, rsc, 3.3, 3.8);

      let z1Label, z2Label;
      if (k < -1e-6) {
        const s = Math.sqrt(-k);
        const r1 = h - s, r2 = h + s;
        for (const rootX of [r1, r2]) {
          ctx.shape(paraClipped, "circle", { cx: lx + rootX * lsc, cy: ly, r: 6.5, fill: "var(--cx-mint)" });
          ctx.shape(drawLayer, "circle", { cx: rx + rootX * rsc, cy: ry, r: 8, fill: "var(--cx-mint)" });
        }
        ctx.shape(drawLayer, "line", { x1: rx + r1 * rsc, y1: ry, x2: rx + r2 * rsc, y2: ry, stroke: "var(--cx-mint)", "stroke-width": 2.5, "stroke-dasharray": "4 3" });
        z1Label = fmtComplex(r1, 0);
        z2Label = fmtComplex(r2, 0);
        setStatus(ctx, "Δ > 0: Two real roots sit on the horizontal axis!", "");
      } else if (Math.abs(k) <= 1e-6) {
        ctx.shape(paraClipped, "circle", { cx: lx + h * lsc, cy: ly, r: 7.5, fill: "var(--cx-amber)" });
        ctx.shape(drawLayer, "circle", { cx: rx + h * rsc, cy: ry, r: 9.5, fill: "var(--cx-amber)" });
        z1Label = fmtComplex(h, 0);
        z2Label = `${fmtComplex(h, 0)} (double)`;
        setStatus(ctx, "Δ = 0 (b² = 4c): Both roots collide into one!", "good");
      } else {
        const s = Math.sqrt(k);
        ctx.shape(drawLayer, "line", { x1: rx + h * rsc, y1: ry - s * rsc, x2: rx + h * rsc, y2: ry + s * rsc, stroke: "var(--cx-coral)", "stroke-width": 2.5, "stroke-dasharray": "4 3" });
        ctx.shape(drawLayer, "circle", { cx: rx + h * rsc, cy: ry - s * rsc, r: 8, fill: "var(--cx-coral)" });
        ctx.shape(drawLayer, "circle", { cx: rx + h * rsc, cy: ry + s * rsc, r: 8, fill: "var(--cx-coral)" });
        z1Label = fmtComplex(h, s);
        z2Label = fmtComplex(h, -s);
        setStatus(ctx, "Δ < 0: Roots split vertically off as conjugates!", "good");
      }

      moveHandle(vertexHandle, lx + h * lsc, ly - k * lsc, "var(--cx-violet)");

      addReadout(ctx, [
        ["Polynomial", `z² ${b < 0 ? "−" : "+"} ${fmt(Math.abs(b), 1)}z ${c < 0 ? "−" : "+"} ${fmt(Math.abs(c), 1)}`, "var(--cx-blue)"],
        ["Δ = b² − 4c", fmt(disc, 2), k > 0 ? "var(--cx-coral)" : k === 0 ? "var(--cx-amber)" : "var(--cx-mint)"],
        ["Root z₁", z1Label],
        ["Root z₂", z2Label],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("2 Real (k<0)", () => { h = 0.5; k = -1.2; ctx.sfx.pop(); render(); }, { className: "cx-btn-mint" }),
      ctx.btn("Collide! (k=0)", () => { h = 0.5; k = 0; ctx.sfx.win(); render(); }, { className: "cx-btn-amber" }),
      ctx.btn("Split (k>0)", () => { h = 0.5; k = 1.4; ctx.sfx.chime(); render(); }, { className: "cx-btn-violet" }),
      ctx.btn("Pure ±1.5i", () => { h = 0; k = 2.25; ctx.sfx.chime(); render(); }, { className: "cx-btn-sky" }),
    ]);

    render();
  }

  // 3.6: Phasor Wave Addition
  function mountPhasorWaves(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Two rotating phasors adding tip-to-tail to form a resultant cosine wave", "0 0 640 400");
    ctx.stage.append(svg);

    let a1 = 1.2, deg1 = 20;
    let a2 = 1.2, deg2 = 140;

    const ox = 160, oy = 200, sc = 46;
    const wx = 330, wy = 70, ww = 286, wh = 260, wMid = wy + wh / 2;

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    function dragPhasor(px, py) {
      const dx = (px - ox) / sc;
      const dy = (oy - py) / sc;
      const a = clamp(Math.round(Math.hypot(dx, dy) * 10) / 10, 0.3, 1.8);
      const d = Math.round(((Math.atan2(dy, dx) * 180) / Math.PI + 360) % 360);
      return [a, d];
    }

    const h1 = ctx.handle(handleLayer, ox, oy, {
      color: "var(--cx-mint)", r: 11, hitR: 24, label: "1", pulse: true,
      attrs: { "aria-label": "Drag phasor 1 amplitude and phase" },
      onDrag: { onMove: (px, py) => { [a1, deg1] = dragPhasor(px, py); ctx.sfx.tone(260 + deg1 * 0.6, 0.03); render(); } },
    });
    const h2 = ctx.handle(handleLayer, ox, oy, {
      color: "var(--cx-blue)", r: 11, hitR: 24, label: "2",
      attrs: { "aria-label": "Drag phasor 2 amplitude and phase" },
      onDrag: { onMove: (px, py) => { [a2, deg2] = dragPhasor(px, py); ctx.sfx.tone(320 + deg2 * 0.6, 0.03); render(); } },
    });

    function render() {
      drawLayer.replaceChildren();
      ctx.shape(drawLayer, "rect", { x: 24, y: 36, width: 274, height: 328, rx: 12, fill: "var(--cx-panel)", stroke: "var(--cx-panel-stroke)", "stroke-width": 1.5 });
      drawPlane(ctx, drawLayer, ox, oy, sc, 2.6, 3.1, { unitCircle: true });

      ctx.shape(drawLayer, "rect", { x: wx, y: 36, width: ww, height: 328, rx: 12, fill: "var(--cx-panel)", stroke: "var(--cx-panel-stroke)", "stroke-width": 1.5 });
      ctx.shape(drawLayer, "line", { x1: wx + 12, y1: wMid, x2: wx + ww - 12, y2: wMid, stroke: "var(--cx-grid)", "stroke-width": 1.4 });
      ctx.shape(drawLayer, "text", { x: 161, y: 26, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--cx-muted)" }, "Phasor Dial (Re, Im)");
      ctx.shape(drawLayer, "text", { x: wx + ww / 2, y: 26, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--cx-muted)" }, "Time Wave x(t) = Re(Z·e^(iωt))");

      const p1 = (deg1 * Math.PI) / 180;
      const p2 = (deg2 * Math.PI) / 180;
      const z1 = [a1 * Math.cos(p1), a1 * Math.sin(p1)];
      const z2 = [a2 * Math.cos(p2), a2 * Math.sin(p2)];
      const zs = [z1[0] + z2[0], z1[1] + z2[1]];
      const aSum = Math.hypot(zs[0], zs[1]);
      const degSum = Math.round(((Math.atan2(zs[1], zs[0]) * 180) / Math.PI + 360) % 360);

      drawArrow(ctx, drawLayer, ox, oy, ox + z1[0] * sc, oy - z1[1] * sc, "var(--cx-mint)", 4);
      drawArrow(ctx, drawLayer, ox, oy, ox + z2[0] * sc, oy - z2[1] * sc, "var(--cx-blue)", 4);
      drawArrow(ctx, drawLayer, ox, oy, clamp(ox + zs[0] * sc, 36, 286), clamp(oy - zs[1] * sc, 46, 354), "var(--cx-amber)", 5);

      const waveScale = 44;
      const pts1 = [], pts2 = [], ptsS = [];
      for (let i = 0; i <= 80; i++) {
        const wt = (2 * Math.PI * i) / 80;
        const px = wx + 14 + ((ww - 28) * i) / 80;
        const y1 = a1 * Math.cos(wt + p1);
        const y2 = a2 * Math.cos(wt + p2);
        const ys = y1 + y2;
        pts1.push(`${px.toFixed(1)},${clamp(wMid - y1 * waveScale, 46, 354).toFixed(1)}`);
        pts2.push(`${px.toFixed(1)},${clamp(wMid - y2 * waveScale, 46, 354).toFixed(1)}`);
        ptsS.push(`${px.toFixed(1)},${clamp(wMid - ys * waveScale, 46, 354).toFixed(1)}`);
      }
      ctx.shape(drawLayer, "polyline", { points: pts1.join(" "), fill: "none", stroke: "var(--cx-mint)", "stroke-width": 1.8, opacity: 0.7 });
      ctx.shape(drawLayer, "polyline", { points: pts2.join(" "), fill: "none", stroke: "var(--cx-blue)", "stroke-width": 1.8, opacity: 0.7 });
      ctx.shape(drawLayer, "polyline", { points: ptsS.join(" "), fill: "none", stroke: "var(--cx-amber)", "stroke-width": 3.4 });

      moveHandle(h1, ox + z1[0] * sc, oy - z1[1] * sc, "var(--cx-mint)");
      moveHandle(h2, ox + z2[0] * sc, oy - z2[1] * sc, "var(--cx-blue)");

      const isCancel = aSum < 0.15;
      setStatus(ctx, isCancel ? "Destructive cancellation! Opposite phasors silence the wave!" : `Sum Amplitude = ${fmt(aSum)} ∠ ${degSum}°`, isCancel ? "good" : "");
      addReadout(ctx, [
        ["Phasor 1", `${fmt(a1, 1)} ∠ ${deg1}°`, "var(--cx-mint)"],
        ["Phasor 2", `${fmt(a2, 1)} ∠ ${deg2}°`, "var(--cx-blue)"],
        ["Sum Phasor", `${fmt(aSum)} ∠ ${degSum}°`, "var(--cx-amber)"],
        ["Interference", isCancel ? "Cancelled (≈0)" : aSum > a1 + a2 - 0.1 ? "Constructive!" : "Partial"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("In Phase (0°)", () => { a1 = 1.2; deg1 = 30; a2 = 1.2; deg2 = 30; ctx.sfx.chime(); render(); }, { className: "cx-btn-mint" }),
      ctx.btn("Cancel (180°)", () => { a1 = 1.2; deg1 = 30; a2 = 1.2; deg2 = 210; ctx.sfx.win(); render(); }, { className: "cx-btn-amber" }),
      ctx.btn("Quadrature (90°)", () => { a1 = 1.2; deg1 = 0; a2 = 1.2; deg2 = 90; ctx.sfx.pop(); render(); }, { className: "cx-btn-sky" }),
    ]);

    render();
  }

  // 3.7: Complex Division & Inversion
  function mountDivisionInversion(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Complex inversion 1/z2 and division z1/z2 on the unit circle", "0 0 640 400");
    ctx.stage.append(svg);

    let z1 = [2.0, 1.0];
    let z2 = [1.5, 1.0];
    const ox = 320, oy = 200, sc = 56;

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    function guardZ2(x, y) {
      let r = Math.hypot(x, y);
      if (r < 0.55) {
        const ang = r > 1e-4 ? Math.atan2(y, x) : 0.4;
        x = 0.55 * Math.cos(ang);
        y = 0.55 * Math.sin(ang);
      }
      return [clamp(Math.round(x * 10) / 10, -2.8, 2.8), clamp(Math.round(y * 10) / 10, -2.5, 2.5)];
    }

    const h1 = ctx.handle(handleLayer, ox + z1[0] * sc, oy - z1[1] * sc, {
      color: "var(--cx-mint)", r: 12, hitR: 25, label: "z₁",
      attrs: { "aria-label": "Drag numerator z1" },
      onDrag: {
        onMove: (px, py) => {
          z1 = [clamp(Math.round(((px - ox) / sc) * 10) / 10, -2.8, 2.8), clamp(Math.round(((oy - py) / sc) * 10) / 10, -2.5, 2.5)];
          ctx.sfx.tone(240 + Math.hypot(z1[0], z1[1]) * 45, 0.04);
          render();
        },
      },
    });
    const h2 = ctx.handle(handleLayer, ox + z2[0] * sc, oy - z2[1] * sc, {
      color: "var(--cx-blue)", r: 12, hitR: 25, label: "z₂", pulse: true,
      attrs: { "aria-label": "Drag denominator z2" },
      onDrag: {
        onMove: (px, py) => {
          z2 = guardZ2((px - ox) / sc, (oy - py) / sc);
          ctx.sfx.tone(300 + Math.hypot(z2[0], z2[1]) * 45, 0.04);
          render();
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      drawPlane(ctx, drawLayer, ox, oy, sc, 4.8, 3.2, { unitCircle: true });

      const inv = L.cDiv([1, 0], z2, [0, 0]);
      const quot = L.cDiv(z1, z2, [0, 0]);

      drawArrow(ctx, drawLayer, ox, oy, ox + z1[0] * sc, oy - z1[1] * sc, "var(--cx-mint)", 4);
      drawArrow(ctx, drawLayer, ox, oy, ox + z2[0] * sc, oy - z2[1] * sc, "var(--cx-blue)", 4);
      drawArrow(ctx, drawLayer, ox, oy, clamp(ox + inv[0] * sc, 28, 612), clamp(oy - inv[1] * sc, 28, 372), "var(--cx-violet)", 3.5, "5 4");
      drawArrow(ctx, drawLayer, ox, oy, clamp(ox + quot[0] * sc, 28, 612), clamp(oy - quot[1] * sc, 28, 372), "var(--cx-amber)", 5);

      moveHandle(h1, ox + z1[0] * sc, oy - z1[1] * sc, "var(--cx-mint)");
      moveHandle(h2, ox + z2[0] * sc, oy - z2[1] * sc, "var(--cx-blue)");

      const r1 = L.cAbs(z1), r2 = L.cAbs(z2), rq = L.cAbs(quot);
      const d1 = Math.round((L.cArg(z1) * 180) / Math.PI);
      const d2 = Math.round((L.cArg(z2) * 180) / Math.PI);
      setStatus(ctx, `1/z₂ mirrors angle (−${d2}°) & inverts length (1/${fmt(r2)})!`, Math.abs(r2 - 1) < 0.06 ? "good" : "");

      addReadout(ctx, [
        ["Numerator z₁", `${fmtComplex(z1[0], z1[1])} (${fmt(r1)}∠${d1}°)`, "var(--cx-mint)"],
        ["Denominator z₂", `${fmtComplex(z2[0], z2[1])} (${fmt(r2)}∠${d2}°)`, "var(--cx-blue)"],
        ["Inverse 1/z₂", fmtComplex(inv[0], inv[1]), "var(--cx-violet)"],
        ["Quotient z₁/z₂", `${fmtComplex(quot[0], quot[1])} (|q|=${fmt(rq)})`, "var(--cx-amber)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Unit z₂ (1∠45°)", () => { z2 = [0.7, 0.7]; ctx.sfx.win(); render(); }, { className: "cx-btn-mint" }),
      ctx.btn("Divide by i", () => { z1 = [2, 1]; z2 = [0, 1]; ctx.sfx.chime(); render(); }, { className: "cx-btn-sky" }),
      ctx.btn("z₁ = z₂ (Ratio 1)", () => { z1 = [...z2]; ctx.sfx.win(); render(); }, { className: "cx-btn-amber" }),
    ]);

    render();
  }

  // 3.8: Rotating Triangle Similarities
  function mountTriangleSimilarities(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Spiral similarity mapping triangle ABC by complex multiplication w*z", "0 0 640 400");
    ctx.stage.append(svg);

    let w = [0.9, 0.8];
    const baseTri = [[0.5, 0.4], [1.8, 0.4], [1.0, 1.5]];
    const ox = 320, oy = 200, sc = 56;

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const wH = ctx.handle(handleLayer, ox + w[0] * sc, oy - w[1] * sc, {
      color: "var(--cx-amber)", r: 12, hitR: 25, label: "w", pulse: true,
      attrs: { "aria-label": "Drag complex multiplier w to rotate and scale the triangle" },
      onDrag: {
        onMove: (px, py) => {
          w = [clamp(Math.round(((px - ox) / sc) * 20) / 20, -1.6, 1.6), clamp(Math.round(((oy - py) / sc) * 20) / 20, -1.5, 1.5)];
          if (Math.hypot(w[0], w[1]) < 0.35) w = [0.35, 0.2];
          ctx.sfx.tone(240 + Math.hypot(w[0], w[1]) * 110, 0.04);
          render();
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      drawPlane(ctx, drawLayer, ox, oy, sc, 5, 3.2, { unitCircle: true });

      const mapped = baseTri.map((pt) => L.cMul(w, pt));
      const toStr = (pts) => pts.map(([x, y]) => `${clamp(ox + x * sc, 24, 616).toFixed(1)},${clamp(oy - y * sc, 24, 376).toFixed(1)}`).join(" ");

      ctx.shape(drawLayer, "polygon", { points: toStr(baseTri), fill: "var(--cx-mint-fill)", stroke: "var(--cx-mint)", "stroke-width": 2.5 });
      ctx.shape(drawLayer, "polygon", { points: toStr(mapped), fill: "var(--cx-amber-fill)", stroke: "var(--cx-amber)", "stroke-width": 3 });
      drawArrow(ctx, drawLayer, ox, oy, ox + w[0] * sc, oy - w[1] * sc, "var(--cx-amber)", 4);
      moveHandle(wH, ox + w[0] * sc, oy - w[1] * sc, "var(--cx-amber)");

      const scale = L.cAbs(w);
      const rot = Math.round(((L.cArg(w) * 180) / Math.PI + 360) % 360);
      setStatus(ctx, `Every side scales ×${fmt(scale)} & spins ${rot}° — angles stay identical!`, Math.abs(scale - 1) < 0.05 ? "good" : "");

      addReadout(ctx, [
        ["Multiplier w", fmtComplex(w[0], w[1]), "var(--cx-amber)"],
        ["Scale |w|", `× ${fmt(scale)} (Area ×${fmt(scale * scale)})`],
        ["Rotation θ", `${rot}°`],
        ["Similarity", "All angles preserved!"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Pure Spin ×i", () => { w = [0, 1]; ctx.sfx.win(); render(); }, { className: "cx-btn-mint" }),
      ctx.btn("45° × √2 (1+i)", () => { w = [1, 1]; ctx.sfx.chime(); render(); }, { className: "cx-btn-sky" }),
      ctx.btn("Half + 120°", () => { w = [-0.35, 0.6]; ctx.sfx.pop(); render(); }, { className: "cx-btn-violet" }),
    ]);

    render();
  }

  S.registerUnit("complex_numbers", "u3-polar-euler-roots", [
    {
      id: "polar-unit-circle",
      tier: "hs",
      icon: "🎯",
      title: "Polar r∠θ ↔ x + iy",
      prompt: "Measure the same point by crow-flight radius and angle or street blocks!",
      speech: {
        en: "Polar distance and angle describe the exact same spot as x across plus y up.",
        fr: "Le rayon et l’angle polaires décrivent exactement le même point que x horizontal et y vertical.",
        zh: "极坐标的距离和角度，与直角坐标的横纵步数描述的是同一个点。",
        yue: "極坐標嘅距離同角度，同直角坐標嘅橫直步數係講緊同一個點。",
      },
      biggerIdea: {
        summary: "You can tell a friend where buried treasure is in two ways: walk x steps east and y steps north, or turn θ degrees and walk r steps straight as a crow flies. Cosine and sine translate between the two maps.",
        formula: "z = x + iy = r(cos θ + i sin θ)\nr = √(x² + y²),   θ = atan2(y, x)",
        note: "On the unit circle r = 1, every complex number is purely a direction angle.",
      },
      mount: mountPolarUnitCircle,
    },
    {
      id: "de-moivre-powers",
      tier: "hs",
      icon: "🎡",
      title: "De Moivre's Theorem",
      prompt: "Drag z and step exponent n to watch (cos θ + i sin θ)ⁿ spin n times faster!",
      speech: {
        en: "Step exponent n! Raising a polar number to power n raises its length to n and multiplies its angle by n!",
        fr: "Fais varier l’exposant n ! Élever à la puissance n élève le rayon à n et multiplie l’angle par n !",
        zh: "调节指数 n！复数做 n 次幂时，长度变为 r 的 n 次方，角度直接乘以 n！",
        yue: "調校指數 n！複數做 n 次方嗰陣，長度變做 r 嘅 n 次方，角度直接乘以 n！",
      },
      biggerIdea: {
        summary: "Abraham de Moivre noticed that repeating multiplication n times multiplies the turning angle θ by n. That turns messy trig expansions for cos(nθ) and sin(nθ) into simple binomial powers!",
        formula: "[r(cos θ + i sin θ)]ⁿ = rⁿ(cos nθ + i sin nθ)",
        note: "For n = −1, De Moivre gives the reciprocal z⁻¹ = r⁻¹(cos θ − i sin θ).",
      },
      mount: mountDeMoivrePowers,
    },
    {
      id: "roots-of-unity",
      tier: "hs",
      icon: "🌸",
      title: "Roots of Unity (zⁿ = 1)",
      prompt: "Pick polygon sides n and hop around the unit circle back to 1!",
      speech: {
        en: "Pick how many corners around the circle, then watch powers of a root hop neatly back to 1!",
        fr: "Choisis le nombre de sommets du cercle et regarde les puissances rebondir jusqu’à 1 !",
        zh: "选好正多边形的边数，看看单位根的幂次怎样一跳一跳回到 1！",
        yue: "揀好正多邊形嘅邊數，睇下單位根嘅次方點樣一跳一跳返到去 1！",
      },
      biggerIdea: {
        summary: "Which numbers spin n equal steps around the circle and land squarely back on 1? They sit like petals of a regular n-sided flower evenly spaced around the unit circle!",
        formula: "ζ_k = e^(2πik / n),   k = 0, 1, …, n − 1\n(ζ_k)^n = e^(2πik) = 1",
        note: "A root ζ_k visits every vertex if and only if gcd(k, n) = 1 (a primitive nth root).",
      },
      mount: mountRootsOfUnity,
    },
    {
      id: "eulers-formula-spiral",
      tier: "hs",
      icon: "🐚",
      title: "Euler's Formula & Spirals",
      prompt: "Drag pole s = a + ib and scrub time t to bloom, orbit, or decay!",
      speech: {
        en: "Drag a and b in s equals a plus i b. Zero real part orbits the circle; negative spirals inward!",
        fr: "Fais glisser a et b dans s = a + ib. Si a vaut zéro, on tourne en cercle ; négatif, la spirale rentre !",
        zh: "拖动 s = a + ib。当实部 a 为 0 时绕单位圆旋转，a 小于 0 会向内螺旋衰减！",
        yue: "拖動 s = a + ib。當實部 a 等於 0 時會繞住單位圓轉，a 細過 0 會向內螺旋衰減！",
      },
      biggerIdea: {
        summary: "Euler discovered that imaginary growth turns straight-line exponential growth into smooth circular spinning! Adding a real part a lets the spinning arrow grow like a seashell spiral or gently settle down to rest.",
        formula: "e^((a + ib)t) = e^(at) (cos(bt) + i sin(bt))\nAt a = 0, t = π:  e^(iπ) + 1 = 0",
        note: "In differential equations and control theory, poles with Re(s) < 0 guarantee stability.",
      },
      mount: mountEulersSpiral,
    },
    {
      id: "polynomial-roots-argand",
      tier: "hs",
      icon: "⚖️",
      title: "Roots Collide & Split Off Axis",
      prompt: "Lift the parabola above the ground and watch real roots fly off vertically!",
      speech: {
        en: "Lift the parabola above zero and watch two real roots collide and split into complex conjugates!",
        fr: "Soulève la parabole au-dessus de zéro et vois les racines entrer en collision puis se séparer en conjugués !",
        zh: "把抛物线往上抬离横轴，看看两个实根怎样碰撞后垂直分裂成一对共轭复根！",
        yue: "將拋物線向上拉離橫軸，睇下兩個實根點樣相撞再垂直分裂成一對共軛複根！",
      },
      biggerIdea: {
        summary: "When a parabola dips below zero, it crosses the real line twice. Lift its bottom valley up until it just kisses zero: the two roots collide! Lift it higher, and the roots do not vanish—they jump off the real line as mirror twins.",
        formula: "z² + bz + c = (z − h)² + k = 0\nΔ = b² − 4c = −4k\nz = h ± √(−k)",
        note: "By the Fundamental Theorem of Algebra, every degree-n polynomial has n complex roots (counted with multiplicity).",
      },
      mount: mountPolynomialRoots,
    },
    {
      id: "phasor-wave-addition",
      tier: "hs",
      icon: "〰️",
      title: "Phasor Wave Addition",
      prompt: "Drag two rotating phasors to watch waves reinforce or cancel completely!",
      speech: {
        en: "Drag both phasor arrows! Adding waves at the same frequency is just adding complex arrows tip to tail!",
        fr: "Déplace les deux phaseurs ! Additionner des ondes de même fréquence revient à additionner leurs flèches complexes !",
        zh: "拖动两个相量箭头！同频率波的叠加，只需要把对应的复数箭头首尾相加！",
        yue: "拖動兩個相量箭嘴！同頻率波浪相加，只需要將對應嘅複數箭嘴頭尾相接！",
      },
      biggerIdea: {
        summary: "Instead of wrestling with messy cosine-plus-cosine trig identities, engineers freeze each wave as a single complex arrow (a phasor). Point two equal arrows opposite each other, and the waves cancel into silence!",
        formula: "A₁ cos(ωt+φ₁) + A₂ cos(ωt+φ₂) = Re[(A₁e^{iφ₁} + A₂e^{iφ₂})e^{iωt}]",
        note: "Noise-canceling headphones use exact 180° opposite-phase interference.",
      },
      mount: mountPhasorWaves,
    },
    {
      id: "complex-division-inversion",
      tier: "hs",
      icon: "🔄",
      title: "Complex Division & Inversion",
      prompt: "Drag z₁ and z₂ to see 1/z₂ flip across the unit circle and subtract angles!",
      speech: {
        en: "Drag the denominator arrow! Dividing subtracts angles and flips radius inside-out across the unit circle!",
        fr: "Déplace le dénominateur ! Diviser soustrait les angles et inverse le rayon par rapport au cercle unité !",
        zh: "拖动分母 z₂！复数除法会让长度相除、角度相减，倒数还会把点沿单位圆内外翻转！",
        yue: "拖動分母 z₂！複數除法會令長度相除、角度相減，倒數仲會將點沿單位圓內外反轉！",
      },
      biggerIdea: {
        summary: "How do you divide by a + bi? Multiply top and bottom by the conjugate a − bi so the denominator becomes the real length squared |z₂|². Geometrically, z₁/z₂ shrinks lengths by 1/|z₂| and turns backward by θ₂.",
        formula: "z₁ / z₂ = (z₁ · z̄₂) / |z₂|² = (r₁/r₂) ∠(θ₁ − θ₂)",
        note: "Notice that 1/z lies outside the unit circle whenever z lies inside, and vice versa.",
      },
      mount: mountDivisionInversion,
    },
    {
      id: "rotating-triangle-similarities",
      tier: "hs",
      icon: "📐",
      title: "Rotating Triangle Similarities",
      prompt: "Drag multiplier w to spin and scale an entire triangle without warping any angle!",
      speech: {
        en: "Drag w to spin and stretch the whole triangle at once! Every corner angle stays perfectly unchanged!",
        fr: "Déplace w pour faire pivoter et agrandir tout le triangle en gardant exactement les mêmes angles !",
        zh: "拖动乘子 w 整体旋转并缩放三角形！三角形的所有内角都会保持一模一样！",
        yue: "拖動乘數 w 一齊旋轉同縮放成個三角形！所有角度都會保持完全一樣！",
      },
      biggerIdea: {
        summary: "Multiplying every point in a figure by a single complex number w = r∠θ rotates the entire shape by θ and scales every side by r. That creates a clean spiral similarity—preserving every angle and shape!",
        formula: "T(z) = w·z   (|T(z₁)−T(z₂)| = |w|·|z₁−z₂|)",
        note: "This makes complex numbers the cleanest toolkit for Euclidean similarity proofs.",
      },
      mount: mountTriangleSimilarities,
    },
  ]);
})();
