/* Unit 8 (Extra Material · Ages 3–6 to PhD): Interdisciplinary Case Studies & Challenge Labs (9 chapters). */
(() => {
  const S = window.StemStudio;
  const K = window.BabyMvKit;
  const { clamp, fmt, wrapCtx, moveHandle, addReadout, ctrlRow, drawGrid, drawArrow, placeLabel, callout, drawSidePanel, marchingContours, gl4 } = K;

  // 8.1 (3-6, Extra): Robot Potential-Field Navigation
  function mountRobotPotentialFieldNav(ctx) {
    const svg = ctx.svg("Robot gliding downhill along artificial potential contours around an obstacle cone to a star", "0 0 640 400");
    ctx.stage.append(svg);

    let obs = [-0.2, 0.1];
    let goal = [1.6, 1.1];
    const start = [-1.7, -1.2];

    const ox = 186, cy = 200, sc = 54;
    const px = (v) => ox + v * sc;
    const py = (v) => cy - v * sc;

    const potU = (x, y) => {
      const dG2 = (x - goal[0]) ** 2 + (y - goal[1]) ** 2;
      const dO2 = (x - obs[0]) ** 2 + (y - obs[1]) ** 2;
      return 0.55 * dG2 + 2.6 * Math.exp(-dO2 / 0.55);
    };
    const gradU = (x, y) => {
      const h = 1e-3;
      return [(potU(x + h, y) - potU(x - h, y)) / (2 * h), (potU(x, y + h) - potU(x, y - h)) / (2 * h)];
    };

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const obsHandle = ctx.handle(handleLayer, px(obs[0]), py(obs[1]), {
      color: "var(--mv-svg-coral)", r: 15, hitR: 26, label: "🚧", pulse: true,
      attrs: { "aria-label": "Drag obstacle cone" },
      onDrag: { onMove: (mx, my) => { obs = [clamp((mx - ox) / sc, -2.0, 2.0), clamp((cy - my) / sc, -2.0, 2.0)]; render(); } },
    });
    const goalHandle = ctx.handle(handleLayer, px(goal[0]), py(goal[1]), {
      color: "var(--mv-svg-amber-stroke)", r: 15, hitR: 26, label: "⭐",
      attrs: { "aria-label": "Drag goal star" },
      onDrag: { onMove: (mx, my) => { goal = [clamp((mx - ox) / sc, -2.0, 2.0), clamp((cy - my) / sc, -2.0, 2.0)]; render(); } },
    });

    function traceRobot() {
      const pts = [start.slice()];
      let x = start[0], y = start[1];
      for (let s = 0; s < 65; s++) {
        if (Math.hypot(x - goal[0], y - goal[1]) < 0.18) break;
        const [gx, gy] = gradU(x, y);
        const mag = Math.hypot(gx, gy);
        if (mag < 0.05) break;
        x = clamp(x - (gx / mag) * 0.1, -2.3, 2.3);
        y = clamp(y - (gy / mag) * 0.1, -2.3, 2.3);
        pts.push([x, y]);
      }
      return pts;
    }

    function render() {
      drawLayer.replaceChildren();
      marchingContours(ctx, drawLayer, potU, {
        ox, oy: cy, sx: sc, sy: sc, xMin: -2.3, xMax: 2.3, yMin: -2.3, yMax: 2.3,
        levels: [0.6, 1.4, 2.4, 3.6, 5.0], N: 30,
      });
      drawGrid(ctx, drawLayer, { ox, oy: cy, sx: sc, sy: sc, xMin: -2, xMax: 2, yMin: -2, yMax: 2 });

      const path = traceRobot();
      ctx.shape(drawLayer, "polyline", {
        points: path.map(([x, y]) => `${px(x).toFixed(1)},${py(y).toFixed(1)}`).join(" "),
        fill: "none", stroke: "var(--mv-svg-green)", "stroke-width": 4, "stroke-linecap": "round",
      });
      ctx.shape(drawLayer, "circle", { cx: px(start[0]), cy: py(start[1]), r: 12, fill: "var(--mv-svg-blue-fill)", stroke: "var(--mv-svg-blue)", "stroke-width": 2 });
      ctx.shape(drawLayer, "text", { x: px(start[0]), y: py(start[1]) + 5, "text-anchor": "middle", "font-size": 15 }, "🤖");

      const end = path[path.length - 1];
      const reached = Math.hypot(end[0] - goal[0], end[1] - goal[1]) < 0.25;

      drawSidePanel(ctx, drawLayer, 372, 42, 244, 316, "Robot Hill Guide");
      placeLabel(ctx, drawLayer, 494, 120, reached ? "🌟 Goal Reached!" : "🚧 Paused at Saddle!", reached ? "var(--mv-svg-green)" : "var(--mv-svg-coral)", "middle", 14);
      placeLabel(ctx, drawLayer, 494, 174, "Star pulls robot downhill (−)", "var(--mv-svg-green)", "middle", 12);
      placeLabel(ctx, drawLayer, 494, 210, "Cone pushes robot away (+)", "var(--mv-svg-coral)", "middle", 12);
      placeLabel(ctx, drawLayer, 494, 266, `Path steps: ${path.length}`, "var(--mv-svg-ink)", "middle", 13);
      placeLabel(ctx, drawLayer, 494, 314, "Drag 🚧 or ⭐ to steer!", "var(--mv-svg-blue)", "middle", 12);

      moveHandle(obsHandle, px(obs[0]), py(obs[1]));
      moveHandle(goalHandle, px(goal[0]), py(goal[1]));

      ctx.status(reached ? "🤖 Robot glided smoothly around the cone to the star!" : "🤖 Robot hit a flat saddle—nudge the cone sideways!", reached ? "good" : "warn");
      addReadout(ctx, [
        ["Obstacle 🚧", `(${fmt(obs[0], 1)}, ${fmt(obs[1], 1)})`],
        ["Star ⭐", `(${fmt(goal[0], 1)}, ${fmt(goal[1], 1)})`],
        ["Status", reached ? "Reached Goal!" : "Saddle Trap", reached ? "var(--mv-svg-green)" : "var(--mv-svg-coral)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("🎲 New Obstacle", () => { obs = [-0.4, 0.5]; goal = [1.6, 1.1]; ctx.sfx.pop(); render(); }, { className: "mv-btn-mint" }),
      ctx.btn("↺ Reset", () => { obs = [-0.2, 0.1]; goal = [1.6, 1.1]; ctx.sfx.pop(); render(); }, { className: "mv-btn-sky" }),
    ]);

    render();
  }

  // 8.2 (7-12, Extra): Weather Map Isobars & Geostrophic Wind
  function mountWeatherMapIsobarsWind(ctx) {
    const svg = ctx.svg("Weather map pressure isobars with geostrophic wind arrows blowing perpendicular to gradient", "0 0 640 400");
    ctx.stage.append(svg);

    let hi = [-1.1, 0.5];
    let lo = [1.1, -0.4];

    const ox = 186, cy = 200, sc = 54;
    const px = (v) => ox + v * sc;
    const py = (v) => cy - v * sc;

    const pressP = (x, y) => 1012 + 16 * Math.exp(-((x - hi[0]) ** 2 + (y - hi[1]) ** 2) / 1.4) - 16 * Math.exp(-((x - lo[0]) ** 2 + (y - lo[1]) ** 2) / 1.4);
    const gradP = (x, y) => {
      const h = 1e-3;
      return [(pressP(x + h, y) - pressP(x - h, y)) / (2 * h), (pressP(x, y + h) - pressP(x, y - h)) / (2 * h)];
    };

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const hHi = ctx.handle(handleLayer, px(hi[0]), py(hi[1]), {
      color: "var(--mv-svg-coral)", r: 14, hitR: 26, label: "H", pulse: true,
      attrs: { "aria-label": "Drag High pressure center H" },
      onDrag: { onMove: (mx, my) => { hi = [clamp((mx - ox) / sc, -2.0, 2.0), clamp((cy - my) / sc, -2.0, 2.0)]; render(); } },
    });
    const hLo = ctx.handle(handleLayer, px(lo[0]), py(lo[1]), {
      color: "var(--mv-svg-blue)", r: 14, hitR: 26, label: "L",
      attrs: { "aria-label": "Drag Low pressure center L" },
      onDrag: { onMove: (mx, my) => { lo = [clamp((mx - ox) / sc, -2.0, 2.0), clamp((cy - my) / sc, -2.0, 2.0)]; render(); } },
    });

    function render() {
      drawLayer.replaceChildren();
      marchingContours(ctx, drawLayer, pressP, {
        ox, oy: cy, sx: sc, sy: sc, xMin: -2.3, xMax: 2.3, yMin: -2.3, yMax: 2.3,
        levels: [1000, 1004, 1008, 1012, 1016, 1020, 1024], N: 32,
      });
      drawGrid(ctx, drawLayer, { ox, oy: cy, sx: sc, sy: sc, xMin: -2, xMax: 2, yMin: -2, yMax: 2 });

      let maxWind = 0;
      for (let ix = -2.0; ix <= 2.01; ix += 0.8) {
        for (let iy = -2.0; iy <= 2.01; iy += 0.8) {
          const [pxG, pyG] = gradP(ix, iy);
          // Geostrophic balance: v_geo ∝ k̂ × ∇P = (-∂P/∂y, ∂P/∂x) -> blows ALONG isobars!
          const wx = -pyG, wy = pxG;
          const mag = Math.hypot(wx, wy);
          maxWind = Math.max(maxWind, mag);
          if (mag < 0.8) continue;
          const len = Math.min(0.55, mag * 0.032);
          drawArrow(ctx, drawLayer, px(ix), py(iy), px(ix + (wx / mag) * len), py(iy + (wy / mag) * len), "var(--mv-svg-amber-stroke)", { width: 2.2, headSize: 7 });
        }
      }

      const midX = 0.5 * (hi[0] + lo[0]), midY = 0.5 * (hi[1] + lo[1]);
      const [mgx, mgy] = gradP(midX, midY);
      const midWind = Math.hypot(mgx, mgy);

      drawSidePanel(ctx, drawLayer, 372, 42, 244, 316, "Geostrophic Wind Map");
      placeLabel(ctx, drawLayer, 494, 118, "Wind hugs isobars (k̂ × ∇P)!", "var(--mv-svg-amber)", "middle", 12.5);
      placeLabel(ctx, drawLayer, 494, 162, "High (H): Clockwise swirl", "var(--mv-svg-coral)", "middle", 12);
      placeLabel(ctx, drawLayer, 494, 196, "Low (L): Counter-clockwise", "var(--mv-svg-blue)", "middle", 12);
      placeLabel(ctx, drawLayer, 494, 248, `Mid-Gap Wind: ${fmt(midWind, 1)} kt`, "var(--mv-svg-green)", "middle", 13);
      placeLabel(ctx, drawLayer, 494, 298, "Tighter isobars = faster wind!", "var(--mv-svg-muted)", "middle", 11.5);

      moveHandle(hHi, px(hi[0]), py(hi[1]));
      moveHandle(hLo, px(lo[0]), py(lo[1]));

      ctx.status(`Midpoint wind ${fmt(midWind, 1)} kt · Closer H & L pack isobars tighter!`);
      addReadout(ctx, [
        ["High Center", `(${fmt(hi[0], 1)}, ${fmt(hi[1], 1)})`, "var(--mv-svg-coral)"],
        ["Low Center", `(${fmt(lo[0], 1)}, ${fmt(lo[1], 1)})`, "var(--mv-svg-blue)"],
        ["Peak Wind", `${fmt(maxWind, 1)} kt`, "var(--mv-svg-amber)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("🌪️ Storm Squeeze", () => { hi = [-0.6, 0.2]; lo = [0.6, -0.2]; ctx.sfx.whoosh(); render(); }, { className: "mv-btn-coral" }),
      ctx.btn("🍃 Gentle Breeze", () => { hi = [-1.6, 1.2]; lo = [1.6, -1.2]; ctx.sfx.pop(); render(); }, { className: "mv-btn-mint" }),
    ]);

    render();
  }

  // 8.3 (hs, Extra): Optics Eikonal Wavefronts ∇φ
  function mountOpticsEikonalWavefronts(ctx) {
    const svg = ctx.svg("Optics eikonal wavefronts bending through a high-index glass lens bump", "0 0 640 400");
    ctx.stage.append(svg);

    let lensY = 0.0;
    let strength = 0.85;

    const ox = 186, cy = 200, sc = 54;
    const px = (v) => ox + v * sc;
    const py = (v) => cy - v * sc;

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const lensHandle = ctx.handle(handleLayer, px(0), py(lensY), {
      color: "var(--mv-svg-blue)", r: 15, hitR: 26, label: "🔍", pulse: true,
      attrs: { "aria-label": "Drag glass lens position vertically" },
      onDrag: {
        onMove: (_mx, my) => {
          lensY = clamp((cy - my) / sc, -1.3, 1.3);
          render();
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      drawGrid(ctx, drawLayer, { ox, oy: cy, sx: sc, sy: sc, xMin: -2, xMax: 2, yMin: -2, yMax: 2 });

      // Refractive index lens circle n(x,y) = 1 + strength * exp(-(x^2+(y-lensY)^2)/0.6)
      ctx.shape(drawLayer, "circle", { cx: px(0), cy: py(lensY), r: 0.9 * sc, fill: "var(--mv-svg-blue-fill)", stroke: "var(--mv-svg-blue)", "stroke-width": 2 });

      // Optical path phase phi(x, y) = x + strength * 0.8 * exp(-(y-lensY)^2/0.6) * (0.5 + 0.5*tanh(2*x))
      const phi = (x, y) => x + strength * 0.95 * Math.exp(-((y - lensY) ** 2) / 0.7) * (0.5 + 0.5 * Math.tanh(2.4 * x));

      marchingContours(ctx, drawLayer, phi, {
        ox, oy: cy, sx: sc, sy: sc, xMin: -2.2, xMax: 2.2, yMin: -2.2, yMax: 2.2,
        levels: [-1.8, -1.2, -0.6, 0.0, 0.6, 1.2, 1.8, 2.4], colors: ["var(--mv-svg-green)"], N: 32,
      });

      // Trace rays perpendicular to wavefronts (+∇φ)
      for (const y0 of [-1.4, -0.7, 0.0, 0.7, 1.4]) {
        const pts = [[-2.1, y0]];
        let rx = -2.1, ry = y0;
        for (let s = 0; s < 38; s++) {
          const h = 0.02;
          const gx = (phi(rx + h, ry) - phi(rx - h, ry)) / (2 * h);
          const gy = (phi(rx, ry + h) - phi(rx, ry - h)) / (2 * h);
          // Snell bending inward toward lens center y = lensY when passing x > -0.4
          const bend = rx > -0.5 ? -strength * 0.55 * (ry - lensY) * Math.exp(-((ry - lensY) ** 2) / 1.2) : 0;
          const vx = gx, vy = gy + bend;
          const mag = Math.hypot(vx, vy) || 1;
          rx += (vx / mag) * 0.12;
          ry += (vy / mag) * 0.12;
          pts.push([rx, ry]);
          if (rx > 2.2) break;
        }
        ctx.shape(drawLayer, "polyline", {
          points: pts.map(([x, y]) => `${px(x).toFixed(1)},${py(clamp(y, -2.2, 2.2)).toFixed(1)}`).join(" "),
          fill: "none", stroke: "var(--mv-svg-amber-stroke)", "stroke-width": 2.4,
        });
      }

      drawSidePanel(ctx, drawLayer, 372, 42, 244, 316, "Eikonal Wavefronts |∇φ| = n");
      placeLabel(ctx, drawLayer, 494, 118, `Lens Index n_max = ${fmt(1 + strength, 2)}`, "var(--mv-svg-blue)", "middle", 13);
      placeLabel(ctx, drawLayer, 494, 166, "Green = Wavefronts (φ = const)", "var(--mv-svg-green)", "middle", 11.5);
      placeLabel(ctx, drawLayer, 494, 198, "Gold = Light Rays (∥ ∇φ)", "var(--mv-svg-amber)", "middle", 11.5);
      placeLabel(ctx, drawLayer, 494, 254, "Slow waves inside glass lag", "var(--mv-svg-ink)", "middle", 12);
      placeLabel(ctx, drawLayer, 494, 282, "and bend rays toward focus!", "var(--mv-svg-ink)", "middle", 12);

      moveHandle(lensHandle, px(0), py(lensY));

      ctx.status(`Lens index n = ${fmt(1 + strength, 2)} at y = ${fmt(lensY, 1)} · Rays bend ⊥ wavefronts!`);
      addReadout(ctx, [
        ["Refractive Index", fmt(1 + strength, 2), "var(--mv-svg-blue)"],
        ["Lens Offset y", fmt(lensY, 2)],
        ["Eikonal |∇φ|", "n(x, y)", "var(--mv-svg-green)"],
      ]);
    }

    const chips = ctx.chipGroup([["0.0", "Glass n=1.0 (Flat)"], ["0.85", "Lens n=1.85"], ["1.4", "Strong n=2.4"]], "0.85", (v) => { strength = Number(v); render(); });
    ctx.controls.append(chips);

    render();
  }

  // 8.4 (ug, Extra): Neural Gradient Descent & Saddle Traps
  function mountNeuralGradDescentSaddles(ctx) {
    const svg = ctx.svg("Neural loss landscape with saddle trap comparing Vanilla GD and Momentum paths", "0 0 640 400");
    ctx.stage.append(svg);

    let w0 = [-0.08, 1.5];
    let beta = 0.0; // 0 = vanilla, 0.82 = momentum

    const ox = 186, cy = 200, sc = 56;
    const px = (x) => ox + x * sc;
    const py = (y) => cy - y * sc;

    // Double-well saddle at (0,0): L(x,y) = 0.25*x^4 - 0.9*x^2 + 0.6*y^2 + 1.4
    const loss = (x, y) => 0.25 * x * x * x * x - 0.9 * x * x + 0.6 * y * y + 1.4;
    const gradL = (x, y) => [x * x * x - 1.8 * x, 1.2 * y];

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const wHandle = ctx.handle(handleLayer, px(w0[0]), py(w0[1]), {
      color: "var(--mv-svg-coral)", r: 14, hitR: 26, label: "θ₀", pulse: true,
      attrs: { "aria-label": "Drag initial neural weights theta 0" },
      onDrag: { onMove: (mx, my) => { w0 = [clamp((mx - ox) / sc, -2.0, 2.0), clamp((cy - my) / sc, -2.0, 2.0)]; render(); } },
    });

    function runGD(mom) {
      const pts = [w0.slice()];
      let x = w0[0], y = w0[1], vx = 0, vy = 0;
      const lr = 0.08;
      for (let t = 0; t < 48; t++) {
        const [gx, gy] = gradL(x, y);
        vx = mom * vx - lr * gx;
        vy = mom * vy - lr * gy;
        x = clamp(x + vx, -2.2, 2.2);
        y = clamp(y + vy, -2.2, 2.2);
        pts.push([x, y]);
      }
      return pts;
    }

    function render() {
      drawLayer.replaceChildren();
      marchingContours(ctx, drawLayer, loss, {
        ox, oy: cy, sx: sc, sy: sc, xMin: -2.2, xMax: 2.2, yMin: -2.2, yMax: 2.2,
        levels: [0.7, 1.0, 1.4, 1.9, 2.6, 3.4], N: 32,
      });
      drawGrid(ctx, drawLayer, { ox, oy: cy, sx: sc, sy: sc, xMin: -2, xMax: 2, yMin: -2, yMax: 2 });

      // Two minima (+-1.34, 0) and saddle (0, 0)
      ctx.shape(drawLayer, "circle", { cx: px(0), cy: py(0), r: 5.5, fill: "var(--mv-svg-amber-stroke)" });
      ctx.shape(drawLayer, "circle", { cx: px(1.34), cy: py(0), r: 6.5, fill: "var(--mv-svg-green)" });
      ctx.shape(drawLayer, "circle", { cx: px(-1.34), cy: py(0), r: 6.5, fill: "var(--mv-svg-green)" });

      const gdPath = runGD(0);
      const momPath = runGD(beta);
      ctx.shape(drawLayer, "polyline", {
        points: gdPath.map(([x, y]) => `${px(x).toFixed(1)},${py(y).toFixed(1)}`).join(" "),
        fill: "none", stroke: "var(--mv-svg-blue)", "stroke-width": 2.4, "stroke-dasharray": "4 4",
      });
      ctx.shape(drawLayer, "polyline", {
        points: momPath.map(([x, y]) => `${px(x).toFixed(1)},${py(y).toFixed(1)}`).join(" "),
        fill: "none", stroke: "var(--mv-svg-coral)", "stroke-width": 3.4,
      });

      const endGD = gdPath[gdPath.length - 1], endMom = momPath[momPath.length - 1];
      const lGD = loss(endGD[0], endGD[1]), lMom = loss(endMom[0], endMom[1]);

      drawSidePanel(ctx, drawLayer, 372, 42, 244, 316, "Loss Descent After 48 Steps");
      const baseB = 278, maxL = 3.2;
      const h1 = clamp((lGD / maxL) * 150, 10, 150);
      const h2 = clamp((lMom / maxL) * 150, 10, 150);
      ctx.shape(drawLayer, "rect", { x: 424, y: baseB - h1, width: 48, height: h1, rx: 8, fill: "var(--mv-svg-blue)" });
      ctx.shape(drawLayer, "rect", { x: 514, y: baseB - h2, width: 48, height: h2, rx: 8, fill: "var(--mv-svg-coral)" });
      placeLabel(ctx, drawLayer, 448, baseB + 18, "Vanilla", "var(--mv-svg-blue)", "middle", 11);
      placeLabel(ctx, drawLayer, 538, baseB + 18, `Mom β=${fmt(beta, 1)}`, "var(--mv-svg-coral)", "middle", 11);
      placeLabel(ctx, drawLayer, 448, baseB - h1 - 8, fmt(lGD, 2), "var(--mv-svg-blue)", "middle", 11.5);
      placeLabel(ctx, drawLayer, 538, baseB - h2 - 8, fmt(lMom, 2), "var(--mv-svg-coral)", "middle", 11.5);
      placeLabel(ctx, drawLayer, 494, 330, lMom < 0.7 ? "✅ Escaped Saddle to Minimum!" : "⚠️ Slow near Saddle (0,0)!", lMom < 0.7 ? "var(--mv-svg-green)" : "var(--mv-svg-amber)", "middle", 11.5);

      moveHandle(wHandle, px(w0[0]), py(w0[1]));
      ctx.status(`Final Loss: Vanilla = ${fmt(lGD, 2)} · Momentum = ${fmt(lMom, 2)}`, lMom < 0.7 ? "good" : "");
      addReadout(ctx, [
        ["Start θ₀", `(${fmt(w0[0], 2)}, ${fmt(w0[1], 2)})`],
        ["Vanilla Loss", fmt(lGD, 2), "var(--mv-svg-blue)"],
        ["Momentum Loss", fmt(lMom, 2), "var(--mv-svg-coral)"],
      ]);
    }

    const chips = ctx.chipGroup([["0", "β = 0 (Vanilla)"], ["0.82", "β = 0.8 (Momentum)"]], "0", (v) => { beta = Number(v); render(); });
    ctx.controls.append(chips);
    ctrlRow(ctx, [
      ctx.btn("🐴 Saddle Edge", () => { w0 = [-0.08, 1.5]; ctx.sfx.pop(); render(); }, { className: "mv-btn-amber" }),
      ctx.btn("🚀 Boost β=0.8", () => { beta = 0.82; chips.setValue("0.82"); ctx.sfx.win(); render(); }, { className: "mv-btn-mint" }),
    ]);

    render();
  }

  // 8.5 (ug, Extra): Maxwell's ∇×E & ∇·B Fields
  function mountMaxwellCurlDivFields(ctx) {
    const svg = ctx.svg("Maxwell Faraday induction showing changing magnetic flux inducing electric curl loop", "0 0 640 400");
    ctx.stage.append(svg);

    let dBdt = 1.4; // -2.0 .. +2.0
    let loopR = 1.25;

    const ox = 186, cy = 200, sc = 56;
    const px = (v) => ox + v * sc;
    const py = (v) => cy - v * sc;

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const trackX = 492, trackY = 294;
    const bHandle = ctx.handle(handleLayer, trackX + dBdt * 32, trackY, {
      color: "var(--mv-svg-coral)", r: 13, hitR: 26, label: "∂B", pulse: true,
      attrs: { "aria-label": "Drag magnetic field rate dB/dt" },
      onDrag: {
        onMove: (mx) => {
          dBdt = Math.round(clamp((mx - trackX) / 32, -2.0, 2.0) * 10) / 10;
          render();
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      drawGrid(ctx, drawLayer, { ox, oy: cy, sx: sc, sy: sc, xMin: -2, xMax: 2, yMin: -2, yMax: 2 });

      // Magnetic core B(z) in center r < 1.0
      ctx.shape(drawLayer, "circle", { cx: ox, cy, r: 1.0 * sc, fill: "var(--mv-svg-blue-fill)", stroke: "var(--mv-svg-blue)", "stroke-width": 2.2 });
      callout(ctx, drawLayer, ox, cy + 4, dBdt >= 0 ? "⊙ B growing" : "⊗ B shrinking", { stroke: "var(--mv-svg-blue)", fontSize: 11 });

      // Induced electric field E = (-dBdt/2)*( -y, x ) inside r <= 1, and decaying outside
      for (let ix = -1.6; ix <= 1.61; ix += 0.8) {
        for (let iy = -1.6; iy <= 1.61; iy += 0.8) {
          const r2 = Math.max(0.25, ix * ix + iy * iy);
          const scale = r2 <= 1 ? -0.5 * dBdt : (-0.5 * dBdt) / r2;
          const ex = -iy * scale, ey = ix * scale;
          const mag = Math.hypot(ex, ey);
          if (mag < 0.04) continue;
          const len = Math.min(0.55, mag * 0.45);
          drawArrow(ctx, drawLayer, px(ix), py(iy), px(ix + (ex / mag) * len), py(iy + (ey / mag) * len), "var(--mv-svg-amber-stroke)", { width: 2.3, headSize: 7 });
        }
      }

      // Wire pickup loop of radius loopR
      ctx.shape(drawLayer, "circle", { cx: ox, cy, r: loopR * sc, fill: "none", stroke: "var(--mv-svg-green)", "stroke-width": 3 });
      const activeFluxArea = Math.PI * Math.min(1.0, loopR) ** 2;
      const emf = -dBdt * activeFluxArea;

      drawSidePanel(ctx, drawLayer, 372, 36, 244, 328, "Maxwell Induction Laws");
      placeLabel(ctx, drawLayer, 494, 96, "∇ · B = 0 (No Monopoles!)", "var(--mv-svg-blue)", "middle", 12.5);
      placeLabel(ctx, drawLayer, 494, 134, "∇ × E = −∂B/∂t", "var(--mv-svg-amber)", "middle", 14);
      placeLabel(ctx, drawLayer, 494, 184, `Induced EMF ∮ E·dr = ${fmt(emf, 2)} V`, emf === 0 ? "var(--mv-svg-muted)" : "var(--mv-svg-green)", "middle", 12.5);
      placeLabel(ctx, drawLayer, 494, 224, `∂B/∂t = ${fmt(dBdt, 1)} T/s`, "var(--mv-svg-coral)", "middle", 12.5);

      ctx.shape(drawLayer, "line", { x1: trackX - 66, y1: trackY, x2: trackX + 66, y2: trackY, stroke: "var(--mv-svg-grid)", "stroke-width": 6, "stroke-linecap": "round" });
      placeLabel(ctx, drawLayer, 494, 338, "Steady B (∂B/∂t=0) ⇒ Zero EMF!", "var(--mv-svg-muted)", "middle", 11);

      moveHandle(bHandle, trackX + dBdt * 32, trackY);

      ctx.status(`∂B/∂t = ${fmt(dBdt, 1)} → Induced EMF = ${fmt(emf, 2)} V · ∇·B = 0`);
      addReadout(ctx, [
        ["∂B/∂t", `${fmt(dBdt, 1)} T/s`, "var(--mv-svg-coral)"],
        ["Induced EMF", `${fmt(emf, 2)} V`, "var(--mv-svg-green)"],
        ["Magnetic Div ∇·B", "0.00", "var(--mv-svg-blue)"],
      ]);
    }

    const chips = ctx.chipGroup([["0.7", "Small Loop"], ["1.25", "Medium Loop"], ["1.7", "Large Loop"]], "1.25", (v) => { loopR = Number(v); render(); });
    ctx.controls.append(chips);
    ctrlRow(ctx, [
      ctx.btn("⚡ Pulse +1.6", () => { dBdt = 1.6; ctx.sfx.chime(); render(); }, { className: "mv-btn-amber" }),
      ctx.btn("⏸️ Steady (0)", () => { dBdt = 0; ctx.sfx.pop(); render(); }, { className: "mv-btn-mint" }),
      ctx.btn("⚡ Reverse −1.6", () => { dBdt = -1.6; ctx.sfx.whoosh(); render(); }, { className: "mv-btn-coral" }),
    ]);

    render();
  }

  // 8.6 (ms, Extra): Fluid Navier-Stokes Vorticity
  function mountNavierStokesVorticity(ctx) {
    const svg = ctx.svg("Twin fluid vortices inducing Biot-Savart swirl and mutual advection", "0 0 640 400");
    ctx.stage.append(svg);

    let v1 = [-0.8, 0.0];
    let v2 = [0.8, 0.0];
    let sameSign = true;

    const ox = 186, cy = 200, sc = 56;
    const px = (x) => ox + x * sc;
    const py = (y) => cy - y * sc;

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const h1 = ctx.handle(handleLayer, px(v1[0]), py(v1[1]), {
      color: "var(--mv-svg-blue)", r: 14, hitR: 26, label: "ω₁", pulse: true,
      attrs: { "aria-label": "Drag vortex core 1" },
      onDrag: { onMove: (mx, my) => { v1 = [clamp((mx - ox) / sc, -2.0, 2.0), clamp((cy - my) / sc, -2.0, 2.0)]; render(); } },
    });
    const h2 = ctx.handle(handleLayer, px(v2[0]), py(v2[1]), {
      color: "var(--mv-svg-coral)", r: 14, hitR: 26, label: "ω₂",
      attrs: { "aria-label": "Drag vortex core 2" },
      onDrag: { onMove: (mx, my) => { v2 = [clamp((mx - ox) / sc, -2.0, 2.0), clamp((cy - my) / sc, -2.0, 2.0)]; render(); } },
    });

    function velAt(x, y) {
      const g1 = 1.0, g2 = sameSign ? 1.0 : -1.0;
      const r1 = Math.max(0.18, (x - v1[0]) ** 2 + (y - v1[1]) ** 2);
      const r2 = Math.max(0.18, (x - v2[0]) ** 2 + (y - v2[1]) ** 2);
      return [(-g1 * (y - v1[1])) / r1 + (-g2 * (y - v2[1])) / r2, (g1 * (x - v1[0])) / r1 + (g2 * (x - v2[0])) / r2];
    }

    function render() {
      drawLayer.replaceChildren();
      drawGrid(ctx, drawLayer, { ox, oy: cy, sx: sc, sy: sc, xMin: -2, xMax: 2, yMin: -2, yMax: 2 });

      for (let ix = -1.8; ix <= 1.81; ix += 0.6) {
        for (let iy = -1.8; iy <= 1.81; iy += 0.6) {
          const [vx, vy] = velAt(ix, iy);
          const mag = Math.hypot(vx, vy);
          if (mag < 0.05) continue;
          const len = Math.min(0.42, mag * 0.14);
          drawArrow(ctx, drawLayer, px(ix), py(iy), px(ix + (vx / mag) * len), py(iy + (vy / mag) * len), "var(--mv-svg-blue)", { width: 1.8, headSize: 6.5, opacity: 0.7 });
        }
      }

      const sep = Math.max(0.2, Math.hypot(v2[0] - v1[0], v2[1] - v1[1]));
      const speedPair = 1.0 / sep;
      const totalGamma = sameSign ? 2.0 : 0.0;

      drawSidePanel(ctx, drawLayer, 372, 42, 244, 316, "Vortex Dynamics & Kelvin");
      placeLabel(ctx, drawLayer, 494, 114, sameSign ? "Co-Rotating Pair (Orbit!)" : "Vortex Dipole (Translate!)", "var(--mv-svg-ink)", "middle", 13);
      placeLabel(ctx, drawLayer, 494, 158, `Core Separation d = ${fmt(sep, 2)}`, "var(--mv-svg-blue)", "middle", 12.5);
      placeLabel(ctx, drawLayer, 494, 194, `Mutual Speed ∝ 1/d = ${fmt(speedPair, 2)}`, "var(--mv-svg-amber)", "middle", 12.5);
      placeLabel(ctx, drawLayer, 494, 244, `Net Circulation Γ = ${fmt(totalGamma, 1)}`, "var(--mv-svg-green)", "middle", 13);
      placeLabel(ctx, drawLayer, 494, 298, "Closer cores spin faster!", "var(--mv-svg-muted)", "middle", 11.5);

      moveHandle(h1, px(v1[0]), py(v1[1]));
      moveHandle(h2, px(v2[0]), py(v2[1]));

      ctx.status(`Separation d = ${fmt(sep, 2)} · Net Circulation Γ = ${fmt(totalGamma, 1)}`);
      addReadout(ctx, [
        ["Pair Mode", sameSign ? "Co-Rotating" : "Dipole (+/−)"],
        ["Separation d", fmt(sep, 2), "var(--mv-svg-blue)"],
        ["Net Γ", fmt(totalGamma, 1), "var(--mv-svg-green)"],
      ]);
    }

    const chips = ctx.chipGroup([["co", "🌀 Co-Rotating (+,+)"], ["dip", "🚀 Dipole (+,−)"]], "co", (v) => { sameSign = v === "co"; render(); });
    ctx.controls.append(chips);
    ctrlRow(ctx, [
      ctx.btn("🤏 Pinch Closer", () => { v1 = [-0.4, 0]; v2 = [0.4, 0]; ctx.sfx.whoosh(); render(); }, { className: "mv-btn-amber" }),
      ctx.btn("↺ Reset", () => { v1 = [-0.8, 0]; v2 = [0.8, 0]; ctx.sfx.pop(); render(); }, { className: "mv-btn-mint" }),
    ]);

    render();
  }

  // 8.7 (ms, Extra): Tomography Radon Slice Reconstruction
  function mountTomographyRadonSlices(ctx) {
    const svg = ctx.svg("CT scanner beam integrating Radon line projection across a 2-disk phantom", "0 0 640 400");
    ctx.stage.append(svg);

    let theta = 0.45;
    let sOff = 0.35;

    const ox = 186, cy = 200, sc = 54;
    const px = (x) => ox + x * sc;
    const py = (y) => cy - y * sc;

    // Two-circle density phantom
    const blobs = [
      { cx: -0.65, cy: 0.45, r: 0.65, w: 1.0 },
      { cx: 0.7, cy: -0.35, r: 0.5, w: 1.3 },
    ];
    const phantomF = (x, y) => {
      let sum = 0;
      for (const b of blobs) if (Math.hypot(x - b.cx, y - b.cy) <= b.r) sum += b.w;
      return sum;
    };

    function radonProj(th, s) {
      const nx = Math.cos(th), ny = Math.sin(th);
      const tx = -ny, ty = nx;
      return gl4((t) => phantomF(s * nx + t * tx, s * ny + t * ty), -2.2, 2.2);
    }

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const beamHandle = ctx.handle(handleLayer, px(1.8 * Math.cos(theta)), py(1.8 * Math.sin(theta)), {
      color: "var(--mv-svg-coral)", r: 14, hitR: 26, label: "θ", pulse: true,
      attrs: { "aria-label": "Rotate X-ray scanner angle theta" },
      onDrag: {
        onMove: (mx, my) => {
          const dx = (mx - ox) / sc, dy = (cy - my) / sc;
          if (Math.hypot(dx, dy) > 0.15) { theta = Math.atan2(dy, dx); render(); }
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      drawGrid(ctx, drawLayer, { ox, oy: cy, sx: sc, sy: sc, xMin: -2, xMax: 2, yMin: -2, yMax: 2 });

      for (const b of blobs) {
        ctx.shape(drawLayer, "circle", { cx: px(b.cx), cy: py(b.cy), r: b.r * sc, fill: "var(--mv-svg-green-fill)", stroke: "var(--mv-svg-green)", "stroke-width": 2.4 });
      }

      const nx = Math.cos(theta), ny = Math.sin(theta);
      const tx = -ny, ty = nx;
      // Active X-ray beam line: x = sOff*n + t*t_hat
      const bA = [sOff * nx - 2.2 * tx, sOff * ny - 2.2 * ty];
      const bB = [sOff * nx + 2.2 * tx, sOff * ny + 2.2 * ty];
      ctx.shape(drawLayer, "line", { x1: px(bA[0]), y1: py(bA[1]), x2: px(bB[0]), y2: py(bB[1]), stroke: "var(--mv-svg-coral)", "stroke-width": 3.5 });

      drawSidePanel(ctx, drawLayer, 372, 42, 244, 316, "Radon Projection Rf(θ, s)");
      const sxP = (s) => 494 + s * 48;
      const syP = (v) => 278 - v * 62;
      const pts = [];
      for (let i = -20; i <= 20; i++) {
        const sv = i * 0.1;
        pts.push([sxP(sv), syP(radonProj(theta, sv))]);
      }
      ctx.shape(drawLayer, "line", { x1: sxP(-2), y1: syP(0), x2: sxP(2), y2: syP(0), stroke: "var(--mv-svg-axis)", "stroke-width": 1.6 });
      ctx.shape(drawLayer, "polyline", { points: pts.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(" "), fill: "none", stroke: "var(--mv-svg-blue)", "stroke-width": 3 });
      const valNow = radonProj(theta, sOff);
      ctx.shape(drawLayer, "circle", { cx: sxP(sOff), cy: syP(valNow), r: 6, fill: "var(--mv-svg-coral)" });
      placeLabel(ctx, drawLayer, 494, 316, `Beam Integral Rf = ${fmt(valNow, 2)}`, "var(--mv-svg-ink)", "middle", 12.5);
      placeLabel(ctx, drawLayer, 494, 342, `Angle θ = ${Math.round(((theta * 180) / Math.PI + 360) % 360)}° · Offset s = ${fmt(sOff, 2)}`, "var(--mv-svg-muted)", "middle", 11);

      moveHandle(beamHandle, px(1.8 * nx), py(1.8 * ny));

      ctx.status(`Radon slice Rf(θ, s=${fmt(sOff, 2)}) = ${fmt(valNow, 2)}`);
      addReadout(ctx, [
        ["Scanner Angle θ", `${Math.round(((theta * 180) / Math.PI + 360) % 360)}°`],
        ["Ray Offset s", fmt(sOff, 2), "var(--mv-svg-coral)"],
        ["Line Integral Rf", fmt(valNow, 2), "var(--mv-svg-blue)"],
      ]);
    }

    const chips = ctx.chipGroup([["-0.6", "s = −0.6"], ["0.0", "s = 0.0"], ["0.35", "s = 0.35"], ["0.8", "s = 0.8"]], "0.35", (v) => { sOff = Number(v); render(); });
    ctx.controls.append(chips);

    render();
  }

  // 8.8 (phd, Extra): Finite-Element 2D Mesh Stiffness
  function mountFem2dMeshStiffness(ctx) {
    const svg = ctx.svg("4-triangle finite element mesh computing local stiffness K and central deflection u", "0 0 640 400");
    ctx.stage.append(svg);

    let cxNode = 0.0, cyNode = 0.0;
    let loadF = 1.5;

    const ox = 186, cy = 200, sc = 76;
    const px = (x) => ox + x * sc;
    const py = (y) => cy - y * sc;

    const corners = [[-1.5, -1.5], [1.5, -1.5], [1.5, 1.5], [-1.5, 1.5]];

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const nodeHandle = ctx.handle(handleLayer, px(cxNode), py(cyNode), {
      color: "var(--mv-svg-coral)", r: 14, hitR: 26, label: "N", pulse: true,
      attrs: { "aria-label": "Drag interior finite element node" },
      onDrag: {
        onMove: (mx, my) => {
          cxNode = clamp((mx - ox) / sc, -1.15, 1.15);
          cyNode = clamp((cy - my) / sc, -1.15, 1.15);
          render();
        },
      },
    });

    function triStiffness(p0, p1, p2) {
      // p0 is center node; p1, p2 are boundary nodes (u=0). |∇φ_0|² * Area = |p2 - p1|² / (4 * Area)
      const area = 0.5 * Math.abs((p1[0] - p0[0]) * (p2[1] - p0[1]) - (p2[0] - p0[0]) * (p1[1] - p0[1]));
      const edge2 = (p2[0] - p1[0]) ** 2 + (p2[1] - p1[1]) ** 2;
      return edge2 / Math.max(0.05, 4 * area);
    }

    function render() {
      drawLayer.replaceChildren();
      drawSidePanel(ctx, drawLayer, 18, 22, 348, 356, "2D Triangular FEM Patch (u|_{∂Ω} = 0)");

      let kTotal = 0;
      const p0 = [cxNode, cyNode];
      for (let i = 0; i < 4; i++) {
        const p1 = corners[i], p2 = corners[(i + 1) % 4];
        const kEl = triStiffness(p0, p1, p2);
        kTotal += kEl;
        ctx.shape(drawLayer, "polygon", {
          points: [p0, p1, p2].map(([x, y]) => `${px(x).toFixed(1)},${py(y).toFixed(1)}`).join(" "),
          fill: kEl > 1.6 ? "var(--mv-svg-coral-fill)" : "var(--mv-svg-green-fill)",
          stroke: "var(--mv-svg-blue)", "stroke-width": 2.4,
        });
      }

      const uCenter = loadF / Math.max(0.1, kTotal);

      drawSidePanel(ctx, drawLayer, 380, 22, 242, 356, "Stiffness K u = f");
      const baseB = 278;
      const hK = clamp((kTotal / 12) * 160, 14, 160);
      const hU = clamp((uCenter / 0.8) * 160, 10, 160);
      ctx.shape(drawLayer, "rect", { x: 428, y: baseB - hK, width: 48, height: hK, rx: 8, fill: "var(--mv-svg-blue)" });
      ctx.shape(drawLayer, "rect", { x: 516, y: baseB - hU, width: 48, height: hU, rx: 8, fill: "var(--mv-svg-green)" });
      placeLabel(ctx, drawLayer, 452, baseB + 18, "Stiff K", "var(--mv-svg-blue)", "middle", 11.5);
      placeLabel(ctx, drawLayer, 540, baseB + 18, "Disp u", "var(--mv-svg-green)", "middle", 11.5);
      placeLabel(ctx, drawLayer, 452, baseB - hK - 8, fmt(kTotal, 2), "var(--mv-svg-blue)", "middle", 11.5);
      placeLabel(ctx, drawLayer, 540, baseB - hU - 8, fmt(uCenter, 3), "var(--mv-svg-green)", "middle", 11.5);
      placeLabel(ctx, drawLayer, 501, 328, Math.hypot(cxNode, cyNode) < 0.15 ? "✅ Symmetric Optimal K = 4.00" : "Skewed triangles spike K!", "var(--mv-svg-ink)", "middle", 11.5);

      moveHandle(nodeHandle, px(cxNode), py(cyNode));

      ctx.status(`Mesh Stiffness K = ${fmt(kTotal, 2)} → Center Displacement u = ${fmt(uCenter, 3)}`);
      addReadout(ctx, [
        ["Node (x, y)", `(${fmt(cxNode, 2)}, ${fmt(cyNode, 2)})`],
        ["Stiffness K", fmt(kTotal, 2), "var(--mv-svg-blue)"],
        ["Deflection u", fmt(uCenter, 3), "var(--mv-svg-green)"],
      ]);
    }

    const chips = ctx.chipGroup([["1.0", "Load f=1.0"], ["1.5", "Load f=1.5"], ["2.4", "Load f=2.4"]], "1.5", (v) => { loadF = Number(v); render(); });
    ctx.controls.append(chips);
    ctrlRow(ctx, [
      ctx.btn("🎯 Center Optimal", () => { cxNode = 0; cyNode = 0; ctx.sfx.chime(); render(); }, { className: "mv-btn-mint" }),
      ctx.btn("⚠️ Skew Corner", () => { cxNode = 1.05; cyNode = 1.05; ctx.sfx.whoosh(); render(); }, { className: "mv-btn-coral" }),
    ]);

    render();
  }

  // 8.9 (phd, Extra Challenge): Craft a Non-Zero Path Integral in a Zero-Curl Punctured Plane!
  function mountChallengePuncturedPlaneCurl(ctx) {
    const svg = ctx.svg("4-vertex loop in zero-curl punctured plane challenging learner to wrap origin for 2 pi", "0 0 640 400");
    ctx.stage.append(svg);

    let pts = [
      [0.75, 0.45],
      [1.8, 0.45],
      [1.8, 1.5],
      [0.75, 1.5],
    ];
    let solved = false;

    const ox = 186, cy = 200, sc = 56;
    const px = (v) => ox + v * sc;
    const py = (v) => cy - v * sc;

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const handles = pts.map((pt, idx) =>
      ctx.handle(handleLayer, px(pt[0]), py(pt[1]), {
        color: idx === 0 ? "var(--mv-svg-coral)" : "var(--mv-svg-blue)",
        r: 13,
        hitR: 26,
        label: `P${idx + 1}`,
        pulse: idx === 0,
        attrs: { "aria-label": `Drag polygon corner P${idx + 1}` },
        onDrag: {
          onMove: (mx, my) => {
            pts[idx] = [clamp((mx - ox) / sc, -2.2, 2.2), clamp((cy - my) / sc, -2.2, 2.2)];
            render();
          },
        },
      }),
    );

    function vortexAngleInt(pA, pB) {
      // Exact integral of d(theta) along segment pA -> pB around origin (signed angle subtended at 0)
      const cross = pA[0] * pB[1] - pA[1] * pB[0];
      const dot = pA[0] * pB[0] + pA[1] * pB[1];
      return Math.atan2(cross, dot);
    }

    function render() {
      drawLayer.replaceChildren();
      drawGrid(ctx, drawLayer, { ox, oy: cy, sx: sc, sy: sc, xMin: -2, xMax: 2, yMin: -2, yMax: 2 });

      for (let ix = -1.6; ix <= 1.61; ix += 0.8) {
        for (let iy = -1.6; iy <= 1.61; iy += 0.8) {
          if (Math.hypot(ix, iy) < 0.2) continue;
          const r2 = ix * ix + iy * iy;
          const vx = -iy / r2, vy = ix / r2;
          const mag = Math.hypot(vx, vy);
          const len = Math.min(0.45, mag * 0.28);
          drawArrow(ctx, drawLayer, px(ix), py(iy), px(ix + (vx / mag) * len), py(iy + (vy / mag) * len), "var(--mv-svg-blue)", { width: 1.8, headSize: 6.5, opacity: 0.58 });
        }
      }

      // Origin puncture {0}
      ctx.shape(drawLayer, "circle", { cx: ox, cy, r: 9, fill: "var(--mv-svg-panel)", stroke: "var(--mv-svg-coral)", "stroke-width": 3 });
      callout(ctx, drawLayer, ox, cy + 22, "Hole {0}", { stroke: "var(--mv-svg-coral)", fontSize: 11 });

      let totalInt = 0;
      for (let i = 0; i < 4; i++) {
        totalInt += vortexAngleInt(pts[i], pts[(i + 1) % 4]);
      }
      const win = Math.abs(Math.abs(totalInt) - 2 * Math.PI) < 0.15;

      ctx.shape(drawLayer, "polygon", {
        points: pts.map(([x, y]) => `${px(x).toFixed(1)},${py(y).toFixed(1)}`).join(" "),
        fill: win ? "var(--mv-svg-green-fill)" : "var(--mv-svg-amber-fill)",
        stroke: win ? "var(--mv-svg-green)" : "var(--mv-svg-amber-stroke)",
        "stroke-width": 2.6,
      });

      for (let i = 0; i < 4; i++) {
        const a = pts[i], b = pts[(i + 1) % 4];
        drawArrow(ctx, drawLayer, px(a[0]), py(a[1]), px(0.55 * a[0] + 0.45 * b[0]), py(0.55 * a[1] + 0.45 * b[1]), "var(--mv-svg-coral)", { width: 3, headSize: 8 });
      }

      drawSidePanel(ctx, drawLayer, 372, 42, 244, 316, "Challenge: Escape Zero-Curl!");
      placeLabel(ctx, drawLayer, 494, 110, "curl F = 0 on ℝ² \\ {0}", "var(--mv-svg-blue)", "middle", 13);
      placeLabel(ctx, drawLayer, 494, 158, `∮_C F·dr = ${fmt(totalInt, 3)}`, win ? "var(--mv-svg-green)" : "var(--mv-svg-amber)", "middle", 16);
      placeLabel(ctx, drawLayer, 494, 210, win ? "🏆 Success! ±2π achieved!" : "Goal: Craft ∮_C F·dr = ±2π", win ? "var(--mv-svg-green)" : "var(--mv-svg-coral)", "middle", 12.5);
      placeLabel(ctx, drawLayer, 494, 260, "Drag P₁..P₄ around Hole {0}", "var(--mv-svg-ink)", "middle", 12);
      placeLabel(ctx, drawLayer, 494, 302, "Hole breaks Green's Theorem!", "var(--mv-svg-muted)", "middle", 11.5);

      pts.forEach((pt, idx) => moveHandle(handles[idx], px(pt[0]), py(pt[1])));

      if (win && !solved) { solved = true; ctx.sfx.win(); }
      else if (!win) solved = false;

      ctx.status(win ? `🏆 Challenge Solved! ∮_C F·dr = ${fmt(totalInt, 3)} with curl F = 0!` : `Loop outside hole → ∮ F·dr = 0.00. Drag corners around {0}!`, win ? "good" : "");
      addReadout(ctx, [
        ["Local curl F", "0.000"],
        ["Path ∮_C F·dr", fmt(totalInt, 3), win ? "var(--mv-svg-green)" : "var(--mv-svg-amber)"],
        ["Winding Number", String(Math.round(totalInt / (2 * Math.PI)))],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("🏆 Wrap Hole (2π)", () => {
        pts = [[-1.2, -1.1], [1.2, -1.1], [1.2, 1.1], [-1.2, 1.1]];
        render();
      }, { className: "mv-btn-mint" }),
      ctx.btn("↺ Reset Outside (0)", () => {
        pts = [[0.75, 0.45], [1.8, 0.45], [1.8, 1.5], [0.75, 1.5]];
        solved = false; ctx.sfx.pop(); render();
      }, { className: "mv-btn-sky" }),
    ]);

    render();
  }

  const chapters = [
    {
      id: "robot-potential-field-nav",
      tier: "3-6",
      isExtra: true,
      icon: "🤖",
      title: "Robot Potential-Field Path",
      prompt: "Move the obstacle cone and goal star! Watch the little robot glide smoothly downhill to reach the star!",
      speech: {
        en: "Move the obstacle cone and star to guide the robot downhill along smooth potential rings!",
        fr: "Déplace le cône et l'étoile pour guider le robot le long de la pente jusqu'au but !",
        zh: "拖动障碍锥和目标星星，让小机器人顺着人工势场下坡路线绕过障碍到达终点！",
        yue: "拖動障礙錐同目標星星，等小機械人順住勢場落斜線繞過障礙到達終點！",
      },
      biggerIdea: {
        summary: "Imagine making the goal star a deep cozy valley and every obstacle cone a tall bouncy hill! Then a robot just rolls downhill along −∇U and automatically steers around obstacles.",
        formula: "U(x, y) = ½‖x − x_goal‖² + A exp(−‖x − x_obs‖²/σ²)",
        note: "Artificial potential fields are widely used in mobile robot motion planning; local minima (saddles) can occur when obstacles align directly with the goal.",
      },
      mount: (ctx) => mountRobotPotentialFieldNav(wrapCtx(ctx)),
    },
    {
      id: "weather-map-isobars-wind",
      tier: "7-12",
      isExtra: true,
      icon: "🌬️",
      title: "Weather Isobars & Wind",
      prompt: "Drag High (H) and Low (L) pressure centers closer together to squeeze isobars and whip up fast winds!",
      speech: {
        en: "Drag High and Low pressure centers to see geostrophic winds hug the weather map isobars!",
        fr: "Déplace les centres Haute et Basse pression pour voir le vent longer les isobares !",
        zh: "拖动高压中心H和低压中心L，看看等压线越密的地方风速越大且沿等压线吹！",
        yue: "拖動高壓中心H同低壓中心L，睇下等壓線越密嘅地方風速越大！",
      },
      biggerIdea: {
        summary: "On a spinning Earth, the Coriolis twist turns pressure pushes sideways—so large-scale winds blow right along the contour rings (isobars) instead of straight from High to Low!",
        formula: "v_{geo} ∝ k̂ × ∇P = (−∂P/∂y, ∂P/∂x)",
        note: "Geostrophic balance equates the horizontal pressure-gradient force −∇P with the Coriolis force.",
      },
      mount: (ctx) => mountWeatherMapIsobarsWind(wrapCtx(ctx)),
    },
    {
      id: "optics-eikonal-wavefronts",
      tier: "hs",
      isExtra: true,
      icon: "🔦",
      title: "Optics Eikonal Wavefronts",
      prompt: "Slide the thick glass lens up and down in the light beam and watch wavefronts slow down and bend light rays!",
      speech: {
        en: "Move the glass lens across the beam to watch wavefronts slow and rays bend perpendicular to them!",
        fr: "Déplace la lentille dans le faisceau pour voir les fronts d'onde ralentir et courber les rayons !",
        zh: "上下移动玻璃透镜，观察光波前在折射率高处变慢并使光线向焦点弯曲！",
        yue: "上下移動玻璃透鏡，觀察光波前喺折射率高處減慢並令光線向焦點彎曲！",
      },
      biggerIdea: {
        summary: "Light rays always march perpendicular to wavefronts of equal phase! When a thick glass lens slows the middle of a wavefront, the wave curves inward and focuses the rays.",
        formula: "|∇φ(x, y)| = n(x, y)  (Eikonal PDE)",
        note: "The Eikonal equation is the geometric-optics (short-wavelength) limit of Maxwell's wave equations.",
      },
      mount: (ctx) => mountOpticsEikonalWavefronts(wrapCtx(ctx)),
    },
    {
      id: "neural-grad-descent-saddles",
      tier: "ug",
      isExtra: true,
      icon: "🧠",
      title: "Neural GD & Saddle Traps",
      prompt: "Drop initial weights θ₀ near the saddle plateau and boost Momentum β to watch it blast out into the deep valley!",
      speech: {
        en: "Place weights near a saddle point and add momentum to escape flat loss plateaus!",
        fr: "Place les poids près d'un col et ajoute de l'élan pour t'échapper vers le minimum !",
        zh: "把神经网络初始权重放在鞍点附近，加上动量项β冲出平坦鞍区到达深谷！",
        yue: "將神經網絡初始權重擺喺鞍點附近，加上動量項β衝出平坦鞍區到達深谷！",
      },
      biggerIdea: {
        summary: "In high-dimensional neural networks, most flat spots aren't local minima—they are mountain saddles! Heavy-ball momentum carries velocity across flat plateaus so training escapes quickly.",
        formula: "v_{t+1} = β v_t − η ∇L(θ_t),   θ_{t+1} = θ_t + v_{t+1}",
        note: "Polyak momentum accelerates convergence along low-curvature saddle escape directions.",
      },
      mount: (ctx) => mountNeuralGradDescentSaddles(wrapCtx(ctx)),
    },
    {
      id: "maxwell-curl-div-fields",
      tier: "ug",
      isExtra: true,
      icon: "⚡",
      title: "Maxwell's ∇×E & ∇·B Fields",
      prompt: "Drag the changing magnetic flux ∂B/∂t slider! Notice how steady B creates zero voltage, while changing B swirls E!",
      speech: {
        en: "Vary dB/dt to induce a swirling electric field while magnetic divergence stays strictly zero!",
        fr: "Fais varier dB/dt pour induire un champ électrique tourbillonnaire alors que div B reste nul !",
        zh: "调节磁场变化率∂B/∂t，感受法拉第感应涡旋电场以及磁场无散度∇·B=0定律！",
        yue: "調節磁場變化率∂B/∂t，感受法拉第感應渦旋電場同磁場無散度∇·B=0定律！",
      },
      biggerIdea: {
        summary: "Magnetic field lines always form closed loops (∇·B = 0). Whenever magnetic flux through a wire coil changes over time, nature wraps a swirling electric field around it via Stokes' theorem!",
        formula: "∇ × E = −∂B/∂t,   ∇ · B = 0 ⇒ ∮ E·dr = −dΦ_B/dt",
        note: "Maxwell's equations are fundamentally multivariable curl and divergence laws.",
      },
      mount: (ctx) => mountMaxwellCurlDivFields(wrapCtx(ctx)),
    },
    {
      id: "navier-stokes-vorticity",
      tier: "ms",
      isExtra: true,
      icon: "🌪️",
      title: "Navier-Stokes Vorticity",
      prompt: "Drag twin vortex cores closer together and toggle Co-Rotating vs Dipole to watch fluid swirl speeds surge!",
      speech: {
        en: "Drag twin vortex cores and switch co-rotating versus dipole pairs to study fluid vorticity!",
        fr: "Rapproche les deux tourbillons et compare paire co-rotative et dipôle !",
        zh: "拖动两个流体涡核并切换同向旋转与偶极子模式，观察涡量相互作用！",
        yue: "拖動兩個流體渦核並切換同向旋轉同偶極子模式，觀察渦量相互作用！",
      },
      biggerIdea: {
        summary: "A pair of hurricanes spinning the same way orbit each other faster as they draw closer; an opposite-spin dipole pair propels itself straight forward like a vortex ring!",
        formula: "Dω/Dt = (ω · ∇)u + ν Δω,   u = K_{BS} * ω",
        note: "In 2D inviscid flow, vorticity ω is materially conserved; in 3D, vortex stretching (ω·∇)u intensifies spin.",
      },
      mount: (ctx) => mountNavierStokesVorticity(wrapCtx(ctx)),
    },
    {
      id: "tomography-radon-slices",
      tier: "ms",
      isExtra: true,
      icon: "🏥",
      title: "Tomography Radon Slices",
      prompt: "Rotate the CT X-ray beam angle θ and step ray offset s to see line integrals Rf(θ, s) scan the hidden circles!",
      speech: {
        en: "Rotate the X-ray scanner angle to collect Radon line integrals across the hidden object!",
        fr: "Fais pivoter le scanner X pour mesurer les intégrales de Radon à travers l'objet !",
        zh: "旋转CT扫描射线角度θ，观察拉东变换如何沿直线积分扫描隐藏物体的密度！",
        yue: "旋轉CT掃描射線角度θ，觀察拉東變換點樣沿直線積分掃描隱藏物體嘅密度！",
      },
      biggerIdea: {
        summary: "A medical CT scanner cannot cut inside—it only measures line integrals of tissue density along X-ray beams at every angle θ and offset s! Inverting the Radon transform rebuilds the 2D slice.",
        formula: "Rf(θ, s) = ∫_{−∞}^∞ f(s θ̂ + t θ̂^⊥) dt",
        note: "The Fourier Slice Theorem links 1D Fourier transforms of Rf(θ, ·) directly to radial slices of the 2D Fourier transform f̂.",
      },
      mount: (ctx) => mountTomographyRadonSlices(wrapCtx(ctx)),
    },
    {
      id: "fem-2d-mesh-stiffness",
      tier: "phd",
      isExtra: true,
      icon: "🕸️",
      title: "FEM 2D Mesh Stiffness",
      prompt: "Drag the center mesh node toward a corner! Watch skinny distorted triangles spike stiffness K and degrade conditioning!",
      speech: {
        en: "Drag the interior finite-element node to see triangle geometry control mesh stiffness K!",
        fr: "Déplace le nœud central pour voir la géométrie des triangles contrôler la rigidité K !",
        zh: "拖动有限元网格内部节点，观察畸变狭长三角形怎样使刚度矩阵K急剧变大！",
        yue: "拖動有限元網格內部節點，觀察畸變狹長三角形點樣令剛度矩陣K急劇變大！",
      },
      biggerIdea: {
        summary: "To solve Poisson's PDE −Δu = f on arbitrary shapes, engineers chop the region into triangles and compute K_{ij} = ∫ ∇φ_i · ∇φ_j dA. Skinny sliver triangles make K huge and ill-conditioned!",
        formula: "K_{ii} = Σ_{T ∋ i} |e_{opp}|² / (4 Area(T))",
        note: "Delaunay triangulation maximizes minimum angles, keeping element stiffness matrices well-conditioned.",
      },
      mount: (ctx) => mountFem2dMeshStiffness(wrapCtx(ctx)),
    },
    {
      id: "challenge-punctured-plane-curl",
      tier: "phd",
      isExtra: true,
      icon: "🏆",
      title: "Challenge: Zero-Curl Nonzero Loop!",
      prompt: "F has zero curl everywhere on ℝ²\\{0}! Drag corners P₁..P₄ to craft a loop with ∮_C F·dr = ±2π!",
      speech: {
        en: "Challenge: drag the four loop corners around the origin hole to achieve a nonzero integral in a zero-curl field!",
        fr: "Défi : déplace les quatre sommets autour du trou pour obtenir une circulation non nulle malgré un rotationnel nul !",
        zh: "挑战关卡：在旋度处处为零的穿孔平面上，拖动四个顶点包围原点洞做出非零环量2π！",
        yue: "挑戰關卡：喺旋度處處為零嘅穿孔平面上面，拖動四個頂點包圍原點洞做出非零環量2π！",
      },
      biggerIdea: {
        summary: "Green's theorem says curl = 0 forces loop circulation = 0—UNLESS there's a pinhole inside your loop! Wrapping the missing origin lets a curl-free field produce ±2π · winding!",
        formula: "F = (−y, x)/(x²+y²) ⇒ ∂Q/∂x − ∂P/∂y = 0 on ℝ²\\{0},  ∮_C F·dr = 2π·wind(C)",
        note: "This classic counterexample motivates simply connected domains and the winding-number generator of H¹_{dR}(ℝ²\\{0}).",
      },
      mount: (ctx) => mountChallengePuncturedPlaneCurl(wrapCtx(ctx)),
    },
  ];

  if (S && typeof S.registerUnit === "function") {
    S.registerUnit("multivariable", "u8-multivar-frontiers", chapters);
  }
})();
