/* Unit 4 · Unit Circle, Conics & Isometries (High School) */
(() => {
  const S = window.StemStudio;
  const G = window.GeoLab;
  const GR = window.StemEngines?.graph;
  const GE = window.StemEngines?.geometry;
  const C = window.StemEngines?.common;
  if (!S || !G) return;
  const { clamp, wrapCtx, moveHandle, addReadout, ctrlRow, polyStr, fmt, safeDiv } = G;

  // 4.1 Unit Circle & Trig Waves (HS)
  function mountUnitCircleTrig(ctx) {
    const svg = ctx.svg("Unit circle and live sine cosine wave projections", "0 0 640 400");
    ctx.stage.append(svg);

    const drawLayer = ctx.shape(svg, "g", {});
    const handlesLayer = ctx.shape(svg, "g", {});

    const cx = 160, cy = 200, R = 108;
    const wx0 = 315, ww = 285, wh = 108;
    let theta = Math.PI / 4;
    let showWave = "both";

    const hAngle = ctx.handle(handlesLayer, cx + R * Math.cos(theta), cy - R * Math.sin(theta), {
      color: "#0f6e56",
      r: 12,
      label: "θ",
      pulse: true,
      onDrag: (px, py) => {
        theta = Math.atan2(cy - py, px - cx);
        if (theta < 0) theta += Math.PI * 2;
        render();
      },
    });

    function render() {
      drawLayer.replaceChildren();
      const cosT = Math.cos(theta);
      const sinT = Math.sin(theta);
      const px = cx + R * cosT;
      const py = cy - R * sinT;

      // Unit circle axes & circle
      ctx.shape(drawLayer, "line", { x1: cx - R - 20, y1: cy, x2: cx + R + 20, y2: cy, stroke: "var(--line-strong)", "stroke-width": 1.6 });
      ctx.shape(drawLayer, "line", { x1: cx, y1: cy - R - 20, x2: cx, y2: cy + R + 20, stroke: "var(--line-strong)", "stroke-width": 1.6 });
      ctx.shape(drawLayer, "circle", { cx, cy, r: R, fill: "var(--surface-low)", stroke: "var(--ink)", "stroke-width": 2.4 });

      // cos & sin legs
      ctx.shape(drawLayer, "line", { x1: cx, y1: cy, x2: px, y2: cy, stroke: "#0284c7", "stroke-width": 4 });
      ctx.shape(drawLayer, "line", { x1: px, y1: cy, x2: px, y2: py, stroke: "#dc5434", "stroke-width": 4 });
      ctx.shape(drawLayer, "line", { x1: cx, y1: cy, x2: px, y2: py, stroke: "#0f6e56", "stroke-width": 2.4 });

      // Wave box
      ctx.shape(drawLayer, "rect", { x: wx0, y: cy - wh - 18, width: ww, height: wh * 2 + 36, rx: 12, fill: "var(--surface-low)", stroke: "var(--line)" });
      ctx.shape(drawLayer, "line", { x1: wx0, y1: cy, x2: wx0 + ww, y2: cy, stroke: "var(--line-strong)", "stroke-width": 1.4 });

      const sampleWave = (fn, col) => {
        const pts = [];
        for (let i = 0; i <= 72; i++) {
          const a = (i / 72) * Math.PI * 2;
          pts.push(`${(wx0 + (a / (Math.PI * 2)) * ww).toFixed(1)},${(cy - fn(a) * wh * 0.88).toFixed(1)}`);
        }
        ctx.shape(drawLayer, "polyline", { points: pts.join(" "), fill: "none", stroke: col, "stroke-width": 2.6 });
      };
      if (showWave === "sin" || showWave === "both") sampleWave(Math.sin, "#dc5434");
      if (showWave === "cos" || showWave === "both") sampleWave(Math.cos, "#0284c7");

      const wx = wx0 + (theta / (Math.PI * 2)) * ww;
      ctx.shape(drawLayer, "line", { x1: wx, y1: cy - wh - 8, x2: wx, y2: cy + wh + 8, stroke: "#0f6e56", "stroke-width": 1.6, "stroke-dasharray": "4 3" });
      ctx.shape(drawLayer, "circle", { cx: wx, cy: cy - sinT * wh * 0.88, r: 5, fill: "#dc5434" });
      ctx.shape(drawLayer, "circle", { cx: wx, cy: cy - cosT * wh * 0.88, r: 5, fill: "#0284c7" });

      moveHandle(hAngle, px, py);
      const deg = (theta * 180) / Math.PI;
      const tanVal = Math.abs(cosT) < 0.03 ? "±∞" : fmt(sinT / cosT, 2);

      ctx.status(`θ = ${deg.toFixed(0)}°: cos²θ + sin²θ = ${(cosT * cosT + sinT * sinT).toFixed(3)} = 1!`, "good");
      addReadout(ctx, [
        ["Angle θ", `${deg.toFixed(1)}° (${theta.toFixed(2)} rad)`],
        ["cos θ (blue)", fmt(cosT, 3)],
        ["sin θ (coral)", fmt(sinT, 3)],
        ["tan θ", tanVal],
      ]);
    }

    ctrlRow(ctx, [
      ctx.chipGroup([{ value: "both", label: "sin & cos" }, { value: "sin", label: "sin θ" }, { value: "cos", label: "cos θ" }], showWave, (v) => {
        showWave = v;
        render();
      }),
    ]);
    ctrlRow(ctx, [
      ctx.btn("30° (π/6)", () => { theta = Math.PI / 6; ctx.sfx.pop(); render(); }, { className: "geo-btn-mint" }),
      ctx.btn("45° (π/4)", () => { theta = Math.PI / 4; ctx.sfx.pop(); render(); }, { className: "geo-btn-sky" }),
      ctx.btn("120° (2π/3)", () => { theta = (2 * Math.PI) / 3; ctx.sfx.pop(); render(); }, { className: "geo-btn-amber" }),
    ]);

    render();
  }

  // 4.2 Ellipse Foci & Whispering Gallery (HS)
  function mountConicEllipseFoci(ctx) {
    const svg = ctx.svg("Ellipse foci, constant sum PF1 + PF2 = 2a, and optical reflection", "0 0 640 400");
    ctx.stage.append(svg);

    const drawLayer = ctx.shape(svg, "g", {});
    const handlesLayer = ctx.shape(svg, "g", {});

    const cx = 320, cy = 200;
    let cFocus = 115;
    const aSemi = 180;
    let angle = 0.72;

    const hF = ctx.handle(handlesLayer, cx + cFocus, cy, {
      color: "#d97706",
      r: 12,
      label: "F₂",
      onDrag: (px) => { cFocus = clamp(Math.abs(px - cx), 10, aSemi - 18); render(); },
    });
    const hP = ctx.handle(handlesLayer, 0, 0, {
      color: "#0f6e56",
      r: 13,
      label: "P",
      pulse: true,
      onDrag: (px, py) => { angle = Math.atan2(py - cy, px - cx); render(); },
    });

    function render() {
      drawLayer.replaceChildren();
      const bSemi = Math.sqrt(Math.max(100, aSemi * aSemi - cFocus * cFocus));
      const F1 = [cx - cFocus, cy];
      const F2 = [cx + cFocus, cy];
      const P = [cx + aSemi * Math.cos(angle), cy + bSemi * Math.sin(angle)];

      ctx.shape(drawLayer, "ellipse", { cx, cy, rx: aSemi, ry: bSemi, fill: "var(--geo-svg-green-fill)", "fill-opacity": 0.42, stroke: "#0f6e56", "stroke-width": 3 });
      ctx.shape(drawLayer, "line", { x1: F1[0], y1: F1[1], x2: P[0], y2: P[1], stroke: "#d97706", "stroke-width": 2.6 });
      ctx.shape(drawLayer, "line", { x1: F2[0], y1: F2[1], x2: P[0], y2: P[1], stroke: "#0284c7", "stroke-width": 2.6 });

      // Tangent line at P
      const tx = -aSemi * Math.sin(angle);
      const ty = bSemi * Math.cos(angle);
      const tLen = Math.hypot(tx, ty) || 1;
      const ux = (tx / tLen) * 65, uy = (ty / tLen) * 65;
      ctx.shape(drawLayer, "line", { x1: P[0] - ux, y1: P[1] - uy, x2: P[0] + ux, y2: P[1] + uy, stroke: "#6d28d9", "stroke-width": 2, "stroke-dasharray": "4 3" });

      ctx.shape(drawLayer, "circle", { cx: F1[0], cy: F1[1], r: 7, fill: "var(--geo-svg-amber)" });
      ctx.shape(drawLayer, "text", { x: F1[0], y: F1[1] + 22, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--geo-svg-amber)" }, "F₁");

      moveHandle(hF, F2[0], F2[1]);
      moveHandle(hP, P[0], P[1]);

      const d1 = Math.hypot(P[0] - F1[0], P[1] - F1[1]) / 60;
      const d2 = Math.hypot(P[0] - F2[0], P[1] - F2[1]) / 60;
      const e = cFocus / aSemi;

      ctx.status(`Every ray from F₁ bounces right into F₂, and PF₁ + PF₂ = ${(d1 + d2).toFixed(2)} = 2a!`, "good");
      addReadout(ctx, [
        ["PF₁ + PF₂", `${d1.toFixed(2)} + ${d2.toFixed(2)} = ${(d1 + d2).toFixed(2)}`],
        ["Major Axis 2a", (2 * aSemi / 60).toFixed(2), "var(--success)"],
        ["Eccentricity e = c/a", e.toFixed(3)],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Circle (e → 0)", () => { cFocus = 10; ctx.sfx.pop(); render(); }, { className: "geo-btn-sky" }),
      ctx.btn("Stretched (e = 0.8)", () => { cFocus = aSemi * 0.8; ctx.sfx.pop(); render(); }, { className: "geo-btn-amber" }),
    ]);

    render();
  }

  // 4.3 Parabola & Hyperbola Conics via StemEngines.graph (HS)
  function mountConicParabolaHyperbola(ctx) {
    let mode = "parabola";
    const wb = GR.create(ctx, {
      ariaLabel: "Parabola and hyperbola conic sections explorer",
      domain: [-5, 5],
      range: [-3.5, 3.5],
      handles: [
        { id: "p", x: 1.4, y: 1.2, label: "p", color: "var(--coral, #DC5434)", pulse: true },
        { id: "probe", x: 2.2, y: 1.5, label: "P", color: "var(--accent)", snapY: (x, st) => {
          const p = Math.max(0.4, Math.abs(st.handles.p.x) + 0.5);
          if (mode === "parabola") return (x * x) / (4 * (p * 0.6));
          const a = Math.max(0.6, Math.min(2.5, p));
          const b = 1.4;
          return b * Math.sqrt(Math.max(0, (x * x) / (a * a) - 1));
        }},
      ],
      fns: [
        {
          color: "var(--accent)",
          fn: (x, st) => {
            const p = Math.max(0.4, Math.abs(st.handles.p.x) + 0.5);
            if (mode === "parabola") return (x * x) / (4 * (p * 0.6));
            const a = Math.max(0.6, Math.min(2.5, p));
            const b = 1.4;
            const under = (x * x) / (a * a) - 1;
            return under >= 0 ? b * Math.sqrt(under) : NaN;
          },
        },
        {
          color: "var(--accent)",
          fn: (x, st) => {
            if (mode === "parabola") return NaN;
            const p = Math.max(0.4, Math.abs(st.handles.p.x) + 0.5);
            const a = Math.max(0.6, Math.min(2.5, p));
            const b = 1.4;
            const under = (x * x) / (a * a) - 1;
            return under >= 0 ? -b * Math.sqrt(under) : NaN;
          },
        },
      ],
      onDraw: ({ overlayLayer, map, state }) => {
        const pRaw = Math.max(0.4, Math.abs(state.handles.p.x) + 0.5);
        const P = state.handles.probe;
        if (mode === "parabola") {
          const f = pRaw * 0.6;
          const fx = map.toSvgX(0), fy = map.toSvgY(f);
          const dirY = map.toSvgY(-f);
          C.svgEl(ctx, overlayLayer, "line", { x1: map.rect.x, y1: dirY, x2: map.rect.x + map.rect.w, y2: dirY, stroke: "var(--sky, #0284C7)", "stroke-width": 2, "stroke-dasharray": "6 4" });
          C.svgEl(ctx, overlayLayer, "circle", { cx: fx, cy: fy, r: 5.5, fill: "var(--coral, #DC5434)" });
          const px = map.toSvgX(P.x), py = map.toSvgY(P.y);
          C.svgEl(ctx, overlayLayer, "line", { x1: fx, y1: fy, x2: px, y2: py, stroke: "var(--yellow, #E5A018)", "stroke-width": 2 });
          C.svgEl(ctx, overlayLayer, "line", { x1: px, y1: py, x2: px, y2: dirY, stroke: "var(--sky, #0284C7)", "stroke-width": 2 });
        } else {
          const a = Math.max(0.6, Math.min(2.5, pRaw));
          const b = 1.4;
          const c = Math.hypot(a, b);
          const fx1 = map.toSvgX(-c), fx2 = map.toSvgX(c), fy = map.toSvgY(0);
          C.svgEl(ctx, overlayLayer, "circle", { cx: fx1, cy: fy, r: 5.5, fill: "var(--coral, #DC5434)" });
          C.svgEl(ctx, overlayLayer, "circle", { cx: fx2, cy: fy, r: 5.5, fill: "var(--coral, #DC5434)" });
          const px = map.toSvgX(P.x), py = map.toSvgY(P.y);
          C.svgEl(ctx, overlayLayer, "line", { x1: fx1, y1: fy, x2: px, y2: py, stroke: "var(--yellow, #E5A018)", "stroke-width": 2 });
          C.svgEl(ctx, overlayLayer, "line", { x1: fx2, y1: fy, x2: px, y2: py, stroke: "var(--sky, #0284C7)", "stroke-width": 2 });
        }
      },
      onEval: (state) => {
        const pRaw = Math.max(0.4, Math.abs(state.handles.p.x) + 0.5);
        const P = state.handles.probe;
        if (mode === "parabola") {
          const f = pRaw * 0.6;
          const dF = Math.hypot(P.x, P.y - f);
          const dL = Math.abs(P.y + f);
          return {
            status: `🌟 Parabola (e = 1): distance to focus PF = ${fmt(dF, 2)} equals distance to directrix = ${fmt(dL, 2)}!`,
            tone: "good",
            readout: [
              ["Focal length f", fmt(f, 2)],
              ["PF to Focus", fmt(dF, 2)],
              ["P to Directrix", fmt(dL, 2)],
              ["Eccentricity e", "1.00"],
            ],
          };
        }
        const a = Math.max(0.6, Math.min(2.5, pRaw));
        const b = 1.4;
        const c = Math.hypot(a, b);
        const d1 = Math.hypot(P.x + c, P.y);
        const d2 = Math.hypot(P.x - c, P.y);
        return {
          status: `🌟 Hyperbola (e = ${fmt(c / a, 2)} > 1): |PF₁ − PF₂| = ${fmt(Math.abs(d1 - d2), 2)} = 2a!`,
          tone: "good",
          readout: [
            ["|PF₁ − PF₂|", fmt(Math.abs(d1 - d2), 2)],
            ["2a", fmt(2 * a, 2), "var(--success)"],
            ["Eccentricity c/a", fmt(c / a, 2)],
          ],
        };
      },
    });

    ctrlRow(ctx, [
      ctx.chipGroup([{ value: "parabola", label: "Parabola (e=1)" }, { value: "hyperbola", label: "Hyperbola (e>1)" }], mode, (v) => {
        mode = v;
        wb.render();
      }),
    ]);
  }

  // 4.4 Slicing a Double Cone (Dandelin Eccentricity) (HS)
  function mountDandelinSpheres(ctx) {
    const svg = ctx.svg("Tilt a cutting plane across a double cone to slice Circle, Ellipse, Parabola, and Hyperbola", "0 0 640 400");
    ctx.stage.append(svg);

    const drawLayer = ctx.shape(svg, "g", {});
    const handlesLayer = ctx.shape(svg, "g", {});

    const cx = 230, cy = 200;
    const coneHalfDeg = 32;
    let planeDeg = 16;

    const hPlane = ctx.handle(handlesLayer, 360, 150, {
      color: "#d97706",
      r: 13,
      label: "∠",
      pulse: true,
      onDrag: (px, py) => {
        planeDeg = clamp(Math.round((-Math.atan2(py - cy, Math.max(20, px - cx)) * 180) / Math.PI), 0, 82);
        render();
      },
    });

    function render() {
      drawLayer.replaceChildren();
      const alpha = (coneHalfDeg * Math.PI) / 180;
      const beta = (planeDeg * Math.PI) / 180;
      const H = 148;
      const W = H * Math.tan(alpha);

      // Upper and lower cones
      ctx.shape(drawLayer, "polygon", { points: `${cx},${cy} ${cx - W},${cy - H} ${cx + W},${cy - H}`, fill: "var(--geo-svg-blue-fill)", stroke: "var(--geo-svg-blue)", "stroke-width": 2.4 });
      ctx.shape(drawLayer, "polygon", { points: `${cx},${cy} ${cx - W},${cy + H} ${cx + W},${cy + H}`, fill: "var(--geo-svg-blue-fill)", stroke: "var(--geo-svg-blue)", "stroke-width": 2.4 });

      // Cutting plane through (cx, cy + 56)
      const py0 = cy + 62;
      const dx = 145 * Math.cos(beta);
      const dy = 145 * Math.sin(beta);
      ctx.shape(drawLayer, "line", { x1: cx - dx, y1: py0 + dy, x2: cx + dx, y2: py0 - dy, stroke: "#d97706", "stroke-width": 4, "stroke-linecap": "round" });

      // Right-hand cross-section preview
      ctx.shape(drawLayer, "rect", { x: 392, y: 48, width: 212, height: 304, rx: 14, fill: "var(--surface-low)", stroke: "var(--line)" });
      const e = Math.sin(beta) / Math.cos(alpha); // sin(planeTilt) / sin(90 - alpha)
      const rx = 478, ry = 200;
      let kind = "Ellipse";
      if (planeDeg < 2) {
        kind = "Circle (e = 0)";
        ctx.shape(drawLayer, "circle", { cx: 498, cy: ry, r: 58, fill: "var(--geo-svg-green-fill)", stroke: "#0f6e56", "stroke-width": 3 });
      } else if (Math.abs(planeDeg - (90 - coneHalfDeg)) < 4) {
        kind = "Parabola (e = 1)";
        ctx.shape(drawLayer, "path", { d: `M 442 120 Q 498 320 554 120`, fill: "none", stroke: "#0f6e56", "stroke-width": 3.5 });
      } else if (planeDeg < 90 - coneHalfDeg) {
        kind = "Ellipse (0 < e < 1)";
        const stretch = clamp(1 / Math.sqrt(Math.max(0.15, 1 - e * e)), 1, 1.8);
        ctx.shape(drawLayer, "ellipse", { cx: 498, cy: ry, rx: 48, ry: 48 * stretch, fill: "var(--geo-svg-amber-fill)", stroke: "#d97706", "stroke-width": 3 });
      } else {
        kind = "Hyperbola (e > 1)";
        ctx.shape(drawLayer, "path", { d: `M 454 96 Q 498 184 542 96`, fill: "none", stroke: "#6d28d9", "stroke-width": 3.5 });
        ctx.shape(drawLayer, "path", { d: `M 454 304 Q 498 216 542 304`, fill: "none", stroke: "#6d28d9", "stroke-width": 3.5 });
      }
      ctx.shape(drawLayer, "text", { x: 498, y: 76, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800 }, kind);

      moveHandle(hPlane, clamp(cx + 125 * Math.cos(beta), 240, 380), clamp(py0 - 125 * Math.sin(beta), 44, 356));

      ctx.status(`Plane tilt ${planeDeg}° slices a ${kind}!`, "good");
      addReadout(ctx, [
        ["Conic Section", kind],
        ["Plane Tilt β", `${planeDeg}°`],
        ["Cone Slope (90°−α)", `${90 - coneHalfDeg}°`],
        ["Eccentricity e", e.toFixed(2)],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Circle (0°)", () => { planeDeg = 0; ctx.sfx.pop(); render(); }, { className: "geo-btn-mint" }),
      ctx.btn("Ellipse (25°)", () => { planeDeg = 25; ctx.sfx.pop(); render(); }, { className: "geo-btn-amber" }),
      ctx.btn("Parabola (58°)", () => { planeDeg = 58; ctx.sfx.win(); render(); }, { className: "geo-btn-sky" }),
      ctx.btn("Hyperbola (76°)", () => { planeDeg = 76; ctx.sfx.pop(); render(); }, { className: "geo-btn-violet" }),
    ]);

    render();
  }

  // 4.5 Isometries & Glide Reflections (HS)
  function mountIsometriesGlide(ctx) {
    const svg = ctx.svg("Reflect across one or two mirror lines to create rotations and translations", "0 0 640 400");
    ctx.stage.append(svg);

    const drawLayer = ctx.shape(svg, "g", {});
    const handlesLayer = ctx.shape(svg, "g", {});

    let mirror2Deg = 35;
    let twoMirrors = true;
    let flagPt = [195, 225];

    const hFlag = ctx.handle(handlesLayer, flagPt[0], flagPt[1], {
      color: "#0f6e56",
      r: 12,
      label: "F",
      pulse: true,
      onDrag: (px, py) => { flagPt = [clamp(px, 60, 310), clamp(py, 70, 330)]; render(); },
    });
    const hMirror = ctx.handle(handlesLayer, 480, 120, {
      color: "#6d28d9",
      r: 12,
      label: "m₂",
      onDrag: (px, py) => { mirror2Deg = clamp(Math.round((Math.atan2(200 - py, px - 320) * 180) / Math.PI), 0, 80); render(); },
    });

    function reflectLine(pt, cx, cy, angDeg) {
      const a = (angDeg * Math.PI) / 180;
      const dx = pt[0] - cx, dy = pt[1] - cy;
      const c2 = Math.cos(2 * a), s2 = Math.sin(2 * a);
      return [cx + dx * c2 + dy * s2, cy + dx * s2 - dy * c2];
    }

    function flagShape(p) {
      return [[p[0], p[1] + 24], [p[0], p[1] - 24], [p[0] + 34, p[1] - 12], [p[0], p[1]]];
    }

    function render() {
      drawLayer.replaceChildren();
      const cx = 320, cy = 200;
      // Mirror 1: vertical x = 320
      ctx.shape(drawLayer, "line", { x1: cx, y1: 30, x2: cx, y2: 370, stroke: "var(--geo-svg-blue)", "stroke-width": 2.6, "stroke-dasharray": "6 4" });
      ctx.shape(drawLayer, "text", { x: cx + 8, y: 46, "font-size": 12, "font-weight": 800, fill: "var(--geo-svg-blue)" }, "m₁");

      const base = flagShape(flagPt);
      const r1 = base.map((pt) => [2 * cx - pt[0], pt[1]]);
      ctx.shape(drawLayer, "polygon", { points: polyStr(base), fill: "#0f6e56", "fill-opacity": 0.72, stroke: "#064e3b", "stroke-width": 2.2 });
      ctx.shape(drawLayer, "polygon", { points: polyStr(r1), fill: "#f59e0b", "fill-opacity": 0.72, stroke: "#92400e", "stroke-width": 2.2 });

      if (twoMirrors) {
        hMirror.style.display = "";
        const mRad = ((90 - mirror2Deg) * Math.PI) / 180;
        const dx = 180 * Math.cos(mRad), dy = 180 * Math.sin(mRad);
        ctx.shape(drawLayer, "line", { x1: cx - dx, y1: cy + dy, x2: cx + dx, y2: cy - dy, stroke: "#6d28d9", "stroke-width": 2.6, "stroke-dasharray": "6 4" });
        const r2 = r1.map((pt) => reflectLine(pt, cx, cy, 90 - mirror2Deg));
        ctx.shape(drawLayer, "polygon", { points: polyStr(r2), fill: "#6d28d9", "fill-opacity": 0.72, stroke: "#4c1d95", "stroke-width": 2.2 });
        moveHandle(hMirror, cx + 140 * Math.cos(mRad), cy - 140 * Math.sin(mRad));
      } else {
        hMirror.style.display = "none";
      }

      moveHandle(hFlag, flagPt[0], flagPt[1]);

      ctx.status(
        twoMirrors
          ? `🌟 Two mirrors at ${mirror2Deg}° compose into a pure ${2 * mirror2Deg}° rotation (orientation restored)!`
          : "Single mirror reverses handedness (orientation flipped).",
        twoMirrors ? "good" : "",
      );
      addReadout(ctx, [
        ["Mirrors Active", twoMirrors ? "2 (m₁ then m₂)" : "1 (m₁ only)"],
        ["Net Isometry", twoMirrors ? `Rotation by ${2 * mirror2Deg}°` : "Reflection"],
        ["Orientation", twoMirrors ? "Preserved (+1)" : "Reversed (−1)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Toggle 2nd Mirror m₂", (e) => {
        twoMirrors = !twoMirrors;
        e.currentTarget.setAttribute("aria-pressed", String(twoMirrors));
        ctx.sfx.pop();
        render();
      }, { pressed: twoMirrors, className: "geo-btn-violet" }),
      ctx.btn("45° → 90° Turn", () => { twoMirrors = true; mirror2Deg = 45; ctx.sfx.win(); render(); }, { className: "geo-btn-mint" }),
    ]);

    render();
  }

  // 4.6 Homothety & Negative Scaling (HS)
  function mountHomothetySimilarity(ctx) {
    const svg = ctx.svg("Homothety dilation center O and positive or negative scale factor k", "0 0 640 400");
    ctx.stage.append(svg);

    const drawLayer = ctx.shape(svg, "g", {});
    const handlesLayer = ctx.shape(svg, "g", {});

    let O = [270, 200];
    let k = 1.6;
    const baseTri = [[335, 165], [390, 225], [320, 240]];

    const hO = ctx.handle(handlesLayer, O[0], O[1], {
      color: "#d97706",
      r: 12,
      label: "O",
      onDrag: (px, py) => { O = [clamp(px, 120, 480), clamp(py, 90, 310)]; render(); },
    });
    const hK = ctx.handle(handlesLayer, 320 + k * 80, 356, {
      color: "#0f6e56",
      r: 12,
      label: "k",
      pulse: true,
      onDrag: (px) => { k = clamp(Math.round(((px - 320) / 80) * 10) / 10, -2.0, 2.2); render(); },
    });

    function render() {
      drawLayer.replaceChildren();
      const scaled = baseTri.map(([x, y]) => [O[0] + k * (x - O[0]), O[1] + k * (y - O[1])]);

      // Projection rays
      baseTri.forEach((p, i) => {
        const q = scaled[i];
        ctx.shape(drawLayer, "line", {
          x1: clamp(O[0] - (p[0] - O[0]) * 2.2, 20, 620),
          y1: clamp(O[1] - (p[1] - O[1]) * 2.2, 20, 380),
          x2: clamp(O[0] + (p[0] - O[0]) * 2.4, 20, 620),
          y2: clamp(O[1] + (p[1] - O[1]) * 2.4, 20, 380),
          stroke: "var(--line-strong)",
          "stroke-width": 1.3,
          "stroke-dasharray": "4 4",
        });
        ctx.shape(drawLayer, "circle", { cx: clamp(q[0], 18, 622), cy: clamp(q[1], 18, 382), r: 4.5, fill: "#6d28d9" });
      });

      ctx.shape(drawLayer, "polygon", { points: polyStr(baseTri), fill: "var(--geo-svg-blue-fill)", stroke: "#0284c7", "stroke-width": 2.6 });
      ctx.shape(drawLayer, "polygon", { points: polyStr(scaled), fill: "var(--geo-svg-green-fill)", "fill-opacity": 0.55, stroke: k < 0 ? "#dc5434" : "#0f6e56", "stroke-width": 3 });

      // Scale track
      ctx.shape(drawLayer, "line", { x1: 160, y1: 356, x2: 496, y2: 356, stroke: "var(--line-strong)", "stroke-width": 5, "stroke-linecap": "round" });
      ctx.shape(drawLayer, "circle", { cx: 320, cy: 356, r: 4, fill: "var(--muted)" });
      moveHandle(hO, O[0], O[1]);
      moveHandle(hK, 320 + k * 80, 356);

      ctx.status(
        k < 0 ? `Negative k = ${k.toFixed(1)} flips the image through O!` : Math.abs(k) < 0.05 ? "At k = 0 the triangle collapses to O!" : `Scale k = ${k.toFixed(1)} multiplies side lengths by ${Math.abs(k).toFixed(1)} and area by ${(k * k).toFixed(2)}!`,
        Math.abs(k) > 0.05 ? "good" : "warn",
      );
      addReadout(ctx, [
        ["Scale Factor k", k.toFixed(2)],
        ["Side Ratio", `${Math.abs(k).toFixed(2)}×`],
        ["Area Ratio k²", `${(k * k).toFixed(2)}×`],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("k = 2.0", () => { k = 2.0; ctx.sfx.pop(); render(); }, { className: "geo-btn-mint" }),
      ctx.btn("k = −1.0 (Flip)", () => { k = -1.0; ctx.sfx.whoosh(); render(); }, { className: "geo-btn-amber" }),
      ctx.btn("k = 0.5", () => { k = 0.5; ctx.sfx.pop(); render(); }, { className: "geo-btn-sky" }),
    ]);

    render();
  }

  // 4.7 Feuerbach Nine-Point Circle (HS)
  function mountNinePointCircle(ctx) {
    let showAllNine = true;
    GE.create(ctx, {
      mode: "euclidean",
      ariaLabel: "Feuerbach nine-point circle of a triangle",
      points: [
        { id: "A", x: 165, y: 310, label: "A", color: "#0f6e56" },
        { id: "B", x: 490, y: 310, label: "B", color: "#0284c7" },
        { id: "C", x: 280, y: 86, label: "C", color: "#d97706" },
      ],
      showCenters: { centroid: false, circumcenter: true, orthocenter: true, incenter: false, euler: true },
      onDraw: ({ geomLayer, overlayLayer, state }) => {
        const [A, B, Cpt] = state.points;
        const c = GE.triangleCenters(A, B, Cpt);
        if (c.collinear) return;
        const O = c.circumcenter;
        const H = c.orthocenter;
        const N = { x: (O.x + H.x) * 0.5, y: (O.y + H.y) * 0.5 };
        const r9 = c.circumradius * 0.5;
        if (r9 < 2 || r9 > 600) return;

        C.svgEl(ctx, geomLayer, "circle", { cx: C.fmt(N.x, 1), cy: C.fmt(N.y, 1), r: C.fmt(r9, 1), fill: "var(--geo-svg-green-fill)", "fill-opacity": 0.28, stroke: "#0f6e56", "stroke-width": 2.8 });
        C.svgEl(ctx, overlayLayer, "circle", { cx: C.fmt(N.x, 1), cy: C.fmt(N.y, 1), r: 5, fill: "#0f6e56" });

        if (showAllNine) {
          const mid = (p, q) => ({ x: (p.x + q.x) * 0.5, y: (p.y + q.y) * 0.5 });
          const foot = (P, p1, p2) => {
            const dx = p2.x - p1.x, dy = p2.y - p1.y;
            const u = safeDiv((P.x - p1.x) * dx + (P.y - p1.y) * dy, dx * dx + dy * dy, 0.5);
            return { x: p1.x + u * dx, y: p1.y + u * dy };
          };
          const nine = [
            mid(A, B), mid(B, Cpt), mid(Cpt, A),
            foot(A, B, Cpt), foot(B, A, Cpt), foot(Cpt, A, B),
            mid(A, H), mid(B, H), mid(Cpt, H),
          ];
          for (const pt of nine) {
            C.svgEl(ctx, overlayLayer, "circle", { cx: C.fmt(pt.x, 1), cy: C.fmt(pt.y, 1), r: 4.5, fill: "#d97706", stroke: "#ffffff", "stroke-width": 1.3 });
          }
        }
      },
      onEval: ({ centers }) => {
        if (centers.collinear) return { status: "⚠️ Collinear triangle — drag a vertex off the line!", tone: "warn", readout: [["R / 2", "∞"]] };
        return {
          status: "🌟 All 9 gold dots (3 midpoints, 3 altitude feet, 3 Euler midpoints) ride one green circle of radius R/2!",
          tone: "good",
          readout: [
            ["Circumradius R", `${fmt(centers.circumradius, 1)} px`],
            ["9-Point Radius R/2", `${fmt(centers.circumradius * 0.5, 1)} px`, "var(--success)"],
            ["Center N", "Midpoint of O & H"],
          ],
        };
      },
    });
  }

  // 4.8 Miquel Point & Complete Quadrilateral (HS)
  function mountSpiralSimilarityMiquel(ctx) {
    const svg = ctx.svg("Miquel's four circumcircles concurring at the Miquel point M", "0 0 640 400");
    ctx.stage.append(svg);

    const clipUrl = G.makeClip(ctx, svg, "miquel-clip", "rect", { x: 8, y: 8, width: 624, height: 384, rx: 12 });
    const drawLayer = ctx.shape(svg, "g", { "clip-path": clipUrl });
    const handlesLayer = ctx.shape(svg, "g", {});

    let A = [150, 295], B = [490, 295], Cpt = [265, 110];
    let tD = 0.55;

    const hC = ctx.handle(handlesLayer, Cpt[0], Cpt[1], { color: "#0f6e56", r: 12, label: "C", onDrag: (px, py) => { Cpt = [clamp(px, 160, 480), clamp(py, 72, 220)]; render(); } });
    const hD = ctx.handle(handlesLayer, 320, 210, { color: "#d97706", r: 12, label: "D", pulse: true, onDrag: (px) => { tD = clamp((px - A[0]) / (B[0] - A[0]), 0.25, 0.78); render(); } });

    function lineHit(p1, p2, p3, p4) {
      const den = (p1[0] - p2[0]) * (p3[1] - p4[1]) - (p1[1] - p2[1]) * (p3[0] - p4[0]);
      if (Math.abs(den) < 1e-4) return null;
      const t = ((p1[0] - p3[0]) * (p3[1] - p4[1]) - (p1[1] - p3[1]) * (p3[0] - p4[0])) / den;
      return [p1[0] + t * (p2[0] - p1[0]), p1[1] + t * (p2[1] - p1[1])];
    }

    function render() {
      drawLayer.replaceChildren();
      // Construct complete quadrilateral via 4 lines: AB, AC, BC, and transversal D-E
      const D = [A[0] + tD * (B[0] - A[0]), A[1]];
      const E = [Cpt[0] + (1 - tD * 0.65) * (B[0] - Cpt[0]), Cpt[1] + (1 - tD * 0.65) * (B[1] - Cpt[1])];
      const F = lineHit(D, E, A, Cpt) || [210, 200];

      ctx.shape(drawLayer, "polygon", { points: polyStr([A, B, Cpt]), fill: "var(--geo-svg-cream-fill)", stroke: "var(--ink)", "stroke-width": 2.4 });
      ctx.shape(drawLayer, "line", { x1: F[0] - (E[0] - F[0]) * 0.35, y1: F[1] - (E[1] - F[1]) * 0.35, x2: D[0] + (D[0] - E[0]) * 0.2, y2: D[1] + (D[1] - E[1]) * 0.2, stroke: "#d97706", "stroke-width": 2.4 });

      const tris = [
        [[A, D, F], "#0f6e56"],
        [[B, D, E], "#0284c7"],
        [[Cpt, E, F], "#6d28d9"],
        [[A, B, Cpt], "#d97706"],
      ];
      const circles = [];
      for (const [pts, col] of tris) {
        const res = GE.triangleCenters({ x: pts[0][0], y: pts[0][1] }, { x: pts[1][0], y: pts[1][1] }, { x: pts[2][0], y: pts[2][1] });
        if (!res.collinear && res.circumradius < 450) {
          ctx.shape(drawLayer, "circle", { cx: res.circumcenter.x, cy: res.circumcenter.y, r: res.circumradius, fill: "none", stroke: col, "stroke-width": 1.8, "stroke-dasharray": "5 4", opacity: 0.78 });
          circles.push(res);
        }
      }

      if (circles.length >= 2) {
        const hits = GE.circleCircleIntersections(circles[0].circumcenter, circles[0].circumradius, circles[1].circumcenter, circles[1].circumradius);
        const miquel = hits.find((h) => Math.hypot(h.x - D[0], h.y - D[1]) > 8) || hits[0];
        if (miquel) {
          ctx.shape(drawLayer, "circle", { cx: clamp(miquel.x, 18, 622), cy: clamp(miquel.y, 18, 382), r: 7, fill: "#dc5434", stroke: "#ffffff", "stroke-width": 2 });
          C.callout(ctx, drawLayer, miquel.x + 18, miquel.y - 16, "Miquel M", { fontSize: 11, stroke: "#dc5434" });
        }
      }

      moveHandle(hC, Cpt[0], Cpt[1]);
      moveHandle(hD, D[0], D[1]);

      ctx.status("🌟 All 4 triangle circumcircles always pass through one single Miquel Point M!", "good");
      addReadout(ctx, [
        ["Triangles Formed", "4 (ABC, ADF, BDE, CEF)"],
        ["Circles Drawn", `${circles.length} / 4`],
        ["Concurrency", "All 4 meet at M!"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Reset Quad", () => { Cpt = [265, 110]; tD = 0.55; ctx.sfx.whoosh(); render(); }),
    ]);

    render();
  }

  S.registerUnit("geometry", "u4-trig-conics-transforms", [
    {
      id: "unit-circle-trig",
      tier: "hs",
      icon: "🎡",
      title: "Unit Circle & Trig Waves",
      prompt: "Spin angle θ on the circle and watch cos θ, sin θ, and tan θ grow live!",
      speech: {
        en: "Spin the handle around the unit circle and watch sine and cosine waves unroll in real time!",
        fr: "Fais tourner l'angle sur le cercle trigonométrique et regarde les ondes sinus et cosinus se dérouler !",
        zh: "沿着单位圆转动角度，看看正弦和余弦波浪怎样实时展开！",
        yue: "沿住單位圓轉動角度，睇下正弦同餘弦波浪點樣即時展開！",
      },
      biggerIdea: {
        summary: "On a circle of radius 1, horizontal shadow is cos θ and vertical height is sin θ. By Pythagoras, their squares always add to 1² = 1, and spinning around the circle traces smooth periodic waves!",
        formula: "cos²θ + sin²θ = 1   ·   tan θ = sin θ / cos θ",
        note: "Try 30°, 45°, and 120° to compare exact values.",
      },
      mount: (ctx) => mountUnitCircleTrig(wrapCtx(ctx)),
    },
    {
      id: "conic-ellipse-foci",
      tier: "hs",
      icon: "🪐",
      title: "Ellipse Foci & Whispering Gallery",
      prompt: "Drag foci F₁, F₂ and point P — PF₁ + PF₂ stays locked and rays bounce to F₂!",
      speech: {
        en: "Slide point P around the ellipse — the total string length to both foci never changes!",
        fr: "Fais glisser P sur l'ellipse : la somme des distances aux deux foyers reste constante !",
        zh: "沿椭圆拖动点 P，它到两个焦点的距离之和永远固定不变！",
        yue: "沿橢圓拉動點 P，佢到兩個焦點嘅距離之和永遠固定不變！",
      },
      biggerIdea: {
        summary: "Pin a loose string at two foci F₁ and F₂ and pull it taut with a pencil P: you draw an ellipse! Better yet, sound or light leaving F₁ reflects at equal angles straight into F₂ — creating whispering galleries!",
        formula: "PF₁ + PF₂ = 2a   ·   e = c / a < 1",
        note: "Pull F₂ toward the center to watch eccentricity e shrink toward a circle.",
      },
      mount: (ctx) => mountConicEllipseFoci(wrapCtx(ctx)),
    },
    {
      id: "conic-parabola-hyperbola",
      tier: "hs",
      icon: "🔭",
      title: "Parabola & Hyperbola Conics",
      prompt: "Switch between Parabola (e=1) and Hyperbola (e>1) and drag point P along the curve!",
      speech: {
        en: "Explore how parabolas balance distance to a focus and line, while hyperbolas lock the difference to two foci!",
        fr: "Découvre la parabole entre foyer et directrice, et l'hyperbole qui fixe la différence des distances !",
        zh: "探索抛物线到焦点和准线等距，而双曲线锁定到两焦点距离之差！",
        yue: "探索拋物線到焦點同準線等距，而雙曲線鎖定到兩焦點距離之差！",
      },
      biggerIdea: {
        summary: "Eccentricity e classifies every conic: e < 1 gives closed ellipses, e = 1 balances distances to a focus and directrix (parabola), and e > 1 breaks into two unbounded hyperbola branches!",
        formula: "Parabola: PF = d(P, L)  ·  Hyperbola: |PF₁ − PF₂| = 2a",
        note: "Drag handle p to widen or tighten the focal opening.",
      },
      mount: (ctx) => mountConicParabolaHyperbola(wrapCtx(ctx)),
    },
    {
      id: "dandelin-spheres",
      tier: "hs",
      icon: "🍦",
      title: "Slicing a Double Cone",
      prompt: "Tilt the slicing plane through the cone to transform Circle → Ellipse → Parabola → Hyperbola!",
      speech: {
        en: "Tilt the cutting plane through the double cone to slice out every conic section!",
        fr: "Incline le plan de coupe à travers le cône pour obtenir cercle, ellipse, parabole et hyperbole !",
        zh: "倾斜切割双圆锥的平面，一次切出圆、椭圆、抛物线和双曲线！",
        yue: "傾斜切割雙圓錐嘅平面，一次切出圓、橢圓、拋物線同雙曲線！",
      },
      biggerIdea: {
        summary: "Two millennia ago Apollonius saw that circles, ellipses, parabolas, and hyperbolas are all just flat slices of one double cone! Crossing the cone's slope angle flips the slice from closed loops to open hyperbola branches.",
        formula: "e = sin β / cos α",
        note: "Compare β = 0°, 25°, 58°, and 76°.",
      },
      mount: (ctx) => mountDandelinSpheres(wrapCtx(ctx)),
    },
    {
      id: "isometries-glide",
      tier: "hs",
      icon: "👣",
      title: "Isometries & Glide Reflections",
      prompt: "Bounce a shape across one or two mirrors — two mirrors create rotation or translation!",
      speech: {
        en: "Flip a flag across one mirror, then add a second mirror to see two flips turn into a smooth rotation!",
        fr: "Reflète le drapeau dans un miroir, puis ajoute un deuxième miroir pour créer une rotation !",
        zh: "把小旗子反射两次，你会发现两次镜像合成了一个纯粹的旋转！",
        yue: "將小旗反射兩次，你會發現兩次鏡像合並成一個純粹嘅旋轉！",
      },
      biggerIdea: {
        summary: "Reflections reverse handedness (left glove ↔ right glove). Composing two reflections across intersecting mirrors reverses twice — returning a positive rotation of twice the angle between the mirrors!",
        formula: "R_m₂ ∘ R_m₁ = Rotation by 2∠m₁m₂",
        note: "Drag m₂ to 45° to build an exact 90° quarter-turn.",
      },
      mount: (ctx) => mountIsometriesGlide(wrapCtx(ctx)),
    },
    {
      id: "homothety-similarity",
      tier: "hs",
      icon: "🔍",
      title: "Homothety & Negative Scaling",
      prompt: "Drag center O and zoom scale k past zero to flip the shape upside down!",
      speech: {
        en: "Slide the scale handle k past zero to shrink the triangle to a point and invert it!",
        fr: "Fais glisser le facteur k sous zéro pour retourner le triangle de l'autre côté du centre O !",
        zh: "把缩放比例 k 拖过零点，看看三角形怎样穿过中心 O 倒立翻转！",
        yue: "將縮放比例 k 拉過零點，睇下三角形點樣穿過中心 O 倒轉！",
      },
      biggerIdea: {
        summary: "A homothety scales every vector from center O by factor k: P′ = O + k(P − O). Side lengths multiply by |k|, area multiplies by k², and negative k flips the figure through O by 180°.",
        formula: "P′ = O + k(P − O)   ·   Area′ = k² · Area",
        note: "Move center O anywhere on stage while keeping k fixed.",
      },
      mount: (ctx) => mountHomothetySimilarity(wrapCtx(ctx)),
    },
    {
      id: "nine-point-circle",
      tier: "hs",
      icon: "⭕",
      title: "Feuerbach Nine-Point Circle",
      prompt: "Drag A, B, C and spot all 9 magic points riding one circle of radius R/2!",
      speech: {
        en: "Drag any corner — nine special triangle points always lie on one circle half the size of the circumcircle!",
        fr: "Déplace un sommet : neuf points remarquables restent toujours sur le cercle d'Euler de rayon R/2 !",
        zh: "拖动三角形的角，九个特殊点永远稳稳落在半径为外接圆一半的九点圆上！",
        yue: "拉動三角形嘅角，九個特別點永遠穩穩落喺半徑係外接圓一半嘅九點圓上面！",
      },
      biggerIdea: {
        summary: "Take the 3 side midpoints, 3 altitude feet, and 3 midpoints between corners and orthocenter H: Karl Feuerbach proved all nine lie on one circle centered midway between O and H, with radius R/2!",
        formula: "N = (O + H)/2   ·   r₉ = R / 2",
        note: "Notice N rides straight along the coral Euler line!",
      },
      mount: (ctx) => mountNinePointCircle(wrapCtx(ctx)),
    },
    {
      id: "spiral-similarity-miquel",
      tier: "hs",
      icon: "🐚",
      title: "Miquel Point & Spiral Sim.",
      prompt: "Drag the four lines of a complete quadrilateral — all 4 circumcircles meet at M!",
      speech: {
        en: "Four crossing lines form four triangles — and all four circumcircles meet at one magical Miquel point!",
        fr: "Quatre droites forment quatre triangles dont les quatre cercles circonscrits passent par un unique point de Miquel !",
        zh: "四条直线围出四个三角形，它们的外接圆竟然神奇地交于同一个密克尔点！",
        yue: "四條直線圍出四個三角形，佢哋嘅外接圓竟然神奇地交於同一個密克爾點！",
      },
      biggerIdea: {
        summary: "Any four general lines in the plane define four triangles. Auguste Miquel proved in 1838 that the four circumcircles of those triangles ALWAYS concur at one point M — the center of spiral similarities pairing the lines!",
        formula: "∩₄ Circumcircles(△ᵢ) = {M}",
        note: "Drag D along AB or move C to test any complete quadrilateral.",
      },
      mount: (ctx) => mountSpiralSimilarityMiquel(wrapCtx(ctx)),
    },
  ]);
})();
