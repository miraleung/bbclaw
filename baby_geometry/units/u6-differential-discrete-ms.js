/* Unit 6 · Differential & Discrete Geometry (Master's) */
(() => {
  const S = window.StemStudio;
  const G = window.GeoLab;
  const C = window.StemEngines?.common;
  if (!S || !G) return;
  const { clamp, wrapCtx, moveHandle, addReadout, ctrlRow, polyStr, fmt, safeDiv } = G;

  // 6.1 Monte Carlo π Dartboard (preserved)
  function mountMonteCarloPi(ctx) {
    const svg = ctx.svg("Toss darts at a unit square and quarter circle to estimate π", "0 0 640 400");
    ctx.stage.append(svg);

    const bx = 42, by = 44, bSize = 258, pxPlot = 342, pyPlot = 44, pwPlot = 264, phPlot = 258;
    const MAX_DOTS = 300, MAX_HIST = 160;
    let total = 0, inside = 0, dots = [], history = [], lastSprayTs = 0;

    const boardLayer = ctx.shape(svg, "g", {});
    const dotsLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const chartLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const hitRect = ctx.shape(svg, "rect", { x: bx, y: by, width: bSize, height: bSize, fill: "transparent", style: "cursor: crosshair" });

    function recordHistory() {
      history.push([total, (4 * inside) / total]);
      if (history.length > MAX_HIST) {
        const compacted = [];
        for (let i = 0; i < history.length; i += 2) compacted.push(history[i]);
        if (compacted[compacted.length - 1] !== history[history.length - 1]) compacted.push(history[history.length - 1]);
        history = compacted;
      }
    }

    function tossOne(u, v, skipHistory = false) {
      const isIn = u * u + v * v <= 1;
      total++;
      if (isIn) inside++;
      dots.push({ u, v, isIn });
      if (dots.length > MAX_DOTS) dots.shift();
      if (!skipHistory && (total <= 120 || total % Math.max(1, Math.floor(total / 120)) === 0)) recordHistory();
    }

    function tossMany(count) {
      const step = count > 20 ? Math.max(1, Math.floor(count / 25)) : 1;
      for (let i = 0; i < count; i++) tossOne(Math.random(), Math.random(), count > 20 && i % step !== 0 && i !== count - 1);
      recordHistory();
      ctx.sfx[count >= 100 ? "chime" : "pop"]();
      render();
    }

    function tossAtPointer(px, py) {
      tossOne(clamp((px - bx) / bSize, 0, 1), clamp((by + bSize - py) / bSize, 0, 1));
      render();
    }

    ctx.drag(hitRect, {
      onStart: (px, py) => { ctx.sfx.pop(); tossAtPointer(px, py); },
      onMove: (px, py) => {
        const now = performance.now();
        if (now - lastSprayTs < 24) return;
        lastSprayTs = now;
        tossAtPointer(px, py);
      },
    });

    function render() {
      boardLayer.replaceChildren();
      dotsLayer.replaceChildren();
      chartLayer.replaceChildren();

      ctx.shape(boardLayer, "rect", { x: bx, y: by, width: bSize, height: bSize, rx: 6, fill: "var(--geo-svg-square-fill)", stroke: "var(--ink)", "stroke-width": 2.4 });
      ctx.shape(boardLayer, "path", { d: `M ${bx} ${by + bSize} L ${bx} ${by} A ${bSize} ${bSize} 0 0 1 ${bx + bSize} ${by + bSize} Z`, fill: "var(--geo-svg-green-fill)", "fill-opacity": 0.75, stroke: "var(--geo-svg-green)", "stroke-width": 2.5 });
      ctx.shape(boardLayer, "text", { x: bx + bSize / 2, y: by - 12, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--ink)" }, "Tap or drag here to toss darts!");
      ctx.shape(boardLayer, "text", { x: bx + 12, y: by + bSize - 12, "font-size": 12, "font-weight": 800, fill: "var(--geo-svg-green)" }, "r = 1  (Area = π/4)");

      for (const d of dots) {
        ctx.shape(dotsLayer, "circle", { cx: (bx + d.u * bSize).toFixed(1), cy: (by + bSize - d.v * bSize).toFixed(1), r: 2.8, fill: d.isIn ? "var(--geo-svg-green)" : "var(--geo-svg-red)", opacity: 0.86 });
      }

      ctx.shape(chartLayer, "rect", { x: pxPlot, y: pyPlot, width: pwPlot, height: phPlot, rx: 12, fill: "var(--surface-low)", stroke: "var(--line)" });
      ctx.shape(chartLayer, "text", { x: pxPlot + pwPlot / 2, y: pyPlot - 12, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--ink)" }, "Convergence of 4·N_in / N → π");

      const mapY = (val) => pyPlot + phPlot - ((clamp(val, 2.0, 4.2) - 2.0) / 2.2) * phPlot;
      const yPi = mapY(Math.PI);
      ctx.shape(chartLayer, "line", { x1: pxPlot + 8, y1: yPi, x2: pxPlot + pwPlot - 8, y2: yPi, stroke: "var(--geo-svg-blue)", "stroke-width": 2, "stroke-dasharray": "5 4" });
      ctx.shape(chartLayer, "text", { x: pxPlot + pwPlot - 12, y: yPi - 7, "text-anchor": "end", "font-size": 11.5, "font-weight": 800, fill: "var(--geo-svg-blue)" }, "π ≈ 3.14159");

      if (history.length >= 2) {
        const maxN = Math.max(1, total);
        ctx.shape(chartLayer, "polyline", {
          points: history.map(([nVal, est]) => `${(pxPlot + 10 + (nVal / maxN) * (pwPlot - 20)).toFixed(1)},${mapY(est).toFixed(1)}`).join(" "),
          fill: "none",
          stroke: "var(--geo-svg-violet)",
          "stroke-width": 2.4,
          "stroke-linejoin": "round",
        });
      }

      const estPi = total > 0 ? (4 * inside) / total : null;
      const err = estPi !== null ? Math.abs(estPi - Math.PI) : null;
      ctx.shape(chartLayer, "rect", { x: 42, y: 332, width: 564, height: 34, rx: 12, fill: "var(--surface-low)", stroke: "var(--line)" });
      if (total > 0) {
        ctx.shape(chartLayer, "rect", { x: 42, y: 332, width: clamp((inside / total) * 564, 6, 564), height: 34, rx: 12, fill: "var(--geo-svg-green-fill)", "fill-opacity": 0.72 });
        const targetX = 42 + (Math.PI / 4) * 564;
        ctx.shape(chartLayer, "line", { x1: targetX, y1: 326, x2: targetX, y2: 372, stroke: "var(--geo-svg-blue)", "stroke-width": 2.5 });
      }
      ctx.shape(chartLayer, "text", { x: 324, y: 354, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--ink)" }, total > 0 ? `Hit Fraction: ${(inside / total).toFixed(4)}  (Exact Quarter Circle π/4 ≈ 0.7854)` : "Toss darts to compare inside-circle hits to π / 4 ≈ 0.7854");

      ctx.status(
        total === 0 ? "Tap the square or press +10 / +100 to start tossing darts!" : `After ${total.toLocaleString()} darts: π̂ = ${estPi.toFixed(5)} (error ${err.toFixed(5)})`,
        err !== null && err < 0.05 && total >= 100 ? "good" : "",
      );
      addReadout(ctx, [
        ["Inside / Total", `${inside.toLocaleString()} / ${total.toLocaleString()}`],
        ["Estimate 4·N_in/N", estPi !== null ? estPi.toFixed(5) : "—", err !== null && err < 0.05 ? "var(--success)" : undefined],
        ["Error |π̂ − π|", err !== null ? err.toFixed(5) : "—"],
        ["DOM Dot Pool", `${dots.length} / ${MAX_DOTS} cap`],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("🎯 +1", () => tossMany(1), { className: "geo-btn-mint" }),
      ctx.btn("+10", () => tossMany(10), { className: "geo-btn-sky" }),
      ctx.btn("+100", () => tossMany(100), { className: "geo-btn-amber" }),
    ]);
    ctrlRow(ctx, [
      ctx.btn("+1,000 Darts", () => tossMany(1000), { className: "geo-btn-violet" }),
      ctx.btn("↺ Clear", () => { total = 0; inside = 0; dots = []; history = []; ctx.sfx.whoosh(); render(); }, { variant: "danger" }),
    ]);

    render();
  }

  // 6.2 Spherical Gauss-Bonnet (preserved)
  function mountSphericalGaussBonnet(ctx) {
    const svg = ctx.svg("Spherical triangle and Gauss-Bonnet excess on a globe", "0 0 640 400");
    ctx.stage.append(svg);

    const drawLayer = ctx.shape(svg, "g", {});
    const handlesLayer = ctx.shape(svg, "g", {});
    const cx = 320, cy = 200, R = 148;
    let verts = [[0.0, 0.92, 0.39], [-0.68, -0.25, 0.69], [0.68, -0.25, 0.69]];

    const norm = ([x, y, z]) => { const m = Math.hypot(x, y, z) || 1; return [x / m, y / m, z / m]; };
    const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    const cross3 = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    const toPx = ([x, y]) => [cx + x * R, cy - y * R];
    const fromPx = (px, py) => {
      let x = (px - cx) / R, y = (cy - py) / R;
      const r2 = x * x + y * y;
      if (r2 > 0.94) { const s = Math.sqrt(0.94 / r2); x *= s; y *= s; }
      return [x, y, Math.sqrt(Math.max(0.06, 1 - x * x - y * y))];
    };

    function slerpArc(u, v, steps = 20) {
      const omega = Math.acos(clamp(dot(u, v), -1, 1));
      const pts = [];
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        let p;
        if (omega < 0.001) p = norm([u[0] + (v[0] - u[0]) * t, u[1] + (v[1] - u[1]) * t, u[2] + (v[2] - u[2]) * t]);
        else {
          const s0 = Math.sin((1 - t) * omega) / Math.sin(omega);
          const s1 = Math.sin(t * omega) / Math.sin(omega);
          p = [u[0] * s0 + v[0] * s1, u[1] * s0 + v[1] * s1, u[2] * s0 + v[2] * s1];
        }
        pts.push(toPx(p));
      }
      return pts;
    }

    const dihedralAngle = (vCenter, v1, v2) => Math.acos(clamp(dot(norm(cross3(vCenter, v1)), norm(cross3(vCenter, v2))), -1, 1));

    const hVerts = ["A", "B", "C"].map((lbl, i) =>
      ctx.handle(handlesLayer, 0, 0, { color: "#b45309", r: 12, label: lbl, pulse: i === 0, onDrag: (x, y) => { verts[i] = fromPx(x, y); render(); } }),
    );

    function render() {
      drawLayer.replaceChildren();
      ctx.shape(drawLayer, "circle", { cx, cy, r: R, fill: "var(--geo-svg-blue-fill)", stroke: "#0284c7", "stroke-width": 3 });
      ctx.shape(drawLayer, "ellipse", { cx, cy, rx: R, ry: R * 0.28, fill: "none", stroke: "#0284c7", "stroke-width": 1.4, "stroke-dasharray": "5 5", opacity: 0.45 });
      ctx.shape(drawLayer, "ellipse", { cx, cy, rx: R * 0.32, ry: R, fill: "none", stroke: "#0284c7", "stroke-width": 1.4, "stroke-dasharray": "5 5", opacity: 0.45 });

      const polyPts = [...slerpArc(verts[0], verts[1]), ...slerpArc(verts[1], verts[2]).slice(1), ...slerpArc(verts[2], verts[0]).slice(1)];
      ctx.shape(drawLayer, "polygon", { points: polyPts.map((p) => p.map((v) => v.toFixed(1)).join(",")).join(" "), fill: "#fbbf24", "fill-opacity": 0.48, stroke: "#b45309", "stroke-width": 3.5, "stroke-linejoin": "round" });

      const aA = dihedralAngle(verts[0], verts[1], verts[2]);
      const aB = dihedralAngle(verts[1], verts[2], verts[0]);
      const aC = dihedralAngle(verts[2], verts[0], verts[1]);
      const sumDeg = ((aA + aB + aC) * 180) / Math.PI;
      const excessDeg = sumDeg - 180;
      const areaFrac = (aA + aB + aC - Math.PI) / (4 * Math.PI);

      verts.forEach((v, i) => moveHandle(hVerts[i], ...toPx(v)));

      ctx.status(`Curved space adds extra angle: α+β+γ = ${sumDeg.toFixed(1)}° (> 180°)!`, "good");
      addReadout(ctx, [
        ["Angle Sum", `${sumDeg.toFixed(1)}°`],
        ["Spherical Excess E", `+${excessDeg.toFixed(1)}°`],
        ["Sphere Area Share", `${(areaFrac * 100).toFixed(1)}%`],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Triple-90° Octant", () => { verts = [[0, 0.99, 0.14], [-0.7, -0.05, 0.71], [0.7, -0.05, 0.71]]; ctx.sfx.win(); render(); }, { className: "geo-btn-amber" }),
      ctx.btn("Tiny Flat Triangle", () => { verts = [[0, 0.25, 0.968], [-0.14, 0.0, 0.99], [0.14, 0.0, 0.99]]; ctx.sfx.pop(); render(); }),
    ]);

    render();
  }

  // 6.3 Parallel Transport Holonomy (preserved)
  function mountParallelTransport(ctx) {
    const svg = ctx.svg("Parallel transport holonomy around a spherical loop", "0 0 640 400");
    ctx.stage.append(svg);

    const drawLayer = ctx.shape(svg, "g", {});
    const handlesLayer = ctx.shape(svg, "g", {});
    const cx = 320, cy = 200, R = 148;
    let sweepDeg = 90, prog = 0, animId = 0;
    ctx.onCleanup(() => animId && cancelAnimationFrame(animId));

    const project = ([x, , z]) => [cx + x * R, cy - z * R];
    const spherePoint = (lat, lon) => [Math.cos(lat) * Math.sin(lon), Math.cos(lat) * Math.cos(lon), Math.sin(lat)];

    const hSweep = ctx.handle(handlesLayer, 0, 0, { color: "#0f6e56", r: 12, label: "Δλ", pulse: true, onDrag: (px) => { sweepDeg = clamp(Math.round(((px - cx) / R) * 160), 20, 150); render(); } });
    const hProg = ctx.handle(handlesLayer, 150, 370, { color: "#dc5434", r: 12, label: "→", onDrag: (px) => { if (animId) cancelAnimationFrame(animId); animId = 0; prog = clamp((px - 150) / 340, 0, 1); render(); } });

    function render() {
      drawLayer.replaceChildren();
      ctx.shape(drawLayer, "circle", { cx, cy, r: R, fill: "var(--geo-svg-cream-fill)", stroke: "#6d28d9", "stroke-width": 3 });
      ctx.shape(drawLayer, "ellipse", { cx, cy, rx: R, ry: R * 0.24, fill: "none", stroke: "#6d28d9", "stroke-width": 1.4, "stroke-dasharray": "5 5", opacity: 0.45 });

      const sweep = (sweepDeg * Math.PI) / 180;
      const pts = [];
      const lon0 = -sweep / 2, lon1 = sweep / 2;
      for (let i = 0; i <= 14; i++) pts.push(project(spherePoint((1 - i / 14) * (Math.PI / 2), lon0)));
      for (let i = 1; i <= 14; i++) pts.push(project(spherePoint(0, lon0 + (i / 14) * sweep)));
      for (let i = 1; i <= 14; i++) pts.push(project(spherePoint((i / 14) * (Math.PI / 2), lon1)));

      ctx.shape(drawLayer, "polygon", { points: pts.map((p) => p.map((v) => v.toFixed(1)).join(",")).join(" "), fill: "#d4f3e5", "fill-opacity": 0.65, stroke: "#0f6e56", "stroke-width": 3 });

      const idx = Math.min(pts.length - 1, Math.floor(prog * (pts.length - 1)));
      const pos = pts[idx];
      const legProgress = clamp((prog - 0.33) / 0.34, 0, 1);
      const arrowAngDeg = legProgress * sweepDeg;
      const rad = ((arrowAngDeg - 90) * Math.PI) / 180;
      const ax2 = pos[0] + 34 * Math.cos(rad), ay2 = pos[1] + 34 * Math.sin(rad);

      ctx.shape(drawLayer, "line", { x1: pos[0], y1: pos[1], x2: ax2, y2: ay2, stroke: "#dc5434", "stroke-width": 4.5, "stroke-linecap": "round" });
      ctx.shape(drawLayer, "circle", { cx: ax2, cy: ay2, r: 5.5, fill: "#dc5434" });
      ctx.shape(drawLayer, "line", { x1: 150, y1: 370, x2: 490, y2: 370, stroke: "var(--line-strong)", "stroke-width": 6, "stroke-linecap": "round" });

      moveHandle(hSweep, ...project(spherePoint(0, lon1)));
      moveHandle(hProg, 150 + prog * 340, 370);

      ctx.status(prog > 0.96 ? `🌟 Returned home rotated by ${sweepDeg}° — curvature turned the arrow!` : "Slide → to walk the arrow without twisting it locally.", prog > 0.96 ? "good" : "");
      addReadout(ctx, [
        ["Loop Sweep Δλ", `${sweepDeg}°`],
        ["Holonomy Turn", `${arrowAngDeg.toFixed(1)}°`],
        ["Loop Progress", `${Math.round(prog * 100)}%`],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("▶ Walk Full Loop", () => {
        if (animId) cancelAnimationFrame(animId);
        prog = 0;
        const t0 = performance.now();
        const step = (now) => {
          prog = clamp((now - t0) / 2400, 0, 1);
          render();
          if (prog < 1) animId = requestAnimationFrame(step);
          else { animId = 0; ctx.sfx.win(); }
        };
        animId = requestAnimationFrame(step);
      }, { className: "geo-btn-mint" }),
      ctx.btn("↺ Reset", () => { if (animId) cancelAnimationFrame(animId); animId = 0; prog = 0; ctx.sfx.whoosh(); render(); }),
    ]);

    render();
  }

  // 6.4 Frenet Frame & Osculating Circle (NEW MS)
  function mountCurvatureOsculating(ctx) {
    const svg = ctx.svg("Parametric curve Frenet frame T, N and osculating kissing circle", "0 0 640 400");
    ctx.stage.append(svg);

    const drawLayer = ctx.shape(svg, "g", {});
    const handlesLayer = ctx.shape(svg, "g", {});
    const cx = 320, cy = 200;

    let shape = "ellipse";
    let t = 0.7;

    function curvePt(u) {
      if (shape === "ellipse") return [cx + 185 * Math.cos(u), cy + 105 * Math.sin(u)];
      if (shape === "lissajous") return [cx + 185 * Math.sin(u), cy + 122 * Math.sin(2 * u)];
      return [cx + 150 * Math.cos(u) + 45 * Math.cos(2 * u), cy + 130 * Math.sin(u) - 35 * Math.sin(2 * u)];
    }

    function derivatives(u) {
      const h = 1e-3;
      const p0 = curvePt(u - h), pm = curvePt(u), p1 = curvePt(u + h);
      const dx = (p1[0] - p0[0]) / (2 * h), dy = (p1[1] - p0[1]) / (2 * h);
      const ddx = (p1[0] - 2 * pm[0] + p0[0]) / (h * h), ddy = (p1[1] - 2 * pm[1] + p0[1]) / (h * h);
      const speed = Math.hypot(dx, dy) || 1;
      const cross = dx * ddy - dy * ddx;
      const kappaPx = Math.abs(cross) / Math.pow(speed, 3);
      const sign = cross >= 0 ? 1 : -1;
      const T = [dx / speed, dy / speed];
      const N = [-T[1] * sign, T[0] * sign];
      return { p: pm, T, N, kappaPx };
    }

    const hT = ctx.handle(handlesLayer, 450, 200, {
      color: "#d97706",
      r: 12,
      label: "t",
      pulse: true,
      onDrag: (px, py) => {
        t = Math.atan2(py - cy, px - cx);
        if (t < 0) t += Math.PI * 2;
        render();
      },
    });

    function render() {
      drawLayer.replaceChildren();
      const pts = [];
      for (let i = 0; i <= 140; i++) pts.push(curvePt((i / 140) * Math.PI * 2));
      ctx.shape(drawLayer, "polygon", { points: polyStr(pts), fill: "none", stroke: "#0f6e56", "stroke-width": 3.4 });

      const { p, T, N, kappaPx } = derivatives(t);
      const Rpx = kappaPx > 1e-4 ? clamp(1 / kappaPx, 10, 420) : 420;
      const oc = [p[0] + N[0] * Rpx, p[1] + N[1] * Rpx];

      if (Rpx < 260) {
        ctx.shape(drawLayer, "circle", { cx: oc[0], cy: oc[1], r: Rpx, fill: "var(--geo-svg-blue-fill)", "fill-opacity": 0.25, stroke: "#0284c7", "stroke-width": 2, "stroke-dasharray": "5 4" });
        ctx.shape(drawLayer, "line", { x1: p[0], y1: p[1], x2: oc[0], y2: oc[1], stroke: "#0284c7", "stroke-width": 1.6 });
        ctx.shape(drawLayer, "circle", { cx: oc[0], cy: oc[1], r: 4.5, fill: "#0284c7" });
      }

      // Frenet T and N vectors
      ctx.shape(drawLayer, "line", { x1: p[0], y1: p[1], x2: p[0] + T[0] * 48, y2: p[1] + T[1] * 48, stroke: "#dc5434", "stroke-width": 3.2, "stroke-linecap": "round" });
      ctx.shape(drawLayer, "line", { x1: p[0], y1: p[1], x2: p[0] + N[0] * 48, y2: p[1] + N[1] * 48, stroke: "#6d28d9", "stroke-width": 3.2, "stroke-linecap": "round" });

      moveHandle(hT, clamp(p[0], 30, 610), clamp(p[1], 30, 370));

      const kUnit = kappaPx * 100;
      ctx.status(`Sharp turns have big curvature κ = ${kUnit.toFixed(2)} and a tiny kissing circle R = ${(Rpx / 100).toFixed(2)}!`, "good");
      addReadout(ctx, [
        ["Curvature κ", `${kUnit.toFixed(2)} / u`],
        ["Osculating R = 1/κ", `${(Rpx / 100).toFixed(2)} u`],
        ["Frenet Vectors", "T (coral) ⟂ N (purple)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.chipGroup([{ value: "ellipse", label: "Ellipse" }, { value: "lissajous", label: "Figure-8" }, { value: "bean", label: "Kidney Loop" }], shape, (v) => { shape = v; render(); }),
    ]);

    render();
  }

  // 6.5 Evolutes & Coffee-Cup Caustics (NEW MS)
  function mountEvoluteCaustics(ctx) {
    const svg = ctx.svg("Reflect parallel light rays inside a circle cup to reveal the nephroid caustic", "0 0 640 400");
    ctx.stage.append(svg);

    const drawLayer = ctx.shape(svg, "g", {});
    const handlesLayer = ctx.shape(svg, "g", {});
    const cx = 320, cy = 200, R = 148;
    let rayCount = 24;
    let lightDeg = 0;

    const hLight = ctx.handle(handlesLayer, cx - R - 30, cy, {
      color: "#d97706",
      r: 13,
      label: "☀",
      pulse: true,
      onDrag: (px, py) => { lightDeg = Math.round((Math.atan2(py - cy, px - cx) * 180) / Math.PI); render(); },
    });

    function render() {
      drawLayer.replaceChildren();
      ctx.shape(drawLayer, "circle", { cx, cy, r: R, fill: "var(--surface-low)", stroke: "var(--ink)", "stroke-width": 3 });

      const baseAng = (lightDeg * Math.PI) / 180;
      const cosB = Math.cos(baseAng), sinB = Math.sin(baseAng);

      for (let i = 1; i < rayCount; i++) {
        const yOff = ((i / rayCount) * 2 - 1) * 0.94;
        const xHit = Math.sqrt(Math.max(0, 1 - yOff * yOff));
        // Incoming ray from left in local rotated coords
        const pStart = [cx + (-1.2 * cosB - yOff * sinB) * R, cy + (-1.2 * sinB + yOff * cosB) * R];
        const pHit = [cx + (xHit * cosB - yOff * sinB) * R, cy + (xHit * sinB + yOff * cosB) * R];
        // Normal at pHit is (xHit, yOff); reflect (-1, 0) -> (1 - 2*xHit^2, -2*xHit*yOff)
        const rx = 1 - 2 * xHit * xHit;
        const ry = -2 * xHit * yOff;
        // Extend reflected ray across chord back to circle
        const tExit = Math.max(0.1, -2 * (xHit * rx + yOff * ry));
        const ex = xHit + tExit * rx;
        const ey = yOff + tExit * ry;
        const pExit = [cx + (ex * cosB - ey * sinB) * R, cy + (ex * sinB + ey * cosB) * R];

        ctx.shape(drawLayer, "line", { x1: clamp(pStart[0], 24, 616), y1: clamp(pStart[1], 24, 376), x2: pHit[0], y2: pHit[1], stroke: "#fbbf24", "stroke-width": 1.2, opacity: 0.48 });
        ctx.shape(drawLayer, "line", { x1: pHit[0], y1: pHit[1], x2: pExit[0], y2: pExit[1], stroke: "#d97706", "stroke-width": 1.4, opacity: 0.56 });
      }

      moveHandle(hLight, clamp(cx + (R + 34) * cosB, 38, 602), clamp(cy + (R + 34) * sinB, 38, 362));

      ctx.status("Reflected rays pile up along a bright two-cusped Nephroid Caustic envelope — just like inside a coffee mug!", "good");
      addReadout(ctx, [
        ["Incident Rays", String(rayCount - 1)],
        ["Light Direction", `${lightDeg}°`],
        ["Envelope Curve", "Nephroid Caustic"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.chipGroup([12, 24, 42].map((v) => ({ value: v, label: `${v} Rays` })), rayCount, (v) => { rayCount = Number(v); render(); }),
    ]);

    render();
  }

  // 6.6 Principal Curvatures κ₁, κ₂ (NEW MS)
  function mountPrincipalCurvatures(ctx) {
    const svg = ctx.svg("Principal curvatures kappa1 and kappa2 on parabolic, elliptic, and hyperbolic saddle patches", "0 0 640 400");
    ctx.stage.append(svg);

    const drawLayer = ctx.shape(svg, "g", {});
    const handlesLayer = ctx.shape(svg, "g", {});

    let k1 = 1.0, k2 = -1.0;

    const h1 = ctx.handle(handlesLayer, 240, 354, { color: "#0f6e56", r: 12, label: "κ₁", pulse: true, onDrag: (px) => { k1 = clamp(Math.round(((px - 200) / 80 - 1) * 10) / 10, -1.5, 1.5); render(); } });
    const h2 = ctx.handle(handlesLayer, 440, 354, { color: "#0284c7", r: 12, label: "κ₂", onDrag: (px) => { k2 = clamp(Math.round(((px - 420) / 80 - 1) * 10) / 10, -1.5, 1.5); render(); } });

    function project3(x, y, z) {
      const yaw = 0.62, pitch = 0.45;
      const x1 = x * Math.cos(yaw) - z * Math.sin(yaw);
      const z1 = x * Math.sin(yaw) + z * Math.cos(yaw);
      const y2 = y * Math.cos(pitch) - z1 * Math.sin(pitch);
      return [320 + x1 * 115, 182 - y2 * 115];
    }

    function render() {
      drawLayer.replaceChildren();
      const N = 12;
      const grid = [];
      for (let i = 0; i <= N; i++) {
        const row = [];
        const u = (i / N) * 2 - 1;
        for (let j = 0; j <= N; j++) {
          const v = (j / N) * 2 - 1;
          const z = 0.36 * (k1 * u * u + k2 * v * v);
          row.push(project3(u, z, v));
        }
        grid.push(row);
      }
      for (let i = 0; i < N; i++) {
        ctx.shape(drawLayer, "polyline", { points: polyStr(grid[i]), fill: "none", stroke: "#0f6e56", "stroke-width": 1.8 });
        const colPts = grid.map((r) => r[i]);
        ctx.shape(drawLayer, "polyline", { points: polyStr(colPts), fill: "none", stroke: "#0284c7", "stroke-width": 1.8 });
      }
      ctx.shape(drawLayer, "polyline", { points: polyStr(grid[N]), fill: "none", stroke: "#0f6e56", "stroke-width": 1.8 });
      ctx.shape(drawLayer, "polyline", { points: polyStr(grid.map((r) => r[N])), fill: "none", stroke: "#0284c7", "stroke-width": 1.8 });

      ctx.shape(drawLayer, "line", { x1: 120, y1: 354, x2: 280, y2: 354, stroke: "var(--line-strong)", "stroke-width": 5, "stroke-linecap": "round" });
      ctx.shape(drawLayer, "line", { x1: 340, y1: 354, x2: 500, y2: 354, stroke: "var(--line-strong)", "stroke-width": 5, "stroke-linecap": "round" });
      moveHandle(h1, 200 + k1 * 50, 354);
      moveHandle(h2, 420 + k2 * 50, 354);

      const K = k1 * k2;
      const H = 0.5 * (k1 + k2);
      const cls = Math.abs(K) < 0.05 ? "Parabolic (Flat/Cylinder)" : K > 0 ? "Elliptic (Bowl/Dome)" : "Hyperbolic (Pringles Saddle)";

      ctx.status(`${cls}: Gaussian K = κ₁κ₂ = ${K.toFixed(2)}, Mean H = ${H.toFixed(2)}!`, K < -0.05 || K > 0.05 ? "good" : "");
      addReadout(ctx, [
        ["Principal κ₁, κ₂", `${k1.toFixed(1)}, ${k2.toFixed(1)}`],
        ["Gaussian K = κ₁κ₂", K.toFixed(2)],
        ["Mean H = ½(κ₁+κ₂)", H.toFixed(2)],
        ["Surface Point", cls],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Dome (K > 0)", () => { k1 = 1.0; k2 = 1.0; ctx.sfx.pop(); render(); }, { className: "geo-btn-mint" }),
      ctx.btn("Cylinder (K = 0)", () => { k1 = 1.2; k2 = 0.0; ctx.sfx.pop(); render(); }, { className: "geo-btn-sky" }),
      ctx.btn("Saddle (K < 0)", () => { k1 = 1.0; k2 = -1.0; ctx.sfx.win(); render(); }, { className: "geo-btn-amber" }),
    ]);

    render();
  }

  // 6.7 Discrete Angle Defect Σδ_v = 2πχ (NEW MS)
  function mountPolyhedralGaussBonnet(ctx) {
    const svg = ctx.svg("Discrete polyhedral Gauss-Bonnet angle defect on a pyramid mesh", "0 0 640 400");
    ctx.stage.append(svg);

    const drawLayer = ctx.shape(svg, "g", {});
    const handlesLayer = ctx.shape(svg, "g", {});

    let apexZ = 1.4;
    const hApex = ctx.handle(handlesLayer, 320, 120, {
      color: "#d97706",
      r: 13,
      label: "H",
      pulse: true,
      onDrag: (_, py) => { apexZ = clamp((240 - py) / 90, 0.0, 2.2); render(); },
    });

    function render() {
      drawLayer.replaceChildren();
      // 4-sided pyramid (V=5, E=8, F=5 -> chi = 2) with base corners at R=1
      const base3 = [[1, 0, 0], [0, 1, 0], [-1, 0, 0], [0, -1, 0]];
      const apex3 = [0, 0, apexZ];
      const yaw = 0.55, pitch = 0.45;
      const proj = ([x, y, z]) => {
        const x1 = x * Math.cos(yaw) - y * Math.sin(yaw);
        const y1 = x * Math.sin(yaw) + y * Math.cos(yaw);
        const y2 = y1 * Math.sin(pitch) - z * Math.cos(pitch);
        return [320 + x1 * 135, 248 + y2 * 110];
      };

      const pBase = base3.map(proj);
      const pApex = proj(apex3);

      ctx.shape(drawLayer, "polygon", { points: polyStr(pBase), fill: "var(--geo-svg-blue-fill)", "fill-opacity": 0.45, stroke: "#0284c7", "stroke-width": 2.4 });
      for (let i = 0; i < 4; i++) {
        const p1 = pBase[i], p2 = pBase[(i + 1) % 4];
        ctx.shape(drawLayer, "polygon", { points: polyStr([pApex, p1, p2]), fill: "var(--geo-svg-green-fill)", "fill-opacity": 0.42, stroke: "#0f6e56", "stroke-width": 2.2 });
      }

      // Compute exact 3D angles at apex & base corners
      const sub3 = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
      const ang3 = (u, v) => {
        const mu = Math.hypot(...u) || 1, mv = Math.hypot(...v) || 1;
        return Math.acos(clamp((u[0] * v[0] + u[1] * v[1] + u[2] * v[2]) / (mu * mv), -1, 1));
      };

      let sumApex = 0;
      for (let i = 0; i < 4; i++) sumApex += ang3(sub3(base3[i], apex3), sub3(base3[(i + 1) % 4], apex3));
      const defApex = (2 * Math.PI - sumApex) * (180 / Math.PI);
      const totalDefect = 720;
      const defBaseEach = (totalDefect - defApex) / 4;

      moveHandle(hApex, pApex[0], clamp(pApex[1], 44, 248));

      ctx.status(`Apex defect = ${defApex.toFixed(1)}° + 4×Base(${defBaseEach.toFixed(1)}°) = 720.0° = 2πχ!`, "good");
      addReadout(ctx, [
        ["Apex Height", `${apexZ.toFixed(2)} u`],
        ["Apex Defect δ_top", `${defApex.toFixed(1)}°`],
        ["Each Base Defect", `${defBaseEach.toFixed(1)}°`],
        ["Total Σ δ_v", "720.0° (4π)", "var(--success)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Flat (δ_top = 0°)", () => { apexZ = 0; ctx.sfx.pop(); render(); }, { className: "geo-btn-sky" }),
      ctx.btn("Tall Spike", () => { apexZ = 2.0; ctx.sfx.win(); render(); }, { className: "geo-btn-amber" }),
    ]);

    render();
  }

  // 6.8 Voronoi & Delaunay Duality (NEW MS)
  function mountVoronoiDelaunay(ctx) {
    const svg = ctx.svg("Voronoi nearest-neighbor cells and dual Delaunay triangulation", "0 0 640 400");
    ctx.stage.append(svg);

    const drawLayer = ctx.shape(svg, "g", {});
    const handlesLayer = ctx.shape(svg, "g", {});

    let sites = [
      [170, 125], [335, 95], [475, 145],
      [215, 275], [395, 290], [315, 200],
    ];
    let showCircles = false;

    const handles = sites.map((p, i) =>
      ctx.handle(handlesLayer, p[0], p[1], {
        color: "#0f6e56",
        r: 10,
        hitR: 24,
        label: String(i + 1),
        pulse: i === 5,
        onDrag: (px, py) => { sites[i] = [clamp(px, 44, 596), clamp(py, 40, 360)]; render(); },
      }),
    );

    function circumcircle(a, b, c) {
      const D = 2 * (a[0] * (b[1] - c[1]) + b[0] * (c[1] - a[1]) + c[0] * (a[1] - b[1]));
      if (Math.abs(D) < 1e-4) return null;
      const a2 = a[0] * a[0] + a[1] * a[1], b2 = b[0] * b[0] + b[1] * b[1], c2 = c[0] * c[0] + c[1] * c[1];
      const ux = (a2 * (b[1] - c[1]) + b2 * (c[1] - a[1]) + c2 * (a[1] - b[1])) / D;
      const uy = (a2 * (c[0] - b[0]) + b2 * (a[0] - c[0]) + c2 * (b[0] - a[0])) / D;
      return { x: ux, y: uy, r: Math.hypot(ux - a[0], uy - a[1]) };
    }

    function render() {
      drawLayer.replaceChildren();
      const n = sites.length;
      const delaunayTris = [];
      for (let i = 0; i < n; i++) {
        for (let j = i + 1; j < n; j++) {
          for (let k = j + 1; k < n; k++) {
            const cc = circumcircle(sites[i], sites[j], sites[k]);
            if (!cc) continue;
            const empty = sites.every((p, idx) => idx === i || idx === j || idx === k || Math.hypot(p[0] - cc.x, p[1] - cc.y) >= cc.r - 0.5);
            if (empty) delaunayTris.push({ tri: [i, j, k], cc });
          }
        }
      }

      // Draw clipped Voronoi boundaries via perpendicular bisectors of Delaunay edges + circumcenters
      const edgeTris = new Map();
      delaunayTris.forEach((dt, tIdx) => {
        const [a, b, c] = dt.tri;
        for (const [u, v] of [[a, b], [b, c], [a, c]]) {
          const key = u < v ? `${u}-${v}` : `${v}-${u}`;
          if (!edgeTris.has(key)) edgeTris.set(key, []);
          edgeTris.get(key).push(dt);
        }
      });

      // Draw Voronoi dual rays/segments
      for (const [key, list] of edgeTris.entries()) {
        const [u, v] = key.split("-").map(Number);
        const pU = sites[u], pV = sites[v];
        const mid = [(pU[0] + pV[0]) / 2, (pU[1] + pV[1]) / 2];
        if (list.length === 2) {
          ctx.shape(drawLayer, "line", {
            x1: clamp(list[0].cc.x, 12, 628),
            y1: clamp(list[0].cc.y, 12, 388),
            x2: clamp(list[1].cc.x, 12, 628),
            y2: clamp(list[1].cc.y, 12, 388),
            stroke: "#d97706",
            "stroke-width": 2.4,
          });
        } else if (list.length === 1) {
          const c0 = list[0].cc;
          const dx = pV[0] - pU[0], dy = pV[1] - pU[1];
          // Outward perpendicular direction away from third vertex
          const thirdIdx = list[0].tri.find((x) => x !== u && x !== v);
          const p3 = sites[thirdIdx];
          let nx = -dy, ny = dx;
          if ((p3[0] - mid[0]) * nx + (p3[1] - mid[1]) * ny > 0) { nx = -nx; ny = -ny; }
          const len = Math.hypot(nx, ny) || 1;
          ctx.shape(drawLayer, "line", {
            x1: clamp(c0.x, 12, 628),
            y1: clamp(c0.y, 12, 388),
            x2: clamp(c0.x + (nx / len) * 320, 12, 628),
            y2: clamp(c0.y + (ny / len) * 320, 12, 388),
            stroke: "#d97706",
            "stroke-width": 2.2,
            "stroke-dasharray": "5 3",
          });
        }
      }

      // Draw Delaunay triangles & optional empty circumcircles
      for (const { tri, cc } of delaunayTris) {
        ctx.shape(drawLayer, "polygon", { points: polyStr(tri.map((i) => sites[i])), fill: "var(--geo-svg-green-fill)", "fill-opacity": 0.28, stroke: "#0284c7", "stroke-width": 2 });
        if (showCircles && cc.r < 340) {
          ctx.shape(drawLayer, "circle", { cx: cc.x, cy: cc.y, r: cc.r, fill: "none", stroke: "#6d28d9", "stroke-width": 1.2, "stroke-dasharray": "4 4", opacity: 0.5 });
        }
      }

      sites.forEach((p, i) => moveHandle(handles[i], p[0], p[1]));

      ctx.status("Every amber Voronoi wall is perpendicular to a blue Delaunay edge!", "good");
      addReadout(ctx, [
        ["Site Points", String(sites.length)],
        ["Delaunay Triangles", String(delaunayTris.length)],
        ["Voronoi Edges", String(edgeTris.size)],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Empty Circumcircles", (e) => {
        showCircles = !showCircles;
        e.currentTarget.setAttribute("aria-pressed", String(showCircles));
        ctx.sfx.pop();
        render();
      }, { pressed: showCircles, className: "geo-btn-violet" }),
      ctx.btn("↺ Hex Lattice", () => {
        sites = [[180, 125], [340, 125], [480, 125], [240, 265], [410, 265], [320, 195]];
        ctx.sfx.pop();
        render();
      }, { className: "geo-btn-mint" }),
    ]);

    render();
  }

  // 6.9 Crystallographic Wallpaper Groups (NEW MS)
  function mountWallpaperGroups(ctx) {
    const svg = ctx.svg("Crystallographic wallpaper symmetry groups p1, p2, p4m tiling", "0 0 640 400");
    ctx.stage.append(svg);

    const drawLayer = ctx.shape(svg, "g", {});
    const handlesLayer = ctx.shape(svg, "g", {});

    let group = "p4m";
    let motif = [28, 22];
    const cell = 84;

    const hMotif = ctx.handle(handlesLayer, 260 + motif[0], 130 + motif[1], {
      color: "#dc5434",
      r: 11,
      label: "M",
      pulse: true,
      onDrag: (px, py) => {
        motif = [clamp(px - 260, 8, cell - 8), clamp(py - 130, 8, cell - 8)];
        render();
      },
    });

    function drawMotif(x0, y0, u, v, col) {
      ctx.shape(drawLayer, "polygon", {
        points: `${x0 + u},${y0 + v} ${x0 + u - 14},${y0 + v + 12} ${x0 + u + 8},${y0 + v + 18}`,
        fill: col,
        "fill-opacity": 0.8,
        stroke: "var(--ink)",
        "stroke-width": 1.2,
      });
    }

    function render() {
      drawLayer.replaceChildren();
      const cols = 5, rows = 3;
      const ox = 320 - (cols * cell) / 2;
      const oy = 200 - (rows * cell) / 2;

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const x0 = ox + c * cell;
          const y0 = oy + r * cell;
          const isFocus = r === 1 && c === 1;
          ctx.shape(drawLayer, "rect", { x: x0, y: y0, width: cell, height: cell, fill: isFocus ? "var(--geo-svg-amber-fill)" : "var(--surface-low)", stroke: isFocus ? "#d97706" : "var(--line)", "stroke-width": isFocus ? 2.4 : 1 });

          const u = motif[0], v = motif[1];
          drawMotif(x0, y0, u, v, "#0f6e56");
          if (group === "p2" || group === "pm" || group === "p4m") {
            if (group === "p2") drawMotif(x0, y0, cell - u, cell - v, "#0284c7");
            if (group === "pm") drawMotif(x0, y0, cell - u, v, "#6d28d9");
            if (group === "p4m") {
              drawMotif(x0, y0, cell - u, v, "#0284c7");
              drawMotif(x0, y0, u, cell - v, "#6d28d9");
              drawMotif(x0, y0, cell - u, cell - v, "#d97706");
              drawMotif(x0, y0, v, u, "#dc5434");
            }
          }
        }
      }

      moveHandle(hMotif, ox + cell + motif[0], oy + cell + motif[1]);

      ctx.status(`Group ${group} generates an infinite crystal lattice from one unit motif!`, "good");
      addReadout(ctx, [
        ["Wallpaper Group", group],
        ["Point Symmetry", group === "p1" ? "1-fold (translations only)" : group === "p2" ? "2-fold (180°)" : group === "pm" ? "Mirror lines" : "4-fold + Mirrors (D₄)"],
        ["Copies / Cell", group === "p1" ? "1" : group === "p4m" ? "5 shown (D₄)" : "2"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.chipGroup([{ value: "p1", label: "p1" }, { value: "p2", label: "p2 (180°)" }, { value: "pm", label: "pm (Mirror)" }, { value: "p4m", label: "p4m (4-fold)" }], group, (v) => { group = v; render(); }),
    ]);

    render();
  }

  S.registerUnit("geometry", "u6-differential-discrete-ms", [
    {
      id: "monte-carlo-pi",
      tier: "ms",
      icon: "🎯",
      title: "Monte Carlo π Dartboard",
      prompt: "Toss random darts at the square and watch random hits converge toward π!",
      speech: {
        en: "Toss random darts into the unit square and watch the hit fraction climb steadily toward pi!",
        fr: "Lance des fléchettes au hasard dans le carré unité et regarde le rapport converger vers pi !",
        zh: "向正方形和四分之一圆内随机投掷飞镖，观察命中比例如何逐渐收敛到圆周率！",
        yue: "向正方形同四分之一圓入面隨機掟飛鏢，睇下命中比例點樣慢慢收斂去圓周率！",
      },
      biggerIdea: {
        summary: "Even pure randomness can measure π! Since a quarter-circle of radius 1 fills π/4 of a 1×1 square, four times the fraction of darts landing inside the arc steadily converges toward π at rate O(1/√N).",
        formula: "P(X² + Y² ≤ 1) = π / 4   ⇒   π ≈ 4 · (N_in / N)",
        note: "Toss 1,000+ darts — exact counters track every hit while the visual dot pool stays capped for speed.",
      },
      mount: (ctx) => mountMonteCarloPi(wrapCtx(ctx)),
    },
    {
      id: "spherical-gauss-bonnet",
      tier: "ms",
      icon: "🌐",
      title: "Spherical Gauss-Bonnet",
      prompt: "Drag A, B, and C across the globe to see triangle angles soar past 180°.",
      speech: {
        en: "On a curved globe, bigger triangles gather extra angle proportional to their area!",
        fr: "Sur une sphère, les grands triangles gagnent un excès d'angle proportionnel à leur aire !",
        zh: "在弯曲的球面上，三角形内角和超过一百八十度，多出的部分正比于面积！",
        yue: "喺彎曲嘅球面上面，三角形內角和會超過一百八十度，多出嚟嘅部分正比於面積！",
      },
      biggerIdea: {
        summary: "A flat triangle always adds up to 180°, but a triangle on a sphere bulges outward. Gauss-Bonnet reveals that the extra angle (α + β + γ − π) equals the total Gaussian curvature inside the triangle.",
        formula: "∬_T K dA = α + β + γ − π",
        note: "Try the Triple-90° Octant preset: North Pole to two equator points 90° apart!",
      },
      mount: (ctx) => mountSphericalGaussBonnet(wrapCtx(ctx)),
    },
    {
      id: "parallel-transport",
      tier: "ms",
      icon: "🧭",
      title: "Parallel Transport Holonomy",
      prompt: "Walk an arrow around a curved loop without twisting it — why does it come back turned?",
      speech: {
        en: "Carry an arrow carefully around a curved loop and watch space itself twist it!",
        fr: "Transporte une flèche le long d'une boucle courbe et vois l'espace la faire tourner !",
        zh: "沿着球面闭合路径平行移动箭头，回到起点时它竟然转过了一个角度！",
        yue: "沿住球面閉合路徑平行移動箭咀，返到起點時佢竟然轉咗一個角度！",
      },
      biggerIdea: {
        summary: "Even when a vector stays strictly parallel at every tiny step (covariant derivative ∇_v u = 0), walking around a closed loop on a curved manifold rotates it by the holonomy angle — the exact basis of Foucault's pendulum and gauge theory.",
        formula: "Δθ = ∮_γ κ_g ds = ∬_D K dA",
        note: "Drag Δλ wider or narrower to control the enclosed curvature.",
      },
      mount: (ctx) => mountParallelTransport(wrapCtx(ctx)),
    },
    {
      id: "curvature-osculating",
      tier: "ms",
      icon: "🎢",
      title: "Frenet Frame & Osculating Circle",
      prompt: "Ride the coaster along the curve — watch the kissing circle shrink at sharp bends!",
      speech: {
        en: "Slide along the curve to see the tangent, normal, and osculating kissing circle hug every bend!",
        fr: "Glisse le long de la courbe pour voir le repère de Frenet et le cercle osculateur épouser chaque virage !",
        zh: "沿着曲线滑动，观察切向量、法向量和密切圆如何紧贴每一个弯道！",
        yue: "沿住曲線滑動，觀察切向量、法向量同密切圓點樣緊貼每一個彎位！",
      },
      biggerIdea: {
        summary: "At every smooth point on a curve, there is a unique best-fitting circle that shares position, tangent T, and curvature κ = 1/R. Tighter bends force higher κ and a smaller osculating circle!",
        formula: "κ = |x′y″ − y′x″| / (x′² + y′²)^(3/2),   R = 1/κ",
        note: "Switch to Figure-8 to watch the kissing circle blow up near the inflection point!",
      },
      mount: (ctx) => mountCurvatureOsculating(wrapCtx(ctx)),
    },
    {
      id: "evolute-caustics",
      tier: "ms",
      icon: "☕",
      title: "Evolutes & Coffee-Cup Caustics",
      prompt: "Trace the evolute of curvature centers and aim light rays to watch the bright cardioid caustic!",
      speech: {
        en: "Aim sunlight into a shiny circular cup and watch the bright two-cusped caustic curve appear!",
        fr: "Dirige la lumière dans une tasse brillante pour voir apparaître la caustique néphroïde lumineuse !",
        zh: "把平行光线射入圆形反光杯，看看反射线汇聚出的明亮肾形焦散线！",
        yue: "將平行光線射入圓形反光杯，睇下反射線匯聚出嘅明亮焦散曲線！",
      },
      biggerIdea: {
        summary: "When parallel light rays bounce off a circular wall, their reflected rays overlap densely along an envelope curve called a caustic (specifically a nephroid). That is the exact bright cusp you see inside a sunlit mug!",
        formula: "Envelope of rays:  x = (R/4)(3 cos θ − cos 3θ),  y = (R/4)(3 sin θ − sin 3θ)",
        note: "Drag ☀ around the rim and increase ray density to 42.",
      },
      mount: (ctx) => mountEvoluteCaustics(wrapCtx(ctx)),
    },
    {
      id: "principal-curvatures",
      tier: "ms",
      icon: "🍩",
      title: "Principal Curvatures κ₁, κ₂",
      prompt: "Switch between Sphere, Cylinder, and Saddle to compare Gaussian K and Mean curvature H!",
      speech: {
        en: "Bend the two principal directions to turn a flat sheet into a dome, a cylinder, or a saddle!",
        fr: "Modifie les deux courbures principales pour passer du dôme au cylindre ou à la selle hyperbolique !",
        zh: "调节两个主曲率，把曲面变成穹顶、圆柱或者马鞍面！",
        yue: "調節兩個主曲率，將曲面變成圓頂、圓柱或者馬鞍面！",
      },
      biggerIdea: {
        summary: "At any point on a 2D surface, the steepest and shallowest curves bend with principal curvatures κ₁ and κ₂. Their product K = κ₁κ₂ (Gaussian curvature) tells ants living on the surface if space curves like a dome (K>0), flat paper (K=0), or a saddle (K<0)!",
        formula: "K = κ₁ · κ₂   ·   H = ½(κ₁ + κ₂)",
        note: "Notice Cylinder has K = 0 — that's why flat paper rolls smoothly into a tube without stretching!",
      },
      mount: (ctx) => mountPrincipalCurvatures(wrapCtx(ctx)),
    },
    {
      id: "polyhedral-gauss-bonnet",
      tier: "ms",
      icon: "🔺",
      title: "Discrete Angle Defect Σδᵥ = 2πχ",
      prompt: "Pinch or flatten the 3D pyramid tip — local angle defects always sum to 4π = 720°!",
      speech: {
        en: "Pull the pyramid peak up and down — any curvature added at the peak vanishes from the base so total defect stays 720 degrees!",
        fr: "Étire ou aplatis la pyramide : la somme des défauts angulaires reste toujours égale à 720 degrés !",
        zh: "拉高或压扁金字塔顶点，所有角亏的总和永远守恒为七百二十度！",
        yue: "拉高或者壓扁金字塔頂點，所有角虧總和永遠守恆為七百二十度！",
      },
      biggerIdea: {
        summary: "On a polyhedron, curvature lives entirely at the sharp corners as angle defect δ_v = 2π − Σ θ_i. Stretching the peak sharpens δ_top while flattening the base corners — keeping total curvature Σδ_v = 2πχ = 4π strictly conserved!",
        formula: "δ_v = 2π − Σ θ_i   ⇒   Σ_v δ_v = 2π · χ(M)",
        note: "Pull H down to 0 to watch apex curvature vanish completely.",
      },
      mount: (ctx) => mountPolyhedralGaussBonnet(wrapCtx(ctx)),
    },
    {
      id: "voronoi-delaunay",
      tier: "ms",
      icon: "🕸️",
      title: "Voronoi & Delaunay Duality",
      prompt: "Drag the seed dots — watch nearest-neighbor Voronoi walls stay perpendicular to Delaunay edges!",
      speech: {
        en: "Move the seed points to watch Voronoi territory walls and Delaunay triangles update in exact duality!",
        fr: "Déplace les graines pour voir les cellules de Voronoi et la triangulation de Delaunay se répondre par dualité !",
        zh: "拖动种子点，观察泰森多边形领地边界与德劳内三角剖分之间的对偶关系！",
        yue: "拉動種子點，觀察沃羅諾伊領地邊界同德勞內三角剖分之間嘅對偶關係！",
      },
      biggerIdea: {
        summary: "Every point inside a Voronoi cell is closer to its seed than to any other seed. Connect two seeds whenever their cells share a wall and you get the Delaunay triangulation — whose circumcircles contain zero other seeds!",
        formula: "Empty circumcircle ⇔ Delaunay edge ⟂ Voronoi wall",
        note: "Toggle Empty Circumcircles to verify the Delaunay empty-circle property.",
      },
      mount: (ctx) => mountVoronoiDelaunay(wrapCtx(ctx)),
    },
    {
      id: "wallpaper-groups",
      tier: "ms",
      icon: "🕌",
      title: "Crystallographic Wallpaper Groups",
      prompt: "Draw one stroke in the tile and watch p1, p2, pm, or p4m repeat it to infinity!",
      speech: {
        en: "Move the triangle motif inside one unit cell and watch crystallographic symmetry fill the whole plane!",
        fr: "Déplace le motif dans une maille et regarde les symétries cristallographiques paver tout le plan !",
        zh: "在晶胞里移动小图案，看看四种平面晶体群怎样铺满整个画布！",
        yue: "喺晶胞入面移動小圖案，睇下四種平面晶體群點樣鋪滿整個畫面！",
      },
      biggerIdea: {
        summary: "Evgraf Fedorov and Arthur Schoenflies proved there are exactly 17 distinct symmetry groups that tile the 2D plane periodically! Only 1-, 2-, 3-, 4-, and 6-fold rotations are compatible with a periodic lattice (Crystallographic Restriction Theorem).",
        formula: "2 cos(2π/n) ∈ ℤ  ⇒  n ∈ {1, 2, 3, 4, 6}",
        note: "Compare p1 (pure shift), p2 (half-turn), pm (mirror), and p4m (square kaleidoscope).",
      },
      mount: (ctx) => mountWallpaperGroups(wrapCtx(ctx)),
    },
  ]);
})();
