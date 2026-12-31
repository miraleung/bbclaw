/* Unit 3 (HS): Dot Products, Parametric Projectiles, Determinants, Span & Gram-Schmidt (8 chapters). */
(() => {
  const S = window.StemStudio;
  const K = window.BabyVecKit;
  const G = window.StemEngines?.graph;
  const { clamp, fmt, wrapCtx, moveHandle, addReadout, ctrlRow, makeClip, drawGrid, drawArrow, placeLabel, callout } = K;

  // 3.1 (Preserved): Dot Product Flashlight
  function mountDotProductFlashlight(ctx) {
    const svg = ctx.svg("Dot product orthogonal flashlight shadow of a onto b", "0 0 640 400");
    ctx.stage.append(svg);

    let a = [2.4, 2.3];
    let b = [3.5, 0.0];

    const ox = 320;
    const oy = 215;
    const sc = 40;
    const toPx = (x) => ox + x * sc;
    const toPy = (y) => oy - y * sc;

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const ha = ctx.handle(handleLayer, toPx(a[0]), toPy(a[1]), {
      color: "var(--vec-svg-blue)",
      r: 13,
      hitR: 26,
      label: "a",
      pulse: true,
      attrs: { "aria-label": "Drag vector a" },
      onDrag: {
        onMove: (px, py) => {
          const nx = clamp((px - ox) / sc, -4.5, 4.5);
          const ny = clamp((oy - py) / sc, -3.5, 3.5);
          a = [Math.round(nx * 10) / 10, Math.round(ny * 10) / 10];
          ctx.sfx.tone(240 + Math.abs(a[0] * b[0] + a[1] * b[1]) * 18, 0.04);
          render();
        },
      },
    });

    const hb = ctx.handle(handleLayer, toPx(b[0]), toPy(b[1]), {
      color: "var(--vec-svg-amber-stroke)",
      r: 13,
      hitR: 26,
      label: "b",
      attrs: { "aria-label": "Drag vector b" },
      onDrag: {
        onMove: (px, py) => {
          const nx = clamp((px - ox) / sc, -4.5, 4.5);
          const ny = clamp((oy - py) / sc, -3.5, 3.5);
          if (Math.hypot(nx, ny) < 0.6) return;
          b = [Math.round(nx * 10) / 10, Math.round(ny * 10) / 10];
          ctx.sfx.tone(220 + Math.hypot(b[0], b[1]) * 30, 0.04);
          render();
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      drawGrid(ctx, drawLayer, { ox, oy, sx: sc, sy: sc, xMin: -5, xMax: 5, yMin: -3, yMax: 4 });

      const lenA = Math.hypot(a[0], a[1]);
      const lenB = Math.max(0.4, Math.hypot(b[0], b[1]));
      const ux = b[0] / lenB;
      const uy = b[1] / lenB;
      const dot = a[0] * b[0] + a[1] * b[1];
      const scalarProj = dot / lenB;
      const px = scalarProj * ux;
      const py = scalarProj * uy;

      ctx.shape(drawLayer, "line", { x1: toPx(-ux * 6), y1: toPy(-uy * 6), x2: toPx(ux * 6), y2: toPy(uy * 6), stroke: "var(--vec-svg-grid)", "stroke-width": 2, "stroke-dasharray": "5 5" });

      const cosTheta = lenA > 1e-6 ? clamp(dot / (lenA * lenB), -1, 1) : 1;
      const isPerp = lenA > 0.1 && lenB > 0.1 && Math.abs(cosTheta) < 0.03;
      const toneColor = lenA <= 0.1 ? "var(--vec-svg-muted)" : isPerp ? "var(--vec-svg-violet)" : dot > 0 ? "var(--vec-svg-green)" : "var(--vec-svg-coral)";

      ctx.shape(drawLayer, "line", { x1: toPx(a[0]), y1: toPy(a[1]), x2: toPx(px), y2: toPy(py), stroke: toneColor, "stroke-width": 2.6, "stroke-dasharray": "6 4" });

      const perpDist = Math.hypot(a[0] - px, a[1] - py);
      if (perpDist > 0.25 && Math.abs(scalarProj) > 0.2) {
        const vx = (a[0] - px) / perpDist;
        const vy = (a[1] - py) / perpDist;
        const sx = scalarProj >= 0 ? -ux : ux;
        const sy = scalarProj >= 0 ? -uy : uy;
        const sz = 10;
        const p1 = `${(toPx(px) + sx * sz).toFixed(1)},${(toPy(py) - sy * sz).toFixed(1)}`;
        const p2 = `${(toPx(px) + (sx + vx) * sz).toFixed(1)},${(toPy(py) - (sy + vy) * sz).toFixed(1)}`;
        const p3 = `${(toPx(px) + vx * sz).toFixed(1)},${(toPy(py) - vy * sz).toFixed(1)}`;
        ctx.shape(drawLayer, "polyline", { points: `${p1} ${p2} ${p3}`, fill: "none", stroke: toneColor, "stroke-width": 1.8 });
      }

      drawArrow(ctx, drawLayer, ox, oy, toPx(px), toPy(py), toneColor, { width: 8, opacity: 0.72 });

      const nX = -uy, nY = ux;
      const side = (a[0] - px) * nX + (a[1] - py) * nY >= 0 ? 1 : -1;
      ctx.shape(drawLayer, "text", { x: clamp(toPx(a[0] + side * nX * 0.7), 34, 606), y: clamp(toPy(a[1] + side * nY * 0.7), 28, 376), "text-anchor": "middle", "font-size": 20 }, "🔦");

      drawArrow(ctx, drawLayer, ox, oy, toPx(b[0]), toPy(b[1]), "var(--vec-svg-amber-stroke)", { width: 4.5 });
      drawArrow(ctx, drawLayer, ox, oy, toPx(a[0]), toPy(a[1]), "var(--vec-svg-blue)", { width: 5.5 });

      moveHandle(ha, toPx(a[0]), toPy(a[1]));
      moveHandle(hb, toPx(b[0]), toPy(b[1]));

      const angDeg = Math.round((Math.acos(cosTheta) * 180) / Math.PI);
      if (lenA <= 0.1) ctx.status(`Zero vector a = (0, 0) · dot product a·b = 0.00`);
      else if (isPerp) ctx.status(`90° Perpendicular! Dot product a·b ≈ 0 (zero shadow)`, "warn");
      else if (dot > 0) ctx.status(`Same way (${angDeg}°): positive shadow a·b = +${fmt(dot, 2)}`, "good");
      else ctx.status(`Opposite way (${angDeg}°): negative a·b = ${fmt(dot, 2)}`, "danger");

      addReadout(ctx, [
        ["Dot a·b", fmt(dot, 2), toneColor],
        ["Angle θ", lenA < 1e-6 ? "0° (a=0)" : `${angDeg}°`],
        ["Shadow len", fmt(scalarProj, 2), toneColor],
      ]);
    }

    const presets = ctx.chipGroup([["same", "Same 0°"], ["acute", "Acute 45°"], ["perp", "90° Zero"], ["obtuse", "Opp 150°"]], "acute", (val) => {
      b = [3.5, 0];
      if (val === "same") a = [3, 0];
      else if (val === "acute") a = [2.4, 2.4];
      else if (val === "perp") a = [0, 3];
      else a = [-2.6, 1.5];
      if (val === "perp") ctx.sfx.chime();
      render();
    });
    ctx.controls.append(presets);
    ctrlRow(ctx, [
      ctx.btn("Unit b̂ (‖b‖=1)", () => {
        const lb = Math.max(0.4, Math.hypot(b[0], b[1]));
        b = [Math.round((b[0] / lb) * 100) / 100, Math.round((b[1] / lb) * 100) / 100];
        ctx.sfx.pop();
        render();
      }, { className: "vec-btn-amber" }),
    ]);

    render();
  }

  // 3.2: Angle Between Vectors
  function mountAngleBetweenVectors(ctx) {
    const svg = ctx.svg("Angle wedge and cosine meter between two vectors a and b", "0 0 640 400");
    ctx.stage.append(svg);

    let a = [3.0, 0.5];
    let b = [1.5, 2.5];

    const ox = 250;
    const oy = 215;
    const sc = 42;
    const toPx = (x) => ox + x * sc;
    const toPy = (y) => oy - y * sc;

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const ha = ctx.handle(handleLayer, toPx(a[0]), toPy(a[1]), {
      color: "var(--vec-svg-blue)",
      r: 12,
      hitR: 25,
      label: "a",
      attrs: { "aria-label": "Drag vector a" },
      onDrag: {
        onMove: (px, py) => {
          const nx = clamp((px - ox) / sc, -3.8, 3.8);
          const ny = clamp((oy - py) / sc, -3.2, 3.2);
          if (Math.hypot(nx, ny) < 0.4) return;
          a = [Math.round(nx * 10) / 10, Math.round(ny * 10) / 10];
          render();
        },
      },
    });

    const hb = ctx.handle(handleLayer, toPx(b[0]), toPy(b[1]), {
      color: "var(--vec-svg-amber-stroke)",
      r: 12,
      hitR: 25,
      label: "b",
      pulse: true,
      attrs: { "aria-label": "Drag vector b" },
      onDrag: {
        onMove: (px, py) => {
          const nx = clamp((px - ox) / sc, -3.8, 3.8);
          const ny = clamp((oy - py) / sc, -3.2, 3.2);
          if (Math.hypot(nx, ny) < 0.4) return;
          b = [Math.round(nx * 10) / 10, Math.round(ny * 10) / 10];
          render();
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      drawGrid(ctx, drawLayer, { ox, oy, sx: sc, sy: sc, xMin: -4, xMax: 4, yMin: -3, yMax: 3 });

      const la = Math.max(0.1, Math.hypot(a[0], a[1]));
      const lb = Math.max(0.1, Math.hypot(b[0], b[1]));
      const dot = a[0] * b[0] + a[1] * b[1];
      const cosT = clamp(dot / (la * lb), -1, 1);
      const theta = Math.acos(cosT);
      const deg = (theta * 180) / Math.PI;

      // Swept angle sector
      const angA = Math.atan2(a[1], a[0]);
      const angB = Math.atan2(b[1], b[0]);
      let diff = angB - angA;
      while (diff > Math.PI) diff -= 2 * Math.PI;
      while (diff < -Math.PI) diff += 2 * Math.PI;
      const arcR = 46;
      const sx1 = ox + arcR * Math.cos(angA);
      const sy1 = oy - arcR * Math.sin(angA);
      const sx2 = ox + arcR * Math.cos(angA + diff);
      const sy2 = oy - arcR * Math.sin(angA + diff);
      const sweep = diff >= 0 ? 0 : 1;
      ctx.shape(drawLayer, "path", {
        d: `M ${ox} ${oy} L ${sx1.toFixed(1)} ${sy1.toFixed(1)} A ${arcR} ${arcR} 0 0 ${sweep} ${sx2.toFixed(1)} ${sy2.toFixed(1)} Z`,
        fill: Math.abs(deg - 90) < 3 ? "var(--vec-svg-violet-fill)" : "var(--vec-svg-green-fill)",
        stroke: "var(--vec-svg-violet)",
        "stroke-width": 2,
      });

      drawArrow(ctx, drawLayer, ox, oy, toPx(a[0]), toPy(a[1]), "var(--vec-svg-blue)", { width: 5.5 });
      drawArrow(ctx, drawLayer, ox, oy, toPx(b[0]), toPy(b[1]), "var(--vec-svg-amber-stroke)", { width: 5.5 });

      // Right-hand cos(theta) meter
      ctx.shape(drawLayer, "rect", { x: 438, y: 74, width: 174, height: 248, rx: 14, class: "vec-svg-panel", "stroke-width": 1.6 });
      placeLabel(ctx, drawLayer, 525, 102, `θ = ${fmt(deg, 1)}°`, "var(--vec-svg-violet)", "middle", 16);
      placeLabel(ctx, drawLayer, 525, 132, `cos θ = ${fmt(cosT, 3)}`, "var(--vec-svg-ink)", "middle", 13);

      // Vertical meter -1 to +1
      const mx = 525, my0 = 160, my1 = 296;
      const midY = (my0 + my1) * 0.5;
      ctx.shape(drawLayer, "line", { x1: mx, y1: my0, x2: mx, y2: my1, stroke: "var(--vec-svg-grid)", "stroke-width": 10, "stroke-linecap": "round" });
      const barY = midY - cosT * ((my1 - my0) * 0.5);
      ctx.shape(drawLayer, "line", { x1: mx, y1: midY, x2: mx, y2: barY, stroke: cosT >= 0 ? "var(--vec-svg-green)" : "var(--vec-svg-coral)", "stroke-width": 10, "stroke-linecap": "round" });
      placeLabel(ctx, drawLayer, mx + 26, my0 + 5, "+1", "var(--vec-svg-muted)", "start", 11);
      placeLabel(ctx, drawLayer, mx + 26, midY + 4, "0", "var(--vec-svg-muted)", "start", 11);
      placeLabel(ctx, drawLayer, mx + 26, my1 + 4, "−1", "var(--vec-svg-muted)", "start", 11);

      moveHandle(ha, toPx(a[0]), toPy(a[1]));
      moveHandle(hb, toPx(b[0]), toPy(b[1]));

      ctx.status(`Angle θ = ${fmt(deg, 1)}° · cos θ = ${fmt(cosT, 3)}`);
      addReadout(ctx, [
        ["Angle θ", `${fmt(deg, 1)}°`, "var(--vec-svg-violet)"],
        ["cos θ", fmt(cosT, 3), cosT >= 0 ? "var(--vec-svg-green)" : "var(--vec-svg-coral)"],
        ["Dot a·b", fmt(dot, 2)],
      ]);
    }

    const angChips = ctx.chipGroup([["0", "0°"], ["60", "60°"], ["90", "90°"], ["120", "120°"], ["180", "180°"]], "60", (val) => {
      const r = (Number(val) * Math.PI) / 180;
      a = [3, 0];
      b = [Math.round(3 * Math.cos(r) * 10) / 10, Math.round(3 * Math.sin(r) * 10) / 10];
      ctx.sfx.chime();
      render();
    });
    ctx.controls.append(angChips);
    render();
  }

  // 3.3 (Preserved): Polar Compass & Orthogonal Components
  function mountComponentsCompass(ctx) {
    const svg = ctx.svg("Polar compass rings and horizontal vertical components", "0 0 640 400");
    ctx.stage.append(svg);

    let r = 3.2;
    let deg = 37;
    let showLegs = true;
    let snap15 = false;

    const ox = 320;
    const oy = 200;
    const sc = 40;
    const toPx = (x) => ox + x * sc;
    const toPy = (y) => oy - y * sc;

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const hTip = ctx.handle(handleLayer, toPx(r * Math.cos((deg * Math.PI) / 180)), toPy(r * Math.sin((deg * Math.PI) / 180)), {
      color: "var(--vec-svg-blue)",
      r: 13,
      hitR: 26,
      label: "⛵",
      pulse: true,
      attrs: { "aria-label": "Drag boat polar vector tip" },
      onDrag: {
        onMove: (px, py) => {
          const gx = (px - ox) / sc;
          const gy = (oy - py) / sc;
          r = clamp(Math.round(Math.hypot(gx, gy) * 10) / 10, 0.4, 4.0);
          let a = ((Math.atan2(gy, gx) * 180) / Math.PI + 360) % 360;
          deg = snap15 ? Math.round(a / 15) * 15 : Math.round(a);
          if (deg >= 360) deg = 0;
          ctx.sfx.tone(240 + r * 55, 0.04);
          render();
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      for (const ring of [1, 2, 3, 4]) {
        ctx.shape(drawLayer, "circle", { cx: ox, cy: oy, r: ring * sc, fill: "none", stroke: "var(--vec-svg-grid)", "stroke-width": ring === 1 ? 1.6 : 1.2, "stroke-dasharray": ring % 2 === 1 ? "4 4" : "" });
      }
      ctx.shape(drawLayer, "line", { x1: ox - 180, y1: oy, x2: ox + 180, y2: oy, stroke: "var(--vec-svg-axis)", "stroke-width": 1.6 });
      ctx.shape(drawLayer, "line", { x1: ox, y1: oy - 172, x2: ox, y2: oy + 172, stroke: "var(--vec-svg-axis)", "stroke-width": 1.6 });

      placeLabel(ctx, drawLayer, ox + 190, oy + 5, "E 0°", "var(--vec-svg-muted)", "start", 12);
      placeLabel(ctx, drawLayer, ox, oy - 180, "N 90°", "var(--vec-svg-muted)", "middle", 12);
      placeLabel(ctx, drawLayer, ox - 188, oy + 5, "W 180°", "var(--vec-svg-muted)", "end", 12);
      placeLabel(ctx, drawLayer, ox, oy + 188, "S 270°", "var(--vec-svg-muted)", "middle", 12);

      const rad = (deg * Math.PI) / 180;
      const vx = r * Math.cos(rad);
      const vy = r * Math.sin(rad);

      if (deg > 2) {
        const arcR = 30;
        const ex = ox + arcR * Math.cos(rad);
        const ey = oy - arcR * Math.sin(rad);
        const largeArc = deg > 180 ? 1 : 0;
        ctx.shape(drawLayer, "path", { d: `M ${ox + arcR} ${oy} A ${arcR} ${arcR} 0 ${largeArc} 0 ${ex.toFixed(1)} ${ey.toFixed(1)}`, fill: "none", stroke: "var(--vec-svg-violet)", "stroke-width": 2.8 });
      }

      if (showLegs) {
        ctx.shape(drawLayer, "polygon", { points: `${ox},${oy} ${toPx(vx)},${oy} ${toPx(vx)},${toPy(vy)}`, fill: "var(--vec-svg-green-fill)", stroke: "none" });
        drawArrow(ctx, drawLayer, ox, oy, toPx(vx), oy, "var(--vec-svg-amber-stroke)", { width: 4 });
        drawArrow(ctx, drawLayer, toPx(vx), oy, toPx(vx), toPy(vy), "var(--vec-svg-green)", { width: 4 });
      }

      drawArrow(ctx, drawLayer, ox, oy, toPx(vx), toPy(vy), "var(--vec-svg-blue)", { width: 5.5 });
      moveHandle(hTip, toPx(vx), toPy(vy));

      ctx.status(`r = ${fmt(r, 1)}, θ = ${deg}° → (${fmt(vx, 2)}, ${fmt(vy, 2)})`);
      addReadout(ctx, [
        ["Polar (r, θ)", `${fmt(r, 1)} ∠ ${deg}°`, "var(--vec-svg-blue)"],
        ["East r cos θ", fmt(vx, 2), "var(--vec-svg-amber)"],
        ["North r sin θ", fmt(vy, 2), "var(--vec-svg-green)"],
      ]);
    }

    const legsBtn = ctx.btn("📐 Hide E/N Legs", () => { showLegs = !showLegs; legsBtn.textContent = showLegs ? "📐 Hide E/N Legs" : "📐 Show E/N Legs"; legsBtn.setAttribute("aria-pressed", String(showLegs)); ctx.sfx.pop(); render(); }, { pressed: true, className: "vec-btn-mint" });
    const snapBtn = ctx.btn("🧲 Snap 15°", () => { snap15 = !snap15; if (snap15) deg = Math.round(deg / 15) * 15; snapBtn.setAttribute("aria-pressed", String(snap15)); ctx.sfx.pop(); render(); }, { pressed: false, className: "vec-btn-sky" });
    ctrlRow(ctx, [legsBtn, snapBtn]);

    const angleChips = ctx.chipGroup([["0", "0°"], ["30", "30°"], ["45", "45°"], ["60", "60°"], ["135", "135°"]], "37", (val) => { deg = Number(val); render(); });
    ctx.controls.append(angleChips);
    render();
  }

  // 3.4: 2D Parametric Projectile Vectors (Graph Workbench + Velocity Vector Overlay)
  function mountProjectileVectors(ctx) {
    let v0x = 5.5;
    let v0y = 7.5;
    let g = 9.8;
    let tFrac = 0.45;
    let playing = false;

    const svg = ctx.svg("Parametric projectile curve r(t) with live velocity and gravity vectors", "0 0 640 400");
    ctx.stage.append(svg);

    const ox = 72;
    const oy = 340;
    const scX = 48;
    const scY = 48;
    const toPx = (x) => ox + x * scX;
    const toPy = (y) => oy - y * scY;

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const hV0 = ctx.handle(handleLayer, toPx(v0x * 0.25), toPy(v0y * 0.25), {
      color: "var(--vec-svg-blue)",
      r: 12,
      hitR: 25,
      label: "v₀",
      pulse: true,
      attrs: { "aria-label": "Drag launch velocity vector v0" },
      onDrag: {
        onMove: (px, py) => {
          v0x = clamp((px - ox) / (scX * 0.25), 2.0, 9.5);
          v0y = clamp((oy - py) / (scY * 0.25), 2.5, 10.5);
          render();
        },
      },
    });

    const hRocket = ctx.handle(handleLayer, ox, oy, {
      color: "var(--vec-svg-green)",
      r: 12,
      hitR: 25,
      label: "🚀",
      attrs: { "aria-label": "Scrub projectile along flight path" },
      onDrag: {
        onStart: () => { playing = false; },
        onMove: (px) => {
          const tFlight = Math.max(0.2, (2 * v0y) / g);
          const xMax = Math.max(0.5, v0x * tFlight);
          tFrac = clamp((px - ox) / (scX * xMax), 0.02, 0.98);
          render();
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      drawGrid(ctx, drawLayer, { ox, oy, sx: scX, sy: scY, xMin: 0, xMax: 10, yMin: 0, yMax: 6 });

      const tFlight = (2 * v0y) / g;
      const pts = [];
      for (let i = 0; i <= 48; i++) {
        const ti = (i / 48) * tFlight;
        const rx = v0x * ti;
        const ry = v0y * ti - 0.5 * g * ti * ti;
        pts.push(`${fmt(toPx(rx), 1)},${fmt(toPy(ry), 1)}`);
      }
      ctx.shape(drawLayer, "polyline", { points: pts.join(" "), fill: "none", stroke: "var(--vec-svg-violet)", "stroke-width": 3, "stroke-dasharray": "6 4" });

      const t = tFrac * tFlight;
      const rx = v0x * t;
      const ry = Math.max(0, v0y * t - 0.5 * g * t * t);
      const vx = v0x;
      const vy = v0y - g * t;

      // Launch velocity arrow
      drawArrow(ctx, drawLayer, ox, oy, toPx(v0x * 0.25), toPy(v0y * 0.25), "var(--vec-svg-blue)", { width: 4.5, opacity: 0.7 });
      // Current velocity components & total v(t)
      const cx = toPx(rx), cy = toPy(ry);
      drawArrow(ctx, drawLayer, cx, cy, cx + vx * 12, cy, "var(--vec-svg-amber-stroke)", { width: 3.5, dash: "4 3" });
      drawArrow(ctx, drawLayer, cx, cy, cx, cy - vy * 12, "var(--vec-svg-coral)", { width: 3.5, dash: "4 3" });
      drawArrow(ctx, drawLayer, cx, cy, cx + vx * 12, cy - vy * 12, "var(--vec-svg-green)", { width: 5 });

      moveHandle(hV0, toPx(v0x * 0.25), toPy(v0y * 0.25));
      moveHandle(hRocket, cx, cy);

      const speed = Math.hypot(vx, vy);
      ctx.status(`t = ${fmt(t, 2)}s · v(t) = (${fmt(vx, 1)}, ${fmt(vy, 1)}) m/s`);
      addReadout(ctx, [
        ["Pos r(t)", `(${fmt(rx, 1)}, ${fmt(ry, 1)}) m`],
        ["Vel v(t)", `(${fmt(vx, 1)}, ${fmt(vy, 1)})`, "var(--vec-svg-green)"],
        ["Speed ‖v‖", `${fmt(speed, 2)} m/s`, "var(--vec-svg-blue)"],
      ]);
    }

    if (window.StemEngines?.common?.rafLoop) {
      window.StemEngines.common.rafLoop(ctx, (dt) => {
        if (!playing) return;
        tFrac += dt * 0.45;
        if (tFrac > 1) tFrac = 0.02;
        render();
      });
    }

    ctrlRow(ctx, [
      ctx.btn("⏯ Play Flight", () => { playing = !playing; ctx.sfx.pop(); }, { primary: true, className: "vec-btn-mint" }),
      ctx.btn("Peak (v_y=0)", () => { playing = false; tFrac = 0.5; ctx.sfx.chime(); render(); }, { className: "vec-btn-sky" }),
      ctx.btn("45° Max Range", () => { v0x = 6.5; v0y = 6.5; ctx.sfx.pop(); render(); }, { className: "vec-btn-amber" }),
    ]);

    render();
  }

  // 3.5: Work W = F · d
  function mountWorkForceDisplacement(ctx) {
    const svg = ctx.svg("Pulling sled along ramp showing work as dot product F dot d", "0 0 640 400");
    ctx.stage.append(svg);

    let d = [4.0, 1.5];
    let F = [2.8, 2.2];

    const ox = 110;
    const oy = 290;
    const sc = 48;
    const toPx = (x) => ox + x * sc;
    const toPy = (y) => oy - y * sc;

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const hD = ctx.handle(handleLayer, toPx(d[0]), toPy(d[1]), {
      color: "var(--vec-svg-amber-stroke)",
      r: 12,
      hitR: 25,
      label: "d",
      attrs: { "aria-label": "Drag displacement vector d" },
      onDrag: {
        onMove: (px, py) => {
          const nx = clamp(Math.round(((px - ox) / sc) * 4) / 4, 1.0, 9.0);
          const ny = clamp(Math.round(((oy - py) / sc) * 4) / 4, -1.0, 4.5);
          d = [nx, ny];
          render();
        },
      },
    });

    const hF = ctx.handle(handleLayer, toPx(F[0]), toPy(F[1]), {
      color: "var(--vec-svg-blue)",
      r: 13,
      hitR: 26,
      label: "F",
      pulse: true,
      attrs: { "aria-label": "Drag force vector F" },
      onDrag: {
        onMove: (px, py) => {
          F = [clamp(Math.round(((px - ox) / sc) * 4) / 4, -3.5, 6.0), clamp(Math.round(((oy - py) / sc) * 4) / 4, -2.0, 4.5)];
          render();
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      drawGrid(ctx, drawLayer, { ox, oy, sx: sc, sy: sc, xMin: -2, xMax: 10, yMin: -2, yMax: 5 });

      const lenD = Math.max(0.2, Math.hypot(d[0], d[1]));
      const ud = [d[0] / lenD, d[1] / lenD];
      const work = F[0] * d[0] + F[1] * d[1];
      const fAlong = F[0] * ud[0] + F[1] * ud[1];
      const proj = [fAlong * ud[0], fAlong * ud[1]];

      const col = Math.abs(work) < 0.15 ? "var(--vec-svg-violet)" : work > 0 ? "var(--vec-svg-green)" : "var(--vec-svg-coral)";

      ctx.shape(drawLayer, "line", { x1: toPx(F[0]), y1: toPy(F[1]), x2: toPx(proj[0]), y2: toPy(proj[1]), stroke: col, "stroke-width": 2.4, "stroke-dasharray": "5 4" });
      drawArrow(ctx, drawLayer, ox, oy, toPx(d[0]), toPy(d[1]), "var(--vec-svg-amber-stroke)", { width: 5.5 });
      drawArrow(ctx, drawLayer, ox, oy, toPx(proj[0]), toPy(proj[1]), col, { width: 8, opacity: 0.7 });
      drawArrow(ctx, drawLayer, ox, oy, toPx(F[0]), toPy(F[1]), "var(--vec-svg-blue)", { width: 5.5 });

      ctx.shape(drawLayer, "text", { x: ox, y: oy + 6, "text-anchor": "middle", "font-size": 22 }, "🛷");

      moveHandle(hD, toPx(d[0]), toPy(d[1]));
      moveHandle(hF, toPx(F[0]), toPy(F[1]));

      ctx.status(Math.abs(work) < 0.15 ? "90° Lift! Perpendicular force does W ≈ 0 J!" : work > 0 ? `Positive Work W = +${fmt(work, 1)} J speeds up!` : `Braking Work W = ${fmt(work, 1)} J slows down!`, Math.abs(work) < 0.15 ? "warn" : work > 0 ? "good" : "danger");
      addReadout(ctx, [
        ["Work W = F·d", `${fmt(work, 2)} J`, col],
        ["F along d", `${fmt(fAlong, 2)} N`],
        ["Distance ‖d‖", `${fmt(lenD, 2)} m`],
      ]);
    }

    const workChips = ctx.chipGroup([["pull", "Pull Forward"], ["lift", "90° Zero Work"], ["brake", "Brake Back"]], "pull", (val) => {
      d = [4.0, 0.0];
      if (val === "pull") F = [3.0, 1.5];
      else if (val === "lift") F = [0.0, 3.0];
      else F = [-2.5, 1.0];
      ctx.sfx.pop();
      render();
    });
    ctx.controls.append(workChips);
    render();
  }

  // 3.6: 2D Determinant Area Parallelogram
  function mountDeterminantArea(ctx) {
    const svg = ctx.svg("2D determinant signed area parallelogram of columns u and v", "0 0 640 400");
    ctx.stage.append(svg);

    let u = [3.0, 0.5];
    let v = [1.0, 2.5];

    const ox = 320;
    const oy = 215;
    const sc = 42;
    const toPx = (x) => ox + x * sc;
    const toPy = (y) => oy - y * sc;

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const hu = ctx.handle(handleLayer, toPx(u[0]), toPy(u[1]), {
      color: "var(--vec-svg-blue)",
      r: 12,
      hitR: 25,
      label: "u",
      attrs: { "aria-label": "Drag column vector u" },
      onDrag: {
        onMove: (px, py) => {
          u = [clamp(Math.round(((px - ox) / sc) * 2) / 2, -5, 5), clamp(Math.round(((oy - py) / sc) * 2) / 2, -3.5, 3.5)];
          render();
        },
      },
    });

    const hv = ctx.handle(handleLayer, toPx(v[0]), toPy(v[1]), {
      color: "var(--vec-svg-amber-stroke)",
      r: 12,
      hitR: 25,
      label: "v",
      pulse: true,
      attrs: { "aria-label": "Drag column vector v" },
      onDrag: {
        onMove: (px, py) => {
          v = [clamp(Math.round(((px - ox) / sc) * 2) / 2, -5, 5), clamp(Math.round(((oy - py) / sc) * 2) / 2, -3.5, 3.5)];
          render();
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      drawGrid(ctx, drawLayer, { ox, oy, sx: sc, sy: sc, xMin: -5, xMax: 5, yMin: -3, yMax: 4 });

      const det = u[0] * v[1] - u[1] * v[0];
      const zero = Math.abs(det) < 0.08;
      const fill = zero ? "var(--vec-svg-violet-fill)" : det > 0 ? "var(--vec-svg-green-fill)" : "var(--vec-svg-coral-fill)";
      const stroke = zero ? "var(--vec-svg-violet)" : det > 0 ? "var(--vec-svg-green)" : "var(--vec-svg-coral)";

      ctx.shape(drawLayer, "polygon", {
        points: `${ox},${oy} ${toPx(u[0])},${toPy(u[1])} ${toPx(u[0] + v[0])},${toPy(u[1] + v[1])} ${toPx(v[0])},${toPy(v[1])}`,
        fill,
        stroke,
        "stroke-width": 2.4,
      });

      drawArrow(ctx, drawLayer, ox, oy, toPx(u[0]), toPy(u[1]), "var(--vec-svg-blue)", { width: 5.5 });
      drawArrow(ctx, drawLayer, ox, oy, toPx(v[0]), toPy(v[1]), "var(--vec-svg-amber-stroke)", { width: 5.5 });

      callout(ctx, drawLayer, toPx((u[0] + v[0]) * 0.5), toPy((u[1] + v[1]) * 0.5), `det = ${fmt(det, 2)}`, { stroke, color: stroke, fontSize: 12 });

      moveHandle(hu, toPx(u[0]), toPy(u[1]));
      moveHandle(hv, toPx(v[0]), toPy(v[1]));

      ctx.status(zero ? "Collapsed! Collinear columns give det = 0!" : det > 0 ? `CCW orientation: positive area det = +${fmt(det, 2)}` : `CW flip: negative signed area det = ${fmt(det, 2)}`, zero ? "warn" : det > 0 ? "good" : "danger");
      addReadout(ctx, [
        ["det [u v]", fmt(det, 2), stroke],
        ["Area |det|", fmt(Math.abs(det), 2)],
        ["Orientation", zero ? "Collinear (0)" : det > 0 ? "CCW (+)" : "CW (−)", stroke],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Shear v += u", () => { v = [clamp(v[0] + u[0] * 0.5, -5, 5), clamp(v[1] + u[1] * 0.5, -3.5, 3.5)]; ctx.sfx.whoosh(); render(); }, { className: "vec-btn-sky" }),
      ctx.btn("⇄ Swap u ↔ v", () => { [u, v] = [v, u]; ctx.sfx.chime(); render(); }, { className: "vec-btn-violet" }),
      ctx.btn("↺ Reset", () => { u = [3.0, 0.5]; v = [1.0, 2.5]; ctx.sfx.pop(); render(); }, { className: "vec-btn-mint" }),
    ]);

    render();
  }

  // 3.7 (Preserved): Linear Combinations & Span
  function mountLinearComboBasis(ctx) {
    const svg = ctx.svg("Parallelogram linear combination c1 u plus c2 v reaching target flag", "0 0 640 400");
    ctx.stage.append(svg);

    const bases = {
      skew: { u: [2, 0.5], v: [0.5, 2], flag: [3.5, 3.0] },
      shear: { u: [2, 0], v: [1, 1.5], flag: [4.0, 3.0] },
      slanted: { u: [2, 1], v: [-1, 1.5], flag: [2.0, 3.5] },
    };

    let u = [...bases.skew.u];
    let v = [...bases.skew.v];
    let flag = [...bases.skew.flag];
    let c1 = 1.0;
    let c2 = 0.5;
    let hitBefore = false;

    const ox = 320;
    const oy = 225;
    const sc = 38;
    const toPx = (x) => ox + x * sc;
    const toPy = (y) => oy - y * sc;

    const clipAttr = makeClip(ctx, svg, "vec-u3-lcb-clip");
    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    function solveCoords(px, py) {
      const tx = (px - ox) / sc;
      const ty = (oy - py) / sc;
      const det = u[0] * v[1] - u[1] * v[0];
      if (Math.abs(det) < 0.1) return;
      c1 = clamp(Math.round(((tx * v[1] - ty * v[0]) / det) * 4) / 4, -2.5, 2.5);
      c2 = clamp(Math.round(((u[0] * ty - u[1] * tx) / det) * 4) / 4, -2.5, 2.5);
    }

    const hP = ctx.handle(handleLayer, toPx(c1 * u[0] + c2 * v[0]), toPy(c1 * u[1] + c2 * v[1]), {
      color: "var(--vec-svg-green)",
      r: 13,
      hitR: 26,
      label: "P",
      pulse: true,
      attrs: { "aria-label": "Drag linear combination tip P" },
      onDrag: {
        onMove: (px, py) => {
          solveCoords(px, py);
          ctx.sfx.tone(240 + (Math.abs(c1) + Math.abs(c2)) * 45, 0.04);
          render();
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      drawGrid(ctx, drawLayer, { ox, oy, sx: sc, sy: sc, xMin: -6, xMax: 6, yMin: -3, yMax: 4 });

      const skewGrid = ctx.shape(drawLayer, "g", { "clip-path": clipAttr });
      for (let i = -3; i <= 3; i++) {
        ctx.shape(skewGrid, "line", { x1: toPx(i * v[0] - 3 * u[0]), y1: toPy(i * v[1] - 3 * u[1]), x2: toPx(i * v[0] + 3 * u[0]), y2: toPy(i * v[1] + 3 * u[1]), stroke: "var(--vec-svg-blue)", "stroke-width": 0.9, opacity: 0.22 });
        ctx.shape(skewGrid, "line", { x1: toPx(i * u[0] - 3 * v[0]), y1: toPy(i * u[1] - 3 * v[1]), x2: toPx(i * u[0] + 3 * v[0]), y2: toPy(i * u[1] + 3 * v[1]), stroke: "var(--vec-svg-amber-stroke)", "stroke-width": 0.9, opacity: 0.22 });
      }

      const p1x = c1 * u[0], p1y = c1 * u[1];
      const p2x = c2 * v[0], p2y = c2 * v[1];
      const px = p1x + p2x, py = p1y + p2y;

      ctx.shape(drawLayer, "polygon", { points: `${ox},${oy} ${toPx(p1x)},${toPy(p1y)} ${toPx(px)},${toPy(py)} ${toPx(p2x)},${toPy(p2y)}`, fill: "var(--vec-svg-green-fill)", stroke: "none" });
      drawArrow(ctx, drawLayer, ox, oy, toPx(u[0]), toPy(u[1]), "var(--vec-svg-blue)", { width: 3, opacity: 0.5 });
      drawArrow(ctx, drawLayer, ox, oy, toPx(v[0]), toPy(v[1]), "var(--vec-svg-amber-stroke)", { width: 3, opacity: 0.5 });
      drawArrow(ctx, drawLayer, ox, oy, toPx(p1x), toPy(p1y), "var(--vec-svg-blue)", { width: 5 });
      drawArrow(ctx, drawLayer, toPx(p1x), toPy(p1y), toPx(px), toPy(py), "var(--vec-svg-amber-stroke)", { width: 5 });

      const dist = Math.hypot(px - flag[0], py - flag[1]);
      const reached = dist < 0.2;
      ctx.shape(drawLayer, "circle", { cx: toPx(flag[0]), cy: toPy(flag[1]), r: reached ? 24 : 18, fill: reached ? "var(--vec-svg-green-fill)" : "var(--vec-svg-violet-fill)", stroke: reached ? "var(--vec-svg-green)" : "var(--vec-svg-violet)", "stroke-width": 2.5 });
      ctx.shape(drawLayer, "text", { x: toPx(flag[0]), y: toPy(flag[1]) + 8, "text-anchor": "middle", "font-size": 22 }, "🚩");

      drawArrow(ctx, drawLayer, ox, oy, toPx(px), toPy(py), "var(--vec-svg-green)", { width: 3.5, dash: "5 4" });
      moveHandle(hP, toPx(px), toPy(py));

      if (reached && !hitBefore) ctx.sfx.win();
      hitBefore = reached;

      ctx.status(reached ? `Flag captured! ${fmt(c1, 2)}u + ${fmt(c2, 2)}v` : `Path: ${fmt(c1, 2)}u + ${fmt(c2, 2)}v · Gap ${fmt(dist, 2)}`, reached ? "good" : "");
      addReadout(ctx, [
        ["Weights (c₁,c₂)", `(${fmt(c1, 2)}, ${fmt(c2, 2)})`, "var(--vec-svg-green)"],
        ["Point P", `(${fmt(px, 2)}, ${fmt(py, 2)})`],
        ["Flag Goal", `(${fmt(flag[0], 1)}, ${fmt(flag[1], 1)})`, "var(--vec-svg-violet)"],
      ]);
    }

    const basisChips = ctx.chipGroup([["skew", "Skew"], ["shear", "Shear"], ["slanted", "Slanted"]], "skew", (val) => {
      u = [...bases[val].u];
      v = [...bases[val].v];
      flag = [...bases[val].flag];
      c1 = 1; c2 = 0.5; hitBefore = false;
      render();
    });
    ctx.controls.append(basisChips);

    ctrlRow(ctx, [
      ctx.btn("c₁ −", () => { c1 = clamp(c1 - 0.5, -2.5, 2.5); ctx.sfx.pop(); render(); }, { className: "vec-btn-sky", ariaLabel: "Decrease c1 by 0.5" }),
      ctx.btn("c₁ +", () => { c1 = clamp(c1 + 0.5, -2.5, 2.5); ctx.sfx.pop(); render(); }, { className: "vec-btn-sky", ariaLabel: "Increase c1 by 0.5" }),
      ctx.btn("c₂ −", () => { c2 = clamp(c2 - 0.5, -2.5, 2.5); ctx.sfx.pop(); render(); }, { className: "vec-btn-amber", ariaLabel: "Decrease c2 by 0.5" }),
      ctx.btn("c₂ +", () => { c2 = clamp(c2 + 0.5, -2.5, 2.5); ctx.sfx.pop(); render(); }, { className: "vec-btn-amber", ariaLabel: "Increase c2 by 0.5" }),
    ]);

    ctrlRow(ctx, [
      ctx.btn("🎯 Solve Flag", () => {
        const det = u[0] * v[1] - u[1] * v[0];
        if (Math.abs(det) > 0.1) {
          c1 = clamp((flag[0] * v[1] - flag[1] * v[0]) / det, -2.5, 2.5);
          c2 = clamp((u[0] * flag[1] - u[1] * flag[0]) / det, -2.5, 2.5);
        }
        render();
      }, { className: "vec-btn-mint" }),
      ctx.btn("🚩 Move Flag", () => {
        const kc1 = [1.5, -1, 2, 0.5][Math.floor(Math.random() * 4)];
        const kc2 = [1, 1.5, -1, 2][Math.floor(Math.random() * 4)];
        flag = [Math.round((kc1 * u[0] + kc2 * v[0]) * 4) / 4, Math.round((kc1 * u[1] + kc2 * v[1]) * 4) / 4];
        hitBefore = false;
        ctx.sfx.whoosh();
        render();
      }, { className: "vec-btn-violet" }),
    ]);

    render();
  }

  // 3.8 (Preserved): Gram-Schmidt Perpendicularizer
  function mountGramSchmidtPerp(ctx) {
    const svg = ctx.svg("Gram-Schmidt orthogonalization subtracting projection onto v1", "0 0 640 400");
    ctx.stage.append(svg);

    let v1 = [2.6, 0.7];
    let v2 = [1.6, 2.2];
    let step = 1;

    const ox = 310;
    const oy = 235;
    const sc = 48;
    const toPx = (x) => ox + x * sc;
    const toPy = (y) => oy - y * sc;

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const h1 = ctx.handle(handleLayer, toPx(v1[0]), toPy(v1[1]), {
      color: "var(--vec-svg-blue)",
      r: 12,
      hitR: 25,
      label: "v₁",
      attrs: { "aria-label": "Drag vector v1" },
      onDrag: {
        onMove: (px, py) => {
          const nx = clamp((px - ox) / sc, -4.5, 4.5);
          const ny = clamp((oy - py) / sc, -2.5, 3.5);
          if (Math.hypot(nx, ny) < 0.5) return;
          v1 = [Math.round(nx * 10) / 10, Math.round(ny * 10) / 10];
          ctx.sfx.tone(240 + Math.hypot(nx, ny) * 35, 0.04);
          render();
        },
      },
    });

    const h2 = ctx.handle(handleLayer, toPx(v2[0]), toPy(v2[1]), {
      color: "var(--vec-svg-amber-stroke)",
      r: 12,
      hitR: 25,
      label: "v₂",
      pulse: true,
      attrs: { "aria-label": "Drag vector v2" },
      onDrag: {
        onMove: (px, py) => {
          const nx = clamp((px - ox) / sc, -4.5, 4.5);
          const ny = clamp((oy - py) / sc, -2.5, 3.5);
          if (Math.hypot(nx, ny) < 0.5) return;
          v2 = [Math.round(nx * 10) / 10, Math.round(ny * 10) / 10];
          ctx.sfx.tone(280 + Math.hypot(nx, ny) * 35, 0.04);
          render();
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      drawGrid(ctx, drawLayer, { ox, oy, sx: sc, sy: sc, xMin: -5, xMax: 5, yMin: -2, yMax: 4 });

      const n1 = Math.max(0.4, Math.hypot(v1[0], v1[1]));
      const e1 = [v1[0] / n1, v1[1] / n1];
      const dot12 = v2[0] * e1[0] + v2[1] * e1[1];
      const proj = [dot12 * e1[0], dot12 * e1[1]];
      const w2 = [v2[0] - proj[0], v2[1] - proj[1]];
      const nw2 = Math.hypot(w2[0], w2[1]);
      const dep = nw2 < 0.12;
      const e2 = dep ? [0, 0] : [w2[0] / nw2, w2[1] / nw2];

      if (step === 2) {
        ctx.shape(drawLayer, "circle", { cx: ox, cy: oy, r: sc, fill: "none", stroke: "var(--vec-svg-violet)", "stroke-width": 2, "stroke-dasharray": "5 4" });
      }

      drawArrow(ctx, drawLayer, ox, oy, toPx(v1[0]), toPy(v1[1]), "var(--vec-svg-blue)", { width: step === 2 ? 3 : 5, opacity: step === 2 ? 0.45 : 1 });
      drawArrow(ctx, drawLayer, ox, oy, toPx(v2[0]), toPy(v2[1]), "var(--vec-svg-amber-stroke)", { width: step >= 1 ? 3 : 5, opacity: step >= 1 ? 0.45 : 1 });
      drawArrow(ctx, drawLayer, ox, oy, toPx(proj[0]), toPy(proj[1]), "var(--vec-svg-coral)", { width: 3.5, dash: "5 4", opacity: 0.8 });
      ctx.shape(drawLayer, "line", { x1: toPx(v2[0]), y1: toPy(v2[1]), x2: toPx(proj[0]), y2: toPy(proj[1]), stroke: "var(--vec-svg-coral)", "stroke-width": 2, "stroke-dasharray": "4 4" });

      if (step === 1 && !dep) {
        drawArrow(ctx, drawLayer, ox, oy, toPx(w2[0]), toPy(w2[1]), "var(--vec-svg-green)", { width: 5.5 });
        placeLabel(ctx, drawLayer, toPx(w2[0]) + (w2[0] <= 0.15 ? -18 : 18), toPy(w2[1]) - 8, "w₂ ⟂ v₁", "var(--vec-svg-green)", w2[0] <= 0.15 ? "end" : "start");
      } else if (step === 2 && !dep) {
        drawArrow(ctx, drawLayer, ox, oy, toPx(e1[0]), toPy(e1[1]), "var(--vec-svg-blue)", { width: 5.5 });
        drawArrow(ctx, drawLayer, ox, oy, toPx(e2[0]), toPy(e2[1]), "var(--vec-svg-green)", { width: 5.5 });
        placeLabel(ctx, drawLayer, toPx(e1[0]) + 14, toPy(e1[1]) + 18, "e₁", "var(--vec-svg-blue)", "start");
        placeLabel(ctx, drawLayer, toPx(e2[0]) + (e2[0] <= 0.15 ? -16 : 16), toPy(e2[1]) - 8, "e₂", "var(--vec-svg-green)", e2[0] <= 0.15 ? "end" : "start");
      }

      if (step >= 1 && !dep) {
        const sz = 10;
        const p1 = `${(ox + e1[0] * sz).toFixed(1)},${(oy - e1[1] * sz).toFixed(1)}`;
        const p2 = `${(ox + (e1[0] + e2[0]) * sz).toFixed(1)},${(oy - (e1[1] + e2[1]) * sz).toFixed(1)}`;
        const p3 = `${(ox + e2[0] * sz).toFixed(1)},${(oy - e2[1] * sz).toFixed(1)}`;
        ctx.shape(drawLayer, "polyline", { points: `${p1} ${p2} ${p3}`, fill: "none", stroke: "var(--vec-svg-green)", "stroke-width": 2 });
      }

      moveHandle(h1, toPx(v1[0]), toPy(v1[1]));
      moveHandle(h2, toPx(v2[0]), toPy(v2[1]));

      if (dep) ctx.status("v₁ and v₂ are parallel — pull v₂ off the line!", "warn");
      else if (step === 0) ctx.status(`Projection along v₁ is ${fmt(dot12, 2)} · Ready to subtract!`);
      else if (step === 1) ctx.status(`Subtracted proj! w₂ ⟂ v₁ (dot = 0.00)`, "good");
      else ctx.status(`Orthonormal frame {e₁, e₂}: ‖e₁‖=1, ‖e₂‖=1, e₁·e₂=0`, "good");

      const shownDot = step === 0 ? v1[0] * v2[0] + v1[1] * v2[1] : dep ? 0 : e1[0] * e2[0] + e1[1] * e2[1];
      addReadout(ctx, [
        ["Proj coeff", fmt(dot12, 2), "var(--vec-svg-coral)"],
        [step === 0 ? "v₁ · v₂" : step === 2 ? "e₁ · e₂" : "e₁ · w₂", fmt(shownDot, 2), step >= 1 && !dep ? "var(--vec-svg-green)" : null],
        [step === 2 ? "‖e₁‖, ‖e₂‖" : "‖w₂‖", step === 2 ? (dep ? "1.00, 0" : "1.00, 1.00") : fmt(nw2, 2)],
      ]);
    }

    const stepChips = ctx.chipGroup([["0", "1. Raw"], ["1", "2. Subtract Proj"], ["2", "3. Normalize"]], "1", (val) => {
      step = Number(val);
      if (step >= 1) ctx.sfx.chime();
      render();
    });
    ctx.controls.append(stepChips);
    ctrlRow(ctx, [
      ctx.btn("Nearly Parallel", () => { v1 = [2.6, 0.7]; v2 = [2.2, 1.0]; ctx.sfx.whoosh(); render(); }, { className: "vec-btn-amber" }),
      ctx.btn("↺ Reset", () => { v1 = [2.6, 0.7]; v2 = [1.6, 2.2]; step = 1; stepChips.setValue("1"); ctx.sfx.pop(); render(); }, { className: "vec-btn-mint" }),
    ]);

    render();
  }

  S.registerUnit("vectors", "u3-dot-span-gram", [
    {
      id: "dot-product-flashlight",
      tier: "hs",
      icon: "🔦",
      title: "Dot Product Shadow",
      prompt: "Swing arrow a above arrow b and watch the flashlight shadow grow or vanish!",
      speech: {
        en: "Swing arrow a above arrow b and watch the flashlight shadow grow or vanish!",
        fr: "Fais pivoter la flèche a au-dessus de b et observe l'ombre grandir ou disparaître !",
        zh: "在箭头 b 上方摆动箭头 a，看看手电筒的投影怎样变长或消失！",
        yue: "喺箭嘴 b 上面擺動箭嘴 a，睇下電筒照落嚟嘅影子點樣變長或者消失！",
      },
      biggerIdea: {
        summary: "Imagine shining a flashlight straight down onto arrow b. The dot product checks how much the two arrows pull together—same way is positive, ninety degrees is zero, backward is negative!",
        formula: "a · b = a_x b_x + a_y b_y = ‖a‖‖b‖ cos θ",
        note: "Orthogonal vectors satisfy a · b = 0. Dividing a · b by ‖b‖ gives the signed scalar projection of a onto b.",
      },
      mount: (ctx) => mountDotProductFlashlight(wrapCtx(ctx)),
    },
    {
      id: "angle-between-vectors",
      tier: "hs",
      icon: "📐",
      title: "Angle Between Vectors",
      prompt: "Drag arrows a and b to sweep the angle wedge and watch the cos θ meter rise and fall!",
      speech: {
        en: "Drag both arrows to see how their dot product measures the cosine of the angle between them!",
        fr: "Déplace les deux flèches pour voir le produit scalaire mesurer le cosinus de leur angle !",
        zh: "拖动两条箭头，观察点积怎样精确量出它们夹角的余弦值！",
        yue: "拉動兩條箭嘴，睇下點積點樣量度佢哋夾角嘅餘弦值！",
      },
      biggerIdea: {
        summary: "Normalize two arrows to length 1 and their dot product becomes pure cos θ—reaching +1 when aligned, 0 at right angles, and −1 when opposite!",
        formula: "cos θ = (a · b) / (‖a‖ ‖b‖)",
        note: "This inner-product angle formula extends unchanged to ℝⁿ, complex Hilbert spaces, and high-dimensional embeddings.",
      },
      mount: (ctx) => mountAngleBetweenVectors(wrapCtx(ctx)),
    },
    {
      id: "components-compass",
      tier: "hs",
      icon: "🧭",
      title: "Orthogonal Polar Components",
      prompt: "Sail the boat on the compass rings to split speed into East and North legs!",
      speech: {
        en: "Sail the boat on the compass rings to split speed into East and North legs!",
        fr: "Navigue sur les cercles de la boussole pour décomposer le vecteur en Est et Nord !",
        zh: "在罗盘圆环上移动小船，把速度分解成向东和向北两条直角边！",
        yue: "喺指南針圓環上面移動隻船仔，將速度拆開做向東同向北兩條邊！",
      },
      biggerIdea: {
        summary: "A sailboat cuts diagonally across the water at distance r and compass angle θ. Drop a shadow straight down and sideways to see its East and North pieces!",
        formula: "v = (r cos θ, r sin θ),   r = √(v_x² + v_y²)",
        note: "Polar coordinates (r, θ) and Cartesian components (v_x, v_y) describe the exact same vector via right-triangle trigonometry.",
      },
      mount: (ctx) => mountComponentsCompass(wrapCtx(ctx)),
    },
    {
      id: "projectile-velocity-vectors",
      tier: "hs",
      icon: "🚀",
      title: "Parametric Projectile Vectors",
      prompt: "Drag launch arrow v₀ and scrub the rocket along its arc to watch velocity vector v(t) tilt!",
      speech: {
        en: "Drag the launch arrow and watch horizontal speed stay steady while vertical speed falls under gravity!",
        fr: "Tire la flèche de lancement et observe la vitesse horizontale rester constante sous la gravité !",
        zh: "拖动发射速度箭头，观察水平速度保持不变，而竖直速度在重力作用下不断变化！",
        yue: "拉動發射速度箭嘴，睇下水平速度保持不變，而垂直速度受到重力影響不斷變化！",
      },
      biggerIdea: {
        summary: "Gravity only pulls straight down, so the horizontal side of the velocity arrow never changes! Only the upward piece slows to zero at the peak and dives back down.",
        formula: "r(t) = (v₀ₓ t, v₀_y t − ½ g t²),   v(t) = (v₀ₓ, v₀_y − gt)",
        note: "Independent orthogonal components decouple 2D projectile motion into uniform horizontal drift and constant vertical acceleration.",
      },
      mount: (ctx) => mountProjectileVectors(wrapCtx(ctx)),
    },
    {
      id: "work-force-displacement",
      tier: "hs",
      icon: "🛷",
      title: "Work W = F · d on a Ramp",
      prompt: "Pull the sled with force F along path d—discover when pushing sideways does zero work!",
      speech: {
        en: "Drag force arrow F and path d to see how only the pull along the path does mechanical work!",
        fr: "Déplace la force F et le trajet d pour voir seule la composante parallèle effectuer un travail !",
        zh: "拖动拉力箭头 F 和位移 d，看看只有沿着路径方向的分力才会做功！",
        yue: "拉動拉力箭嘴 F 同位移 d，睇下只有沿住路徑方向嘅分力先會做功！",
      },
      biggerIdea: {
        summary: "Pulling straight ahead transfers maximum energy into the sled. Pulling at ninety degrees lifts without moving it forward, so mechanical work is zero!",
        formula: "W = F · d = ‖F‖ ‖d‖ cos θ",
        note: "Work is the inner product of force and displacement; negative work extracts kinetic energy like friction or braking.",
      },
      mount: (ctx) => mountWorkForceDisplacement(wrapCtx(ctx)),
    },
    {
      id: "determinant-area-parallelogram",
      tier: "hs",
      icon: "💎",
      title: "2D Determinant Area",
      prompt: "Drag columns u and v to watch signed area flip sign when orientation swaps or shear keeps it invariant!",
      speech: {
        en: "Drag u and v to stretch the parallelogram and flip its signed determinant area!",
        fr: "Déplace u et v pour étirer le parallélogramme et inverser le signe du déterminant !",
        zh: "拖动矩阵列向量 u 和 v，观察平行四边形的有向面积和行列式怎样变号或保持不变！",
        yue: "拉動矩陣列向量 u 同 v，睇下平行四邊形嘅有向面積同行列式點樣變號或者保持不變！",
      },
      biggerIdea: {
        summary: "Two arrows form a tilted tile whose signed area is the 2×2 determinant! Sliding v parallel to u shears the tile without changing its area, while swapping u and v flips orientation!",
        formula: "det([u  v]) = u_x v_y − u_y v_x",
        note: "Area is invariant under shears v ↦ v + c u, alternating under swaps, and zero iff u and v are linearly dependent.",
      },
      mount: (ctx) => mountDeterminantArea(wrapCtx(ctx)),
    },
    {
      id: "linear-combo-basis",
      tier: "hs",
      icon: "🎯",
      title: "Linear Combinations & Span",
      prompt: "Walk along tilted basis steps u and v to plant your path right on the flag!",
      speech: {
        en: "Walk along tilted basis steps u and v to plant your path right on the flag!",
        fr: "Marche selon les pas inclinés u et v pour atteindre exactement le drapeau !",
        zh: "沿着倾斜的基向量 u 和 v 迈步，正好走到目标小红旗！",
        yue: "跟住斜斜哋嘅基向量 u 同 v 行，啱啱好行到去目標旗仔嗰度！",
      },
      biggerIdea: {
        summary: "Who says grid streets have to meet at square corners? Any two non-parallel arrows u and v weave a tilted checkerboard that can still reach every point on the map!",
        formula: "P = c₁ u + c₂ v,   [c₁, c₂]ᵀ = [u  v]⁻¹ P",
        note: "Two linearly independent vectors in ℝ² form a basis, guaranteeing unique coordinates (c₁, c₂) for every target.",
      },
      mount: (ctx) => mountLinearComboBasis(wrapCtx(ctx)),
    },
    {
      id: "gram-schmidt-perp",
      tier: "hs",
      icon: "✨",
      title: "Gram-Schmidt 2D",
      prompt: "Shave off the sideways shadow along v₁ until the leftover arrow stands square!",
      speech: {
        en: "Shave off the sideways shadow along v1 until the leftover arrow stands square!",
        fr: "Retire la projection le long de v1 jusqu'à ce que la flèche restante soit perpendiculaire !",
        zh: "把沿着 v1 的投影部分减去，让剩下的箭头正好与 v1 垂直！",
        yue: "將沿住 v1 嘅投影部分減走，等淨低嘅箭嘴啱啱好同 v1 垂直！",
      },
      biggerIdea: {
        summary: "Got two crooked arrows? Subtract the part of the second arrow that leans along the first—what remains stands at an exact ninety-degree corner, ready to shrink to length one!",
        formula: "w₂ = v₂ − (v₂ · e₁) e₁,   eᵢ = wᵢ / ‖wᵢ‖",
        note: "Gram-Schmidt iteratively subtracts orthogonal projections onto previously constructed unit vectors to build an orthonormal basis.",
      },
      mount: (ctx) => mountGramSchmidtPerp(wrapCtx(ctx)),
    },
  ]);
})();
