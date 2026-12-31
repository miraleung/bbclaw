/* Unit 2 (Ages 7–12): Grid Components, Pythagorean Length & Forces (8 chapters). */
(() => {
  const S = window.StemStudio;
  const K = window.BabyVecKit;
  const EC = window.StemEngines?.common;
  const { clamp, safeDiv, fmt, fmtInt, wrapCtx, moveHandle, addReadout, ctrlRow, makeClip, drawGrid, drawArrow, placeLabel, callout } = K;

  // 2.1 (Preserved): Subtraction: Arrow Between Tips (b - a)
  function mountVectorSubtractionGap(ctx) {
    const svg = ctx.svg("Vector subtraction b minus a between arrow tips", "0 0 640 400");
    ctx.stage.append(svg);

    let a = [3, 1];
    let b = [1, 3];
    let mode = "tip";

    const ox = 320;
    const oy = 210;
    const sc = 38;
    const toPx = (x) => ox + x * sc;
    const toPy = (y) => oy - y * sc;

    makeClip(ctx, svg, "vec-u2-sub-clip");
    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const ha = ctx.handle(handleLayer, toPx(a[0]), toPy(a[1]), {
      color: "var(--vec-svg-blue)",
      r: 13,
      hitR: 26,
      label: "a",
      attrs: { "aria-label": "Drag vector a tip" },
      onDrag: {
        onMove: (px, py) => {
          a = [clamp(Math.round(((px - ox) / sc) * 2) / 2, -5, 5), clamp(Math.round(((oy - py) / sc) * 2) / 2, -3.5, 3.5)];
          ctx.sfx.tone(260 + a[0] * 15, 0.04);
          render();
        },
      },
    });

    const hb = ctx.handle(handleLayer, toPx(b[0]), toPy(b[1]), {
      color: "var(--vec-svg-amber-stroke)",
      r: 13,
      hitR: 26,
      label: "b",
      pulse: true,
      attrs: { "aria-label": "Drag vector b tip" },
      onDrag: {
        onMove: (px, py) => {
          b = [clamp(Math.round(((px - ox) / sc) * 2) / 2, -5, 5), clamp(Math.round(((oy - py) / sc) * 2) / 2, -3.5, 3.5)];
          ctx.sfx.tone(320 + b[1] * 15, 0.04);
          render();
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      drawGrid(ctx, drawLayer, { ox, oy, sx: sc, sy: sc, xMin: -6, xMax: 6, yMin: -4, yMax: 4 });

      const dx = b[0] - a[0];
      const dy = b[1] - a[1];

      if (mode === "ghost") {
        drawArrow(ctx, drawLayer, toPx(b[0]), toPy(b[1]), toPx(dx), toPy(dy), "var(--vec-svg-blue)", { width: 3.5, dash: "6 5", opacity: 0.72 });
        drawArrow(ctx, drawLayer, ox, oy, toPx(dx), toPy(dy), "var(--vec-svg-green)", { width: 5, opacity: 0.9 });
        placeLabel(ctx, drawLayer, toPx(b[0] - a[0] * 0.5) - 12, toPy(b[1] - a[1] * 0.5) - 12, "−a", "var(--vec-svg-blue)");
        placeLabel(ctx, drawLayer, toPx(dx * 0.6), toPy(dy * 0.6) + 18, "b − a", "var(--vec-svg-green)");
      }

      drawArrow(ctx, drawLayer, ox, oy, toPx(a[0]), toPy(a[1]), "var(--vec-svg-blue)", { width: 5 });
      drawArrow(ctx, drawLayer, ox, oy, toPx(b[0]), toPy(b[1]), "var(--vec-svg-amber-stroke)", { width: 5 });
      drawArrow(ctx, drawLayer, toPx(a[0]), toPy(a[1]), toPx(b[0]), toPy(b[1]), "var(--vec-svg-green)", { width: 5, dash: mode === "ghost" ? "5 4" : "" });

      placeLabel(ctx, drawLayer, toPx(a[0] * 0.5), toPy(a[1] * 0.5) + 18, "a", "var(--vec-svg-blue)");
      placeLabel(ctx, drawLayer, toPx(b[0] * 0.5) - 14, toPy(b[1] * 0.5), "b", "var(--vec-svg-amber)");
      if (mode === "tip" && Math.hypot(dx, dy) > 0.2) {
        placeLabel(ctx, drawLayer, toPx((a[0] + b[0]) * 0.5) + 14, toPy((a[1] + b[1]) * 0.5) - 12, "b − a", "var(--vec-svg-green)");
      }

      moveHandle(ha, toPx(a[0]), toPy(a[1]));
      moveHandle(hb, toPx(b[0]), toPy(b[1]));

      const dist = Math.hypot(dx, dy);
      ctx.status(mode === "tip" ? `a + (b − a) = b! Gap arrow is (${fmtInt(dx)}, ${fmtInt(dy)})` : `Ghost triangle: b + (−a) = (${fmtInt(dx)}, ${fmtInt(dy)})`);

      addReadout(ctx, [
        ["Arrow a", `(${fmtInt(a[0])}, ${fmtInt(a[1])})`, "var(--vec-svg-blue)"],
        ["Arrow b", `(${fmtInt(b[0])}, ${fmtInt(b[1])})`, "var(--vec-svg-amber)"],
        ["Diff b − a", `(${fmtInt(dx)}, ${fmtInt(dy)})`, "var(--vec-svg-green)"],
        ["Gap ‖b−a‖", fmt(dist, 2)],
      ]);
    }

    const modeChips = ctx.chipGroup([["tip", "Tip-to-Tip (b − a)"], ["ghost", "b + (−a) Ghost"]], "tip", (val) => { mode = val; render(); });
    ctx.controls.append(modeChips);
    ctrlRow(ctx, [
      ctx.btn("⇄ Swap a ↔ b", () => { [a, b] = [b, a]; ctx.sfx.whoosh(); render(); }, { className: "vec-btn-violet" }),
      ctx.btn("↺ Reset", () => { a = [3, 1]; b = [1, 3]; mode = "tip"; modeChips.setValue("tip"); ctx.sfx.pop(); render(); }, { className: "vec-btn-mint" }),
    ]);

    render();
  }

  // 2.2 (Preserved): Scale & Flip: k·v
  function mountScaleAndStretch(ctx) {
    const svg = ctx.svg("Scalar multiplication k times vector v with number rail", "0 0 640 400");
    ctx.stage.append(svg);

    let v = [2, 1];
    let k = 1.5;
    let snapHalf = true;

    const ox = 320;
    const oy = 158;
    const sc = 33;
    const toPx = (x) => ox + x * sc;
    const toPy = (y) => oy - y * sc;

    const railX0 = 120;
    const railX1 = 520;
    const railY = 352;
    const kToPx = (val) => railX0 + ((val + 2.5) / 5) * (railX1 - railX0);
    const pxToK = (px) => clamp(((px - railX0) / (railX1 - railX0)) * 5 - 2.5, -2.5, 2.5);

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const hv = ctx.handle(handleLayer, toPx(v[0]), toPy(v[1]), {
      color: "var(--vec-svg-blue)",
      r: 12,
      hitR: 25,
      label: "v",
      attrs: { "aria-label": "Drag base vector v tip" },
      onDrag: {
        onMove: (px, py) => {
          const nx = clamp(Math.round(((px - ox) / sc) * 2) / 2, -2.5, 2.5);
          const ny = clamp(Math.round(((oy - py) / sc) * 2) / 2, -1.5, 1.5);
          if (Math.hypot(nx, ny) < 0.4) return;
          v = [nx, ny];
          ctx.sfx.tone(240 + Math.hypot(nx, ny) * 80, 0.05);
          render();
        },
      },
    });

    const hk = ctx.handle(handleLayer, kToPx(k), railY, {
      color: "var(--vec-svg-green)",
      r: 13,
      hitR: 26,
      label: "k",
      pulse: true,
      attrs: { "aria-label": "Drag scalar k along rail" },
      onDrag: {
        onMove: (px) => {
          let nextK = pxToK(px);
          nextK = snapHalf ? Math.round(nextK * 2) / 2 : Math.round(nextK * 10) / 10;
          if (Math.abs(nextK) < 0.06) nextK = 0;
          if (nextK !== k) {
            k = nextK;
            if (k === 0) ctx.sfx.boing();
            else ctx.sfx.tone(280 + k * 70, 0.05);
            render();
          }
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      drawGrid(ctx, drawLayer, { ox, oy, sx: sc, sy: sc, xMin: -6, xMax: 6, yMin: -3, yMax: 3 });

      const kvx = k * v[0];
      const kvy = k * v[1];
      const vLen = Math.hypot(v[0], v[1]);
      const kvLen = Math.abs(k) * vLen;
      const kColor = k > 0.01 ? "var(--vec-svg-green)" : k < -0.01 ? "var(--vec-svg-coral)" : "var(--vec-svg-amber-stroke)";

      if (vLen > 0.1) {
        const ux = v[0] / vLen;
        const uy = v[1] / vLen;
        ctx.shape(drawLayer, "line", { x1: toPx(-ux * 6.2), y1: toPy(-uy * 6.2), x2: toPx(ux * 6.2), y2: toPy(uy * 6.2), stroke: "var(--vec-svg-grid)", "stroke-width": 1.5, "stroke-dasharray": "4 4" });
      }

      drawArrow(ctx, drawLayer, ox, oy, toPx(kvx), toPy(kvy), kColor, { width: 7, opacity: 0.9 });
      drawArrow(ctx, drawLayer, ox, oy, toPx(v[0]), toPy(v[1]), "var(--vec-svg-blue)", { width: 4 });

      const safeLen = Math.max(0.2, vLen);
      const pxPerp = -v[1] / safeLen;
      const pyPerp = -v[0] / safeLen;
      const clearTick = (lx, ly) => {
        let x = lx, y = ly;
        if (Math.abs(y - (oy + 22)) < 18) y = y < oy + 22 ? oy - 14 : oy + 40;
        if (Math.abs(x - (ox - 12)) < 24) x = x <= ox - 12 ? ox - 36 : ox + 14;
        return [clamp(x, 42, 598), clamp(y, 22, 304)];
      };
      const [vLabelX, vLabelY] = clearTick(toPx(v[0] * 0.65) + pxPerp * 20, toPy(v[1] * 0.65) + pyPerp * 20);
      placeLabel(ctx, drawLayer, vLabelX, vLabelY, "v", "var(--vec-svg-blue)");
      if (Math.abs(k) >= 0.2) {
        const kvFrac = Math.abs(k) >= 1.2 ? 0.78 : 0.65;
        let [kvLabelX, kvLabelY] = clearTick(toPx(kvx * kvFrac) - pxPerp * 22, toPy(kvy * kvFrac) - pyPerp * 22);
        if (Math.hypot(kvLabelX - vLabelX, kvLabelY - vLabelY) < 28) {
          kvLabelY = clamp(kvLabelY + (kvLabelY >= vLabelY ? 22 : -22), 22, 304);
        }
        placeLabel(ctx, drawLayer, kvLabelX, kvLabelY, `${fmtInt(k)}v`, kColor);
      }

      ctx.shape(drawLayer, "rect", { x: 64, y: 318, width: 512, height: 62, rx: 14, class: "vec-svg-panel", "stroke-width": 1.5 });
      ctx.shape(drawLayer, "line", { x1: railX0, y1: railY, x2: railX1, y2: railY, stroke: "var(--vec-svg-axis)", "stroke-width": 4, "stroke-linecap": "round" });
      for (const tick of [-2, -1, 0, 1, 2]) {
        const tx = kToPx(tick);
        ctx.shape(drawLayer, "line", { x1: tx, y1: railY - 7, x2: tx, y2: railY + 7, stroke: "var(--vec-svg-axis)", "stroke-width": tick === 0 ? 2.5 : 1.5 });
        ctx.shape(drawLayer, "text", { x: tx, y: railY - 12, "text-anchor": "middle", "font-size": 11.5, "font-weight": 800, fill: "var(--vec-svg-muted)" }, tick > 0 ? `+${tick}` : String(tick));
      }
      ctx.shape(drawLayer, "text", { x: 90, y: railY + 5, "text-anchor": "middle", "font-size": 13, "font-weight": 800 }, "k =");

      moveHandle(hv, toPx(v[0]), toPy(v[1]));
      moveHandle(hk, kToPx(k), railY, kColor);

      if (k === 0) ctx.status("k = 0 squashes the arrow to the zero dot (0, 0)!", "warn");
      else if (k < 0) ctx.status(`Negative k = ${fmtInt(k)} flips direction & scales ${Math.abs(k)}×!`);
      else ctx.status(`Positive k = ${fmtInt(k)} keeps direction & scales ${k}×!`);

      addReadout(ctx, [
        ["Scalar k", fmt(k, 2), kColor],
        ["Vector v", `(${fmtInt(v[0])}, ${fmtInt(v[1])})`, "var(--vec-svg-blue)"],
        ["Scaled k·v", `(${fmt(kvx, 1)}, ${fmt(kvy, 1)})`, kColor],
        ["Length |k|‖v‖", fmt(kvLen, 2)],
      ]);
    }

    const kChips = ctx.chipGroup([["-2", "k = −2"], ["-1", "k = −1"], ["0", "k = 0"], ["0.5", "k = 0.5"], ["2", "k = 2"]], "1.5", (val) => { k = Number(val); render(); });
    ctx.controls.append(kChips);
    const snapBtn = ctx.btn("Step: 0.5", () => { snapHalf = !snapHalf; snapBtn.textContent = snapHalf ? "Step: 0.5" : "Step: Smooth"; snapBtn.setAttribute("aria-pressed", String(snapHalf)); ctx.sfx.pop(); }, { pressed: true, className: "vec-btn-sky" });
    ctrlRow(ctx, [snapBtn, ctx.btn("↺ Reset", () => { v = [2, 1]; k = 1.5; kChips.setValue("1.5"); ctx.sfx.pop(); render(); }, { className: "vec-btn-mint" })]);

    render();
  }

  // 2.3: Grid Components (dx, dy)
  function mountGridComponents(ctx) {
    const svg = ctx.svg("Vector arrow decomposed into horizontal dx and vertical dy grid steps", "0 0 640 400");
    ctx.stage.append(svg);

    let v = [4, 3];
    let order = "xy"; // xy | yx | both
    const ox = 320;
    const oy = 210;
    const sc = 38;
    const toPx = (x) => ox + x * sc;
    const toPy = (y) => oy - y * sc;

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const hv = ctx.handle(handleLayer, toPx(v[0]), toPy(v[1]), {
      color: "var(--vec-svg-blue)",
      r: 13,
      hitR: 26,
      label: "v",
      pulse: true,
      attrs: { "aria-label": "Drag vector tip (dx, dy)" },
      onDrag: {
        onMove: (px, py) => {
          const nx = clamp(Math.round((px - ox) / sc), -6, 6);
          const ny = clamp(Math.round((oy - py) / sc), -4, 4);
          if (nx !== v[0] || ny !== v[1]) {
            v = [nx, ny];
            ctx.sfx.pop();
            render();
          }
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      drawGrid(ctx, drawLayer, { ox, oy, sx: sc, sy: sc, xMin: -6, xMax: 6, yMin: -4, yMax: 4 });

      const [dx, dy] = v;
      if (order === "xy" || order === "both") {
        drawArrow(ctx, drawLayer, ox, oy, toPx(dx), oy, "var(--vec-svg-amber-stroke)", { width: 4.5, dash: "6 4" });
        drawArrow(ctx, drawLayer, toPx(dx), oy, toPx(dx), toPy(dy), "var(--vec-svg-green)", { width: 4.5, dash: "6 4" });
      }
      if (order === "yx" || order === "both") {
        drawArrow(ctx, drawLayer, ox, oy, ox, toPy(dy), "var(--vec-svg-green)", { width: 4, opacity: 0.75, dash: "4 4" });
        drawArrow(ctx, drawLayer, ox, toPy(dy), toPx(dx), toPy(dy), "var(--vec-svg-amber-stroke)", { width: 4, opacity: 0.75, dash: "4 4" });
      }

      drawArrow(ctx, drawLayer, ox, oy, toPx(dx), toPy(dy), "var(--vec-svg-blue)", { width: 6 });

      if (Math.abs(dx) >= 1) {
        callout(ctx, drawLayer, toPx(dx * 0.5), oy + (dy >= 0 ? 38 : -36), `dx = ${dx}`, { fontSize: 11.5, stroke: "var(--vec-svg-amber-stroke)", color: "var(--vec-svg-amber)" });
      }
      if (Math.abs(dy) >= 1) {
        callout(ctx, drawLayer, toPx(dx) + (dx >= 0 ? 34 : -34), toPy(dy * 0.5), `dy = ${dy}`, { fontSize: 11.5, stroke: "var(--vec-svg-green)", color: "var(--vec-svg-green)" });
      }

      moveHandle(hv, toPx(dx), toPy(dy));
      ctx.status(`v = (${dx}, ${dy}) = ${dx}î + ${dy}ĵ`);
      addReadout(ctx, [
        ["East/West dx", dx, "var(--vec-svg-amber)"],
        ["North/South dy", dy, "var(--vec-svg-green)"],
        ["Basis Form", `${dx}î ${dy >= 0 ? "+" : "−"} ${Math.abs(dy)}ĵ`, "var(--vec-svg-blue)"],
      ]);
    }

    const orderChips = ctx.chipGroup([["xy", "dx then dy"], ["yx", "dy then dx"], ["both", "Rectangle"]], "xy", (val) => { order = val; render(); });
    ctx.controls.append(orderChips);
    ctrlRow(ctx, [
      ctx.btn("3-4-5 Triple", () => { v = [4, 3]; ctx.sfx.chime(); render(); }, { className: "vec-btn-sky" }),
      ctx.btn("Quad II (-3, 2)", () => { v = [-3, 2]; ctx.sfx.pop(); render(); }, { className: "vec-btn-amber" }),
    ]);

    render();
  }

  // 2.4: Pythagorean Arrow Length
  function mountPythagoreanLength(ctx) {
    const svg = ctx.svg("Pythagorean right triangle with area squares on dx, dy, and hypotenuse", "0 0 640 400");
    ctx.stage.append(svg);

    let dx = 3;
    let dy = 4;

    const ox = 250;
    const oy = 275;
    const sc = 30;
    const toPx = (x) => ox + x * sc;
    const toPy = (y) => oy - y * sc;

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const hTip = ctx.handle(handleLayer, toPx(dx), toPy(dy), {
      color: "var(--vec-svg-blue)",
      r: 13,
      hitR: 26,
      label: "v",
      pulse: true,
      attrs: { "aria-label": "Drag triangle vector tip" },
      onDrag: {
        onMove: (px, py) => {
          const nx = clamp(Math.round((px - ox) / sc), 1, 5);
          const ny = clamp(Math.round((oy - py) / sc), 1, 5);
          if (nx !== dx || ny !== dy) {
            dx = nx;
            dy = ny;
            ctx.sfx.tone(240 + Math.hypot(dx, dy) * 35, 0.05);
            render();
          }
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      const x0 = ox, y0 = oy;
      const x1 = toPx(dx), y1 = oy;
      const x2 = toPx(dx), y2 = toPy(dy);
      const sx = dx * sc;
      const sy = dy * sc;

      // Square on dx leg (below)
      ctx.shape(drawLayer, "rect", { x: x0, y: y0, width: sx, height: Math.min(sx, 110), fill: "var(--vec-svg-amber-fill)", stroke: "var(--vec-svg-amber-stroke)", "stroke-width": 2 });
      // Square on dy leg (right)
      ctx.shape(drawLayer, "rect", { x: x1, y: y2, width: Math.min(sy, 110), height: sy, fill: "var(--vec-svg-green-fill)", stroke: "var(--vec-svg-green)", "stroke-width": 2 });

      // Square on hypotenuse (tilted up-left)
      const vx = x2 - x0;
      const vy = y2 - y0; // negative
      const px = vy; // perpendicular up-left
      const py = -vx;
      const p3x = x2 + px, p3y = y2 + py;
      const p4x = x0 + px, p4y = y0 + py;
      ctx.shape(drawLayer, "polygon", {
        points: `${x0},${y0} ${x2},${y2} ${p3x},${p3y} ${p4x},${p4y}`,
        fill: "var(--vec-svg-blue-fill)",
        stroke: "var(--vec-svg-blue)",
        "stroke-width": 2.2,
      });

      // Triangle legs & arrow
      ctx.shape(drawLayer, "line", { x1: x0, y1: y0, x2: x1, y2: y1, stroke: "var(--vec-svg-amber-stroke)", "stroke-width": 4 });
      ctx.shape(drawLayer, "line", { x1: x1, y1: y1, x2: x2, y2: y2, stroke: "var(--vec-svg-green)", "stroke-width": 4 });
      drawArrow(ctx, drawLayer, x0, y0, x2, y2, "var(--vec-svg-blue)", { width: 5.5 });

      const len2 = dx * dx + dy * dy;
      const len = Math.sqrt(len2);
      const isWhole = Math.abs(len - Math.round(len)) < 1e-6;

      callout(ctx, drawLayer, x0 + sx * 0.5, y0 + Math.min(sx, 110) * 0.5, `dx²=${dx * dx}`, { fontSize: 11.5, stroke: "var(--vec-svg-amber-stroke)" });
      callout(ctx, drawLayer, x1 + Math.min(sy, 110) * 0.5, y2 + sy * 0.5, `dy²=${dy * dy}`, { fontSize: 11.5, stroke: "var(--vec-svg-green)" });
      callout(ctx, drawLayer, (x0 + p3x) * 0.5, (y0 + p3y) * 0.5, `‖v‖²=${len2}`, { fontSize: 12, stroke: "var(--vec-svg-blue)" });

      moveHandle(hTip, x2, y2);
      ctx.status(isWhole ? `Exact triple! √(${dx}² + ${dy}²) = ${Math.round(len)}` : `‖v‖ = √(${dx * dx} + ${dy * dy}) = ${fmt(len, 2)}`, isWhole ? "good" : "");
      addReadout(ctx, [
        ["dx² + dy²", `${dx * dx} + ${dy * dy} = ${len2}`],
        ["Length ‖v‖", fmt(len, 3), isWhole ? "var(--vec-svg-green)" : "var(--vec-svg-blue)"],
        ["Vector", `(${dx}, ${dy})`],
      ]);
    }

    const triChips = ctx.chipGroup([["3,4", "3-4-5"], ["4,3", "4-3-5"], ["1,1", "1-1-√2"], ["5,3", "5-3-√34"]], "3,4", (val) => {
      const [a, b] = val.split(",").map(Number);
      dx = a; dy = b;
      ctx.sfx.chime();
      render();
    });
    ctx.controls.append(triChips);
    render();
  }

  // 2.5: Force Equilibrium Triangle
  function mountForceEquilibriumTriangle(ctx) {
    const svg = ctx.svg("Hanging lantern held by two rope tension vectors balancing gravity", "0 0 640 400");
    ctx.stage.append(svg);

    let f1 = [-2.0, 1.5];
    let f2 = [2.0, 1.5];
    const weight = [0, -3.0];
    let hitZero = false;

    const ox = 240;
    const oy = 215;
    const sc = 38;
    const toPx = (x) => ox + x * sc;
    const toPy = (y) => oy - y * sc;

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const h1 = ctx.handle(handleLayer, toPx(f1[0]), toPy(f1[1]), {
      color: "var(--vec-svg-blue)",
      r: 12,
      hitR: 25,
      label: "F₁",
      attrs: { "aria-label": "Drag left tension F1" },
      onDrag: {
        onMove: (px, py) => {
          f1 = [clamp(Math.round(((px - ox) / sc) * 2) / 2, -4, 0), clamp(Math.round(((oy - py) / sc) * 2) / 2, 0, 3.5)];
          ctx.sfx.pop();
          render();
        },
      },
    });

    const h2 = ctx.handle(handleLayer, toPx(f2[0]), toPy(f2[1]), {
      color: "var(--vec-svg-amber-stroke)",
      r: 12,
      hitR: 25,
      label: "F₂",
      pulse: true,
      attrs: { "aria-label": "Drag right tension F2" },
      onDrag: {
        onMove: (px, py) => {
          f2 = [clamp(Math.round(((px - ox) / sc) * 2) / 2, 0, 4), clamp(Math.round(((oy - py) / sc) * 2) / 2, 0, 3.5)];
          ctx.sfx.pop();
          render();
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      drawGrid(ctx, drawLayer, { ox, oy, sx: sc, sy: sc, xMin: -4, xMax: 4, yMin: -4, yMax: 4 });

      const net = [f1[0] + f2[0] + weight[0], f1[1] + f2[1] + weight[1]];
      const eq = Math.hypot(net[0], net[1]) < 0.05;

      drawArrow(ctx, drawLayer, ox, oy, toPx(f1[0]), toPy(f1[1]), "var(--vec-svg-blue)", { width: 5 });
      drawArrow(ctx, drawLayer, ox, oy, toPx(f2[0]), toPy(f2[1]), "var(--vec-svg-amber-stroke)", { width: 5 });
      drawArrow(ctx, drawLayer, ox, oy, toPx(weight[0]), toPy(weight[1]), "var(--vec-svg-coral)", { width: 5 });
      if (!eq) {
        drawArrow(ctx, drawLayer, ox, oy, toPx(net[0]), toPy(net[1]), "var(--vec-svg-violet)", { width: 4, dash: "5 4" });
      }
      ctx.shape(drawLayer, "text", { x: ox, y: oy + 7, "text-anchor": "middle", "font-size": 20 }, "🏮");

      // Right-hand Force Polygon panel
      ctx.shape(drawLayer, "rect", { x: 422, y: 54, width: 196, height: 280, rx: 14, class: "vec-svg-panel", "stroke-width": 1.6 });
      placeLabel(ctx, drawLayer, 520, 78, "Force Triangle", "var(--vec-svg-ink)", "middle", 12.5);
      const px0 = 515, py0 = 150, psc = 28;
      const pA = [px0, py0];
      const pB = [pA[0] + f1[0] * psc, pA[1] - f1[1] * psc];
      const pC = [pB[0] + f2[0] * psc, pB[1] - f2[1] * psc];
      const pD = [pC[0] + weight[0] * psc, pC[1] - weight[1] * psc];
      drawArrow(ctx, drawLayer, pA[0], pA[1], pB[0], pB[1], "var(--vec-svg-blue)", { width: 4 });
      drawArrow(ctx, drawLayer, pB[0], pB[1], pC[0], pC[1], "var(--vec-svg-amber-stroke)", { width: 4 });
      drawArrow(ctx, drawLayer, pC[0], pC[1], pD[0], pD[1], "var(--vec-svg-coral)", { width: 4 });
      ctx.shape(drawLayer, "circle", { cx: pA[0], cy: pA[1], r: 5, fill: eq ? "var(--vec-svg-green)" : "var(--vec-svg-violet)" });
      placeLabel(ctx, drawLayer, 520, 314, eq ? "Closed Triangle!" : "Open Gap", eq ? "var(--vec-svg-green)" : "var(--vec-svg-coral)", "middle", 12);

      moveHandle(h1, toPx(f1[0]), toPy(f1[1]));
      moveHandle(h2, toPx(f2[0]), toPy(f2[1]));

      if (eq && !hitZero) ctx.sfx.win();
      hitZero = eq;

      ctx.status(eq ? "Balanced! F₁ + F₂ + W = 0 closes the triangle!" : `Net force = (${fmt(net[0], 1)}, ${fmt(net[1], 1)}) — balance W = (0, −3)!`, eq ? "good" : "");
      addReadout(ctx, [
        ["Rope F₁", `(${fmt(f1[0], 1)}, ${fmt(f1[1], 1)})`, "var(--vec-svg-blue)"],
        ["Rope F₂", `(${fmt(f2[0], 1)}, ${fmt(f2[1], 1)})`, "var(--vec-svg-amber)"],
        ["Net ΣF", `(${fmt(net[0], 1)}, ${fmt(net[1], 1)})`, eq ? "var(--vec-svg-green)" : "var(--vec-svg-coral)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("⚖️ Auto-Balance", () => { f2 = [-f1[0], 3.0 - f1[1]]; ctx.sfx.win(); render(); }, { primary: true, className: "vec-btn-mint" }),
      ctx.btn("↺ Asymmetric", () => { f1 = [-2.5, 2.0]; f2 = [2.5, 1.0]; hitZero = false; ctx.sfx.pop(); render(); }, { className: "vec-btn-sky" }),
    ]);

    render();
  }

  // 2.6: Velocity vs Speed
  function mountVelocityVsSpeed(ctx) {
    const svg = ctx.svg("Car circling track showing constant speed magnitude and turning velocity arrow", "0 0 640 400");
    ctx.stage.append(svg);

    let theta = 0.6;
    let speed = 2.5;
    let running = true;

    const ox = 320;
    const oy = 205;
    const rx = 148;
    const ry = 112;

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const posAt = (t) => [ox + rx * Math.cos(t), oy - ry * Math.sin(t)];

    const hCar = ctx.handle(handleLayer, ...posAt(theta), {
      color: "var(--vec-svg-blue)",
      r: 14,
      hitR: 26,
      label: "🏎️",
      attrs: { "aria-label": "Drag racer around oval track" },
      onDrag: {
        onStart: () => { running = false; },
        onMove: (px, py) => {
          theta = Math.atan2(-(py - oy) / ry, (px - ox) / rx);
          render();
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      ctx.shape(drawLayer, "ellipse", { cx: ox, cy: oy, rx, ry, fill: "none", stroke: "var(--vec-svg-grid)", "stroke-width": 22 });
      ctx.shape(drawLayer, "ellipse", { cx: ox, cy: oy, rx, ry, fill: "none", stroke: "var(--vec-svg-axis)", "stroke-width": 2, "stroke-dasharray": "8 6" });

      const [cx, cy] = posAt(theta);
      // Tangent vector normalized to constant speed
      const txRaw = -rx * Math.sin(theta);
      const tyRaw = ry * Math.cos(theta); // note svg y is negative of math y
      const tNorm = Math.max(1, Math.hypot(txRaw, tyRaw));
      const vx = (txRaw / tNorm) * speed;
      const vy = (tyRaw / tNorm) * speed; // math +y

      // Centripetal inward arrow
      const ax = (ox - cx);
      const ay = (oy - cy);
      const aNorm = Math.max(1, Math.hypot(ax, ay));
      const aScale = speed * 14;

      drawArrow(ctx, drawLayer, cx, cy, cx + vx * 34, cy - vy * 34, "var(--vec-svg-green)", { width: 5.5 });
      drawArrow(ctx, drawLayer, cx, cy, cx + (ax / aNorm) * aScale, cy + (ay / aNorm) * aScale, "var(--vec-svg-coral)", { width: 4, dash: "4 3" });

      placeLabel(ctx, drawLayer, cx + vx * 36 + 10, cy - vy * 36 - 8, "v", "var(--vec-svg-green)");
      placeLabel(ctx, drawLayer, cx + (ax / aNorm) * aScale * 0.65, cy + (ay / aNorm) * aScale * 0.65 + 16, "a", "var(--vec-svg-coral)");

      // Speedometer gauge at top-left
      callout(ctx, drawLayer, 98, 42, `Speed ‖v‖ = ${fmt(speed, 1)}`, { stroke: "var(--vec-svg-blue)", fontSize: 12 });

      moveHandle(hCar, cx, cy);
      ctx.status(`Speed stays ${fmt(speed, 1)}, while velocity v = (${fmt(vx, 2)}, ${fmt(vy, 2)}) turns!`);
      addReadout(ctx, [
        ["Speed ‖v‖", fmt(speed, 2), "var(--vec-svg-blue)"],
        ["Velocity (vx, vy)", `(${fmt(vx, 2)}, ${fmt(vy, 2)})`, "var(--vec-svg-green)"],
        ["Heading", `${Math.round(((Math.atan2(vy, vx) * 180) / Math.PI + 360) % 360)}°`],
      ]);
    }

    if (window.StemEngines?.common?.rafLoop) {
      window.StemEngines.common.rafLoop(ctx, (dt) => {
        if (!running) return;
        theta = (theta + dt * (0.45 + speed * 0.22)) % (Math.PI * 2);
        render();
      });
    }

    const speedChips = ctx.chipGroup([["1.5", "Slow 1.5"], ["2.5", "Cruise 2.5"], ["3.5", "Fast 3.5"]], "2.5", (val) => { speed = Number(val); render(); });
    ctx.controls.append(speedChips);
    ctrlRow(ctx, [
      ctx.btn("⏯ Play / Pause", () => { running = !running; ctx.sfx.pop(); }, { primary: true, className: "vec-btn-mint" }),
    ]);

    render();
  }

  // 2.7: Unit Step Compass û = v / ||v||
  function mountUnitStepCompass(ctx) {
    const svg = ctx.svg("Vector v and its normalized length-1 unit vector u-hat on unit circle", "0 0 640 400");
    ctx.stage.append(svg);

    let v = [3.0, 2.0];
    const ox = 320;
    const oy = 200;
    const sc = 56;
    const toPx = (x) => ox + x * sc;
    const toPy = (y) => oy - y * sc;

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const hv = ctx.handle(handleLayer, toPx(v[0]), toPy(v[1]), {
      color: "var(--vec-svg-blue)",
      r: 13,
      hitR: 26,
      label: "v",
      pulse: true,
      attrs: { "aria-label": "Drag vector v to normalize" },
      onDrag: {
        onMove: (px, py) => {
          const nx = clamp(Math.round(((px - ox) / sc) * 10) / 10, -4.5, 4.5);
          const ny = clamp(Math.round(((oy - py) / sc) * 10) / 10, -3.0, 3.0);
          if (Math.hypot(nx, ny) < 0.25) return;
          v = [nx, ny];
          ctx.sfx.tone(240 + Math.hypot(nx, ny) * 30, 0.04);
          render();
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      drawGrid(ctx, drawLayer, { ox, oy, sx: sc, sy: sc, xMin: -5, xMax: 5, yMin: -3, yMax: 3 });

      // Unit circle r = 1
      ctx.shape(drawLayer, "circle", { cx: ox, cy: oy, r: sc, fill: "var(--vec-svg-green-fill)", "fill-opacity": 0.35, stroke: "var(--vec-svg-green)", "stroke-width": 2.4 });

      const len = Math.max(0.1, Math.hypot(v[0], v[1]));
      const u = [v[0] / len, v[1] / len];

      drawArrow(ctx, drawLayer, ox, oy, toPx(v[0]), toPy(v[1]), "var(--vec-svg-blue)", { width: 5, opacity: 0.72 });
      drawArrow(ctx, drawLayer, ox, oy, toPx(u[0]), toPy(u[1]), "var(--vec-svg-green)", { width: 6 });

      placeLabel(ctx, drawLayer, toPx(u[0] * 1.25), toPy(u[1] * 1.25) - 8, "û", "var(--vec-svg-green)");
      moveHandle(hv, toPx(v[0]), toPy(v[1]));

      ctx.status(`Length ‖v‖ = ${fmt(len, 2)}, while ‖û‖ = 1.00 always!`);
      addReadout(ctx, [
        ["Vector v", `(${fmt(v[0], 1)}, ${fmt(v[1], 1)})`, "var(--vec-svg-blue)"],
        ["Length ‖v‖", fmt(len, 2)],
        ["Unit û = v/‖v‖", `(${fmt(u[0], 2)}, ${fmt(u[1], 2)})`, "var(--vec-svg-green)"],
      ]);
    }

    const presets = ctx.chipGroup([["3,4", "(3, 4) ÷ 5"], ["1,1", "(1, 1) ÷ √2"], ["-3,0", "(-3, 0) West"], ["0.5,1", "Short (0.5,1)"]], "3,4", (val) => {
      const [x, y] = val.split(",").map(Number);
      v = [x, y];
      ctx.sfx.pop();
      render();
    });
    ctx.controls.append(presets);
    ctrlRow(ctx, [
      ctx.btn("2× Stretch", () => { v = [clamp(v[0] * 1.5, -4.5, 4.5), clamp(v[1] * 1.5, -3, 3)]; ctx.sfx.whoosh(); render(); }, { className: "vec-btn-sky" }),
      ctx.btn("½× Shrink", () => { if (Math.hypot(v[0], v[1]) > 0.6) v = [v[0] * 0.5, v[1] * 0.5]; ctx.sfx.pop(); render(); }, { className: "vec-btn-amber" }),
    ]);

    render();
  }

  // 2.8: Reflection Bounce
  function mountReflectionBounce(ctx) {
    const svg = ctx.svg("Vector ray v reflecting off mirror wall with normal n-hat", "0 0 640 400");
    ctx.stage.append(svg);

    let vIn = [2.4, -2.0];
    let wallDeg = 0;

    const ox = 320;
    const oy = 215;
    const sc = 44;
    const toPx = (x) => ox + x * sc;
    const toPy = (y) => oy - y * sc;

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const hIn = ctx.handle(handleLayer, toPx(-vIn[0]), toPy(-vIn[1]), {
      color: "var(--vec-svg-blue)",
      r: 13,
      hitR: 26,
      label: "in",
      pulse: true,
      attrs: { "aria-label": "Drag incoming ray source" },
      onDrag: {
        onMove: (px, py) => {
          const sx = (px - ox) / sc;
          const sy = (oy - py) / sc;
          const rad = (wallDeg * Math.PI) / 180;
          const n = [-Math.sin(rad), Math.cos(rad)];
          if (sx * n[0] + sy * n[1] < 0.35) return; // keep incoming ray on front side of mirror
          vIn = [-clamp(sx, -4.5, 4.5), -clamp(sy, -3.5, 3.5)];
          ctx.sfx.tone(280, 0.04);
          render();
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      const rad = (wallDeg * Math.PI) / 180;
      const t = [Math.cos(rad), Math.sin(rad)];
      const n = [-Math.sin(rad), Math.cos(rad)];

      // Mirror surface line
      ctx.shape(drawLayer, "line", {
        x1: toPx(-t[0] * 5.2),
        y1: toPy(-t[1] * 5.2),
        x2: toPx(t[0] * 5.2),
        y2: toPy(t[1] * 5.2),
        stroke: "var(--vec-svg-ink)",
        "stroke-width": 6,
        "stroke-linecap": "round",
      });

      // Normal vector n-hat
      drawArrow(ctx, drawLayer, ox, oy, toPx(n[0] * 1.8), toPy(n[1] * 1.8), "var(--vec-svg-violet)", { width: 3.5, dash: "5 4" });
      placeLabel(ctx, drawLayer, toPx(n[0] * 2.1), toPy(n[1] * 2.1) - 8, "n̂", "var(--vec-svg-violet)");

      // Reflection formula: v' = v - 2(v·n̂)n̂
      const dot = vIn[0] * n[0] + vIn[1] * n[1];
      const vOut = [vIn[0] - 2 * dot * n[0], vIn[1] - 2 * dot * n[1]];

      // Incoming ray points INTO origin from (-vIn) to (0,0)
      drawArrow(ctx, drawLayer, toPx(-vIn[0]), toPy(-vIn[1]), ox, oy, "var(--vec-svg-blue)", { width: 5.5 });
      // Outgoing ray from (0,0) to vOut
      drawArrow(ctx, drawLayer, ox, oy, toPx(vOut[0]), toPy(vOut[1]), "var(--vec-svg-green)", { width: 5.5 });

      const len = Math.max(0.1, Math.hypot(vIn[0], vIn[1]));
      const cosInc = clamp((-vIn[0] * n[0] + -vIn[1] * n[1]) / len, -1, 1);
      const incDeg = Math.round((Math.acos(cosInc) * 180) / Math.PI);

      moveHandle(hIn, toPx(-vIn[0]), toPy(-vIn[1]));
      ctx.status(`Angle of incidence ${incDeg}° = reflection ${incDeg}°!`);
      addReadout(ctx, [
        ["Incoming v", `(${fmt(vIn[0], 1)}, ${fmt(vIn[1], 1)})`, "var(--vec-svg-blue)"],
        ["Reflected v'", `(${fmt(vOut[0], 1)}, ${fmt(vOut[1], 1)})`, "var(--vec-svg-green)"],
        ["Mirror Angle", `${incDeg}° = ${incDeg}°`],
      ]);
    }

    const wallChips = ctx.chipGroup([["0", "Flat 0°"], ["20", "Tilt 20°"], ["-25", "Tilt −25°"], ["45", "45° Mirror"]], "0", (val) => {
      wallDeg = Number(val);
      const rad = (wallDeg * Math.PI) / 180;
      const n = [-Math.sin(rad), Math.cos(rad)];
      if (-vIn[0] * n[0] - vIn[1] * n[1] < 0.4) {
        vIn = [-n[0] * 2.5 - Math.cos(rad), -n[1] * 2.5 - Math.sin(rad)];
      }
      ctx.sfx.chime();
      render();
    });
    ctx.controls.append(wallChips);
    render();
  }

  S.registerUnit("vectors", "u2-components-forces", [
    {
      id: "vector-subtraction-gap",
      tier: "7-12",
      icon: "📏",
      title: "Subtraction: Arrow Between Tips",
      prompt: "Drag both arrows from home and watch b − a bridge their tips!",
      speech: {
        en: "Drag both arrows from home and watch b minus a bridge their tips!",
        fr: "Déplace les deux flèches depuis l'origine et observe b moins a relier leurs pointes !",
        zh: "从原点拖动两条箭头，看看 b 减 a 怎样连起它们的箭头尖端！",
        yue: "由原點拉動兩條箭嘴，睇下 b 減 a 點樣連埋佢哋嘅箭嘴尖！",
      },
      biggerIdea: {
        summary: "Want to jump from the tip of arrow a to the tip of arrow b? That green bridge arrow is b − a, because starting at a and crossing b − a lands you right at b!",
        formula: "a + (b − a) = b   ⇔   b − a = b + (−a)",
        note: "Vector subtraction measures displacement from a's tip to b's tip, equal to adding the opposite vector −a.",
      },
      mount: (ctx) => mountVectorSubtractionGap(wrapCtx(ctx)),
    },
    {
      id: "scale-and-stretch",
      tier: "7-12",
      icon: "🎈",
      title: "Scale & Flip: k·v",
      prompt: "Slide k along the number rail to stretch, shrink, or flip the arrow!",
      speech: {
        en: "Slide k along the number rail to stretch, shrink, or flip the arrow!",
        fr: "Fais glisser k sur le rail pour étirer, rétrécir ou retourner la flèche !",
        zh: "在数字轨道上滑动 k，把箭头拉长、缩短，甚至倒转方向！",
        yue: "喺數字軌道上面拉動 k，將箭嘴拉長、縮短，甚至調轉方向！",
      },
      biggerIdea: {
        summary: "Multiplying an arrow by a number k is like zooming a rubber band. Bigger than 1 stretches it out, zero squashes it to a dot, and negative k turns it completely around!",
        formula: "k · (x, y) = (kx, ky),   ‖k·v‖ = |k| ‖v‖",
        note: "Scalar multiplication scales magnitude by |k| and reverses orientation whenever k < 0.",
      },
      mount: (ctx) => mountScaleAndStretch(wrapCtx(ctx)),
    },
    {
      id: "grid-components-dx-dy",
      tier: "7-12",
      icon: "🧱",
      title: "Grid Components (dx, dy)",
      prompt: "Drag the arrow tip to split any diagonal trip into horizontal dx and vertical dy steps!",
      speech: {
        en: "Drag the arrow tip to split it into horizontal and vertical grid steps!",
        fr: "Fais glisser la pointe pour décomposer la flèche en pas horizontaux et verticaux !",
        zh: "拖动箭头尖端，把斜箭头拆成水平步数 dx 和垂直步数 dy！",
        yue: "拉動箭嘴尖，將斜箭嘴拆開做橫向步數 dx 同直向步數 dy！",
      },
      biggerIdea: {
        summary: "Every diagonal arrow hides a tiny city walk: dx blocks across plus dy blocks up! Switching order to walk up first and across second still reaches the exact same corner.",
        formula: "v = (dx, dy) = dx î + dy ĵ",
        note: "The unit basis vectors î = (1, 0) and ĵ = (0, 1) give every 2D vector unique rectangular coordinates.",
      },
      mount: (ctx) => mountGridComponents(wrapCtx(ctx)),
    },
    {
      id: "pythagorean-arrow-length",
      tier: "7-12",
      icon: "📐",
      title: "Pythagorean Arrow Length",
      prompt: "Drag the tip to watch the squares on dx and dy add up to the arrow's square!",
      speech: {
        en: "Watch the squares on the horizontal and vertical legs add to the arrow's length squared!",
        fr: "Observe les carrés des deux côtés s'additionner pour donner le carré de la flèche !",
        zh: "拖动箭头，观察两条直角边上的正方形面积相加刚好等于斜边正方形！",
        yue: "拉動箭嘴，睇下兩條直角邊嘅正方形面積加埋點樣等於斜邊正方形！",
      },
      biggerIdea: {
        summary: "How long is a diagonal arrow? Build squares on its sideways step and upward step—their areas combine into the square on the diagonal!",
        formula: "‖v‖ = √(dx² + dy²)",
        note: "The Euclidean L² norm equals the hypotenuse of the right triangle formed by its orthogonal components.",
      },
      mount: (ctx) => mountPythagoreanLength(wrapCtx(ctx)),
    },
    {
      id: "force-equilibrium-triangle",
      tier: "7-12",
      icon: "🏮",
      title: "Force Equilibrium Triangle",
      prompt: "Pull ropes F₁ and F₂ so the three forces close into a zero-net triangle!",
      speech: {
        en: "Adjust both rope forces so the three force arrows close into a balanced triangle!",
        fr: "Ajuste les deux cordes pour fermer le triangle des forces à l'équilibre !",
        zh: "调整两条绳子的拉力，让三个力首尾相连围成封闭的平衡三角形！",
        yue: "調校兩條繩嘅拉力，等三個力首尾相接圍成封閉嘅平衡三角形！",
      },
      biggerIdea: {
        summary: "A hanging lantern stays completely still when its two upward ropes cancel gravity's downward pull—draw the three arrows tip-to-tail and they form a closed triangle!",
        formula: "F₁ + F₂ + W = (0, 0)",
        note: "Closed force polygons visually encode Newton's First Law (ΣF = 0) in two dimensions.",
      },
      mount: (ctx) => mountForceEquilibriumTriangle(wrapCtx(ctx)),
    },
    {
      id: "velocity-vs-speed",
      tier: "7-12",
      icon: "🏎️",
      title: "Velocity Arrow vs Speed",
      prompt: "Watch the racer circle the track—speed stays steady while the velocity arrow keeps turning!",
      speech: {
        en: "Watch how speed stays constant even while the velocity vector steers around the curve!",
        fr: "Observe la vitesse scalaire rester constante pendant que le vecteur vitesse tourne !",
        zh: "观察赛车绕圈行驶：速率保持不变，速度箭头却一直在转弯！",
        yue: "睇下架賽車兜圈行：速率保持不變，但速度箭嘴一路喺度轉彎！",
      },
      biggerIdea: {
        summary: "Speed is just a number on the speedometer, while velocity is a full arrow pointing where you're headed right now. Turning a corner changes velocity even at steady speed!",
        formula: "speed = ‖v‖ = √(vx² + vy²)",
        note: "Uniform circular or elliptical speed still requires inward acceleration a perpendicular to v.",
      },
      mount: (ctx) => mountVelocityVsSpeed(wrapCtx(ctx)),
    },
    {
      id: "unit-step-compass",
      tier: "7-12",
      icon: "🧭",
      title: "Unit Step Compass û",
      prompt: "Stretch or shrink vector v and watch its length-1 twin û ride smoothly on the unit ring!",
      speech: {
        en: "Stretch vector v and see its unit vector keep exact length one!",
        fr: "Étire le vecteur v et observe son vecteur unitaire garder une longueur égale à un !",
        zh: "拉伸或缩短向量 v，看看它的单位向量始终贴在半径为 1 的圆环上！",
        yue: "拉長或者縮短向量 v，睇下佢嘅單位向量始終貼住半徑係 1 嘅圓環！",
      },
      biggerIdea: {
        summary: "Divide any arrow by its own length and you strip away size, leaving a pure length-1 direction pointer called a unit vector!",
        formula: "û = v / ‖v‖,   ‖û‖ = 1",
        note: "Normalization converts any nonzero vector into a pure directional pointer on the unit circle S¹.",
      },
      mount: (ctx) => mountUnitStepCompass(wrapCtx(ctx)),
    },
    {
      id: "reflection-bounce",
      tier: "7-12",
      icon: "🔦",
      title: "Mirror Reflection Bounce",
      prompt: "Drag the incoming ray and tilt the mirror wall to bounce the arrow at equal angles!",
      speech: {
        en: "Move the incoming beam and tilt the mirror to bounce it across the normal!",
        fr: "Déplace le rayon incident et incline le miroir pour observer la réflexion symétrique !",
        zh: "拖动入射光线并倾斜镜面，观察反射角与入射角保持相等！",
        yue: "拖動入射光線同傾斜鏡面，睇下反射角點樣等於入射角！",
      },
      biggerIdea: {
        summary: "A bouncing ball or light beam flips ONLY the part of its arrow pushing into the wall, leaving its sideways glide completely untouched!",
        formula: "v' = v − 2 (v · n̂) n̂",
        note: "Householder reflection across a hyperplane with unit normal n̂ reverses the normal component while preserving tangential velocity.",
      },
      mount: (ctx) => mountReflectionBounce(wrapCtx(ctx)),
    },
  ]);
})();
