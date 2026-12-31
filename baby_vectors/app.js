/* Vectors · Arrow Adventure — 12 interactive chapters from Ages 3–6 to PhD. */
(() => {
  const S = window.StemStudio;
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const fmt = (v, d = 2) => {
    const n = Math.abs(v) < 1e-9 ? 0 : v;
    return n.toFixed(d);
  };
  const fmtInt = (v) => {
    const r = Math.round(v * 10) / 10;
    return Math.abs(r - Math.round(r)) < 1e-6 ? String(Math.round(r)) : r.toFixed(1);
  };

  function wrapCtx(ctx) {
    const origShape = ctx.shape;
    ctx.shape = (parent, tag, attrs, text) =>
      origShape(
        parent,
        tag,
        tag === "text" ? { fill: "var(--vec-svg-ink)", ...(attrs || {}) } : attrs,
        text,
      );
    const origStatus = ctx.status;
    ctx.status = (msg, tone = "") => {
      const s = String(msg || "");
      origStatus(s.length > 56 ? s.slice(0, 55) + "…" : s, tone);
    };
    return ctx;
  }

  function moveHandle(g, x, y, color = null) {
    if (!g) return;
    for (const c of g.querySelectorAll("circle")) {
      c.setAttribute("cx", x);
      c.setAttribute("cy", y);
      if (color) {
        if (c.classList.contains("stem-handle-halo")) c.setAttribute("fill", color);
        if (c.classList.contains("stem-handle-core")) c.setAttribute("stroke", color);
      }
    }
    const t = g.querySelector("text");
    if (t) {
      t.setAttribute("x", x);
      t.setAttribute("y", Number(y) + 4);
    }
  }

  function addReadout(ctx, rows) {
    ctx.readout.replaceChildren(
      ...rows.map(([label, val, color]) => {
        const vNode = ctx.E("span", { class: "stem-readout-val", text: String(val) });
        if (color) vNode.style.color = color;
        return ctx.E("div", { class: "stem-readout-row" }, [
          ctx.E("span", { class: "stem-readout-label", text: label }),
          vNode,
        ]);
      }),
    );
  }

  function ctrlRow(ctx, nodes) {
    const row = ctx.E("div", { class: "vec-ctrl-row" }, nodes);
    ctx.controls.append(row);
    return row;
  }

  function drawGrid(ctx, parent, opts = {}) {
    const {
      ox = 320,
      oy = 200,
      sx = 38,
      sy = 38,
      xMin = -6,
      xMax = 6,
      yMin = -4,
      yMax = 4,
      showLabels = true,
    } = opts;
    const left = ox + xMin * sx;
    const right = ox + xMax * sx;
    const top = oy - yMax * sy;
    const bottom = oy - yMin * sy;

    for (let i = xMin; i <= xMax; i++) {
      ctx.shape(parent, "line", {
        x1: ox + i * sx,
        y1: top,
        x2: ox + i * sx,
        y2: bottom,
        stroke: "var(--vec-svg-grid)",
        "stroke-width": i === 0 ? 1.8 : 1,
      });
      if (showLabels && i !== 0 && i % 2 === 0) {
        ctx.shape(
          parent,
          "text",
          {
            x: ox + i * sx,
            y: oy + 22,
            "text-anchor": "middle",
            "font-size": 10.5,
            "font-weight": 700,
            fill: "var(--vec-svg-muted)",
          },
          String(i),
        );
      }
    }
    for (let j = yMin; j <= yMax; j++) {
      ctx.shape(parent, "line", {
        x1: left,
        y1: oy - j * sy,
        x2: right,
        y2: oy - j * sy,
        stroke: "var(--vec-svg-grid)",
        "stroke-width": j === 0 ? 1.8 : 1,
      });
      if (showLabels && j !== 0 && j % 2 === 0) {
        ctx.shape(
          parent,
          "text",
          {
            x: ox - 10,
            y: oy - j * sy + 4,
            "text-anchor": "end",
            "font-size": 10.5,
            "font-weight": 700,
            fill: "var(--vec-svg-muted)",
          },
          String(j),
        );
      }
    }
    ctx.shape(parent, "line", {
      x1: left,
      y1: oy,
      x2: right,
      y2: oy,
      stroke: "var(--vec-svg-axis)",
      "stroke-width": 2,
    });
    ctx.shape(parent, "line", {
      x1: ox,
      y1: top,
      x2: ox,
      y2: bottom,
      stroke: "var(--vec-svg-axis)",
      "stroke-width": 2,
    });
  }

  function drawArrow(ctx, parent, x1, y1, x2, y2, color, opts = {}) {
    const { width = 4.5, dash = "", headSize = 13, opacity = 1 } = opts;
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len = Math.hypot(dx, dy);
    if (len < 2) {
      ctx.shape(parent, "circle", {
        cx: x1,
        cy: y1,
        r: 4.5,
        fill: color,
        opacity,
      });
      return;
    }
    const ux = dx / len;
    const uy = dy / len;
    const hs = Math.min(headSize, len * 0.65);
    const sx = x2 - ux * (hs * 0.72);
    const sy = y2 - uy * (hs * 0.72);
    const lineAttrs = {
      x1,
      y1,
      x2: sx,
      y2: sy,
      stroke: color,
      "stroke-width": width,
      "stroke-linecap": "round",
      opacity,
    };
    if (dash) lineAttrs["stroke-dasharray"] = dash;
    ctx.shape(parent, "line", lineAttrs);

    const ang = Math.atan2(dy, dx);
    const p1 = `${x2.toFixed(1)},${y2.toFixed(1)}`;
    const p2 = `${(x2 - hs * Math.cos(ang - 0.44)).toFixed(1)},${(y2 - hs * Math.sin(ang - 0.44)).toFixed(1)}`;
    const p3 = `${(x2 - hs * Math.cos(ang + 0.44)).toFixed(1)},${(y2 - hs * Math.sin(ang + 0.44)).toFixed(1)}`;
    ctx.shape(parent, "polygon", {
      points: `${p1} ${p2} ${p3}`,
      fill: color,
      opacity,
    });
  }

  function placeLabel(ctx, parent, x, y, text, color, anchor = "middle", size = 13) {
    ctx.shape(
      parent,
      "text",
      {
        x: clamp(x, 38, 602),
        y: clamp(y, 20, 382),
        "text-anchor": anchor,
        "font-size": size,
        "font-weight": 800,
        fill: color,
      },
      text,
    );
  }

  // 1. 3-6: Tip-to-Tail Treasure (dragChapter!)
  function mountTipToTailTreasure(ctx) {
    const svg = ctx.svg("Tip-to-tail blue and gold arrows on treasure grid", "0 0 640 400");
    ctx.stage.append(svg);

    let v1 = [2, 1];
    let v2 = [-1, 2];
    let goal = [2, 3]; // either treasure chest or (0,0) home
    let lastWin = false;

    const ox = 320;
    const oy = 200;
    const sc = 38;
    const toPx = (x) => ox + x * sc;
    const toPy = (y) => oy - y * sc;

    const defs = ctx.shape(svg, "defs", {});
    const clip = ctx.shape(defs, "clipPath", { id: "vec-lcb-clip" });
    ctx.shape(clip, "rect", { x: 36, y: 16, width: 568, height: 368, rx: 14 });

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const h1 = ctx.handle(handleLayer, toPx(v1[0]), toPy(v1[1]), {
      color: "var(--vec-svg-blue)",
      r: 13,
      hitR: 26,
      label: "1",
      pulse: true,
      attrs: { "aria-label": "Drag blue arrow v1 tip" },
      onDrag: {
        onMove: (px, py) => {
          const nx = clamp(Math.round((px - ox) / sc), -5, 5);
          const ny = clamp(Math.round((oy - py) / sc), -4, 4);
          if (nx !== v1[0] || ny !== v1[1]) {
            v1 = [nx, ny];
            ctx.sfx.pop();
            render();
          }
        },
      },
    });

    const h2 = ctx.handle(handleLayer, toPx(v1[0] + v2[0]), toPy(v1[1] + v2[1]), {
      color: "var(--vec-svg-amber-stroke)",
      r: 13,
      hitR: 26,
      label: "2",
      attrs: { "aria-label": "Drag gold arrow v2 tip" },
      onDrag: {
        onMove: (px, py) => {
          const sx = clamp(Math.round((px - ox) / sc), -6, 6);
          const sy = clamp(Math.round((oy - py) / sc), -4, 4);
          const nx = clamp(sx - v1[0], -5, 5);
          const ny = clamp(sy - v1[1], -4, 4);
          if (nx !== v2[0] || ny !== v2[1]) {
            v2 = [nx, ny];
            ctx.sfx.pop();
            render();
          }
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      drawGrid(ctx, drawLayer, { ox, oy, sx: sc, sy: sc, xMin: -6, xMax: 6, yMin: -4, yMax: 4 });

      const sumX = v1[0] + v2[0];
      const sumY = v1[1] + v2[1];
      const hitGoal = sumX === goal[0] && sumY === goal[1];
      const isHomeGoal = goal[0] === 0 && goal[1] === 0;

      // Target ring
      ctx.shape(drawLayer, "circle", {
        cx: toPx(goal[0]),
        cy: toPy(goal[1]),
        r: hitGoal ? 26 : 21,
        fill: hitGoal ? "var(--vec-svg-green-fill)" : "var(--vec-svg-amber-fill)",
        stroke: hitGoal ? "var(--vec-svg-green)" : "var(--vec-svg-amber-stroke)",
        "stroke-width": hitGoal ? 3 : 2,
        "stroke-dasharray": hitGoal ? "" : "5 4",
      });

      // Home icon at origin (when goal isn't home)
      if (!isHomeGoal) {
        ctx.shape(
          drawLayer,
          "text",
          { x: ox - 16, y: oy + 24, "text-anchor": "middle", "font-size": 22 },
          "🏠",
        );
      }

      // Goal icon
      ctx.shape(
        drawLayer,
        "text",
        {
          x: toPx(goal[0]),
          y: toPy(goal[1]) + 8,
          "text-anchor": "middle",
          "font-size": 24,
        },
        isHomeGoal ? "🏠" : "💎",
      );

      // Sum arrow (origin to v1 + v2)
      drawArrow(ctx, drawLayer, ox, oy, toPx(sumX), toPy(sumY), "var(--vec-svg-green)", {
        width: 5,
        dash: "7 5",
        opacity: 0.78,
      });

      // Blue arrow v1
      drawArrow(ctx, drawLayer, ox, oy, toPx(v1[0]), toPy(v1[1]), "var(--vec-svg-blue)", {
        width: 5.5,
      });

      // Gold arrow v2 from tip of v1
      drawArrow(
        ctx,
        drawLayer,
        toPx(v1[0]),
        toPy(v1[1]),
        toPx(sumX),
        toPy(sumY),
        "var(--vec-svg-amber-stroke)",
        { width: 5.5 },
      );

      placeLabel(
        ctx,
        drawLayer,
        toPx(v1[0] * 0.5) - 14,
        toPy(v1[1] * 0.5) - 10,
        "v₁",
        "var(--vec-svg-blue)",
      );
      placeLabel(
        ctx,
        drawLayer,
        toPx(v1[0] + v2[0] * 0.5) + 16,
        toPy(v1[1] + v2[1] * 0.5) - 10,
        "v₂",
        "var(--vec-svg-amber)",
      );

      moveHandle(h1, toPx(v1[0]), toPy(v1[1]));
      moveHandle(h2, toPx(sumX), toPy(sumY));

      if (hitGoal && !lastWin) {
        ctx.sfx.win();
      }
      lastWin = hitGoal;

      if (hitGoal) {
        ctx.status(
          isHomeGoal ? "Welcome home! v₁ + v₂ = (0, 0)!" : `Treasure found at (${sumX}, ${sumY})!`,
          "good",
        );
      } else {
        ctx.status(`Sum v₁ + v₂ = (${sumX}, ${sumY}) · Goal (${goal[0]}, ${goal[1]})`);
      }

      addReadout(ctx, [
        ["Blue v₁", `(${v1[0]}, ${v1[1]})`, "var(--vec-svg-blue)"],
        ["Gold v₂", `(${v2[0]}, ${v2[1]})`, "var(--vec-svg-amber)"],
        ["Sum v₁+v₂", `(${sumX}, ${sumY})`, hitGoal ? "var(--vec-svg-green)" : null],
      ]);
    }

    const goalChips = ctx.chipGroup(
      [
        ["chest", "💎 Chest (2,3)"],
        ["cove", "🏝️ Cove (-3,2)"],
        ["home", "🏠 Home (0,0)"],
      ],
      "chest",
      (val) => {
        if (val === "chest") goal = [2, 3];
        else if (val === "cove") goal = [-3, 2];
        else goal = [0, 0];
        lastWin = false;
        render();
      },
    );
    ctx.controls.append(goalChips);

    ctrlRow(ctx, [
      ctx.btn(
        "🎲 New Steps",
        () => {
          v1 = [((v1[0] + 2) % 5) - 2 || 2, ((v1[1] + 1) % 4) - 1 || 1];
          v2 = [-1, 1];
          lastWin = false;
          ctx.sfx.whoosh();
          render();
        },
        { className: "vec-btn-sky" },
      ),
      ctx.btn(
        "↺ Reset",
        () => {
          v1 = [2, 1];
          v2 = [-1, 2];
          goal = [2, 3];
          goalChips.setValue("chest");
          lastWin = false;
          ctx.sfx.pop();
          render();
        },
        { className: "vec-btn-mint" },
      ),
    ]);

    render();
  }

  // 2. 3-6: Opposite Home Arrows
  function mountOppositeHomeArrows(ctx) {
    const svg = ctx.svg("Opposite vector w balancing v back to origin", "0 0 640 400");
    ctx.stage.append(svg);

    let v = [3, 2];
    let w = [-2, -1];
    let wasBalanced = false;

    const ox = 320;
    const oy = 200;
    const sc = 38;
    const toPx = (x) => ox + x * sc;
    const toPy = (y) => oy - y * sc;

    const defs = ctx.shape(svg, "defs", {});
    const clip = ctx.shape(defs, "clipPath", { id: "vec-lcb-clip" });
    ctx.shape(clip, "rect", { x: 36, y: 16, width: 568, height: 368, rx: 14 });

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const hv = ctx.handle(handleLayer, toPx(v[0]), toPy(v[1]), {
      color: "var(--vec-svg-blue)",
      r: 13,
      hitR: 26,
      label: "v",
      attrs: { "aria-label": "Drag outbound arrow v" },
      onDrag: {
        onMove: (px, py) => {
          const nx = clamp(Math.round((px - ox) / sc), -5, 5);
          const ny = clamp(Math.round((oy - py) / sc), -3, 3);
          if (nx !== v[0] || ny !== v[1]) {
            v = [nx, ny];
            ctx.sfx.pop();
            render();
          }
        },
      },
    });

    const hw = ctx.handle(handleLayer, toPx(v[0] + w[0]), toPy(v[1] + w[1]), {
      color: "var(--vec-svg-amber-stroke)",
      r: 13,
      hitR: 26,
      label: "w",
      pulse: true,
      attrs: { "aria-label": "Drag return arrow w home" },
      onDrag: {
        onMove: (px, py) => {
          const tx = clamp(Math.round((px - ox) / sc), -5, 5);
          const ty = clamp(Math.round((oy - py) / sc), -4, 4);
          const nx = tx - v[0];
          const ny = ty - v[1];
          if (nx !== w[0] || ny !== w[1]) {
            w = [nx, ny];
            ctx.sfx.pop();
            render();
          }
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      drawGrid(ctx, drawLayer, { ox, oy, sx: sc, sy: sc, xMin: -6, xMax: 6, yMin: -4, yMax: 4 });

      const sx = v[0] + w[0];
      const sy = v[1] + w[1];
      const balanced = sx === 0 && sy === 0;

      ctx.shape(drawLayer, "circle", {
        cx: ox,
        cy: oy,
        r: balanced ? 26 : 19,
        fill: balanced ? "var(--vec-svg-green-fill)" : "var(--vec-svg-panel)",
        stroke: balanced ? "var(--vec-svg-green)" : "var(--vec-svg-axis)",
        "stroke-width": balanced ? 3 : 2,
      });
      if (!balanced) {
        ctx.shape(drawLayer, "text", { x: ox, y: oy + 8, "text-anchor": "middle", "font-size": 20 }, "🏠");
      }

      if (!balanced) {
        drawArrow(ctx, drawLayer, ox, oy, toPx(sx), toPy(sy), "var(--vec-svg-coral)", {
          width: 3.5,
          dash: "5 4",
          opacity: 0.75,
        });
      }

      drawArrow(ctx, drawLayer, ox, oy, toPx(v[0]), toPy(v[1]), "var(--vec-svg-blue)", { width: 5.5 });
      drawArrow(
        ctx,
        drawLayer,
        toPx(v[0]),
        toPy(v[1]),
        toPx(sx),
        toPy(sy),
        balanced ? "var(--vec-svg-green)" : "var(--vec-svg-amber-stroke)",
        { width: 5.5 },
      );

      const vMidX = toPx(v[0] * 0.5);
      const vMidY = toPy(v[1] * 0.5);
      const vNearXAxis = Math.abs(v[1]) <= 0.65;
      const vLblX = vNearXAxis ? vMidX : vMidX - 14;
      const vLblY = vNearXAxis ? oy - 16 : Math.abs(vMidY - (oy + 22)) < 16 ? vMidY - 14 : vMidY - 12;
      placeLabel(ctx, drawLayer, vLblX, vLblY, "v", "var(--vec-svg-blue)");

      const wMidX = toPx(v[0] + w[0] * 0.5);
      const wMidY = toPy(v[1] + w[1] * 0.5);
      const wNearXAxis = Math.abs(v[1] + w[1] * 0.5) <= 0.65;
      const wLblX = wNearXAxis ? wMidX : wMidX + 14;
      let wLblY = wNearXAxis
        ? vNearXAxis && Math.abs(wMidX - vMidX) < 34
          ? oy - 34
          : oy - 16
        : wMidY + 18;
      if (!wNearXAxis && Math.abs(wLblY - (oy + 22)) < 16) wLblY = oy - 16;
      placeLabel(
        ctx,
        drawLayer,
        wLblX,
        wLblY,
        balanced ? "−v" : "w",
        balanced ? "var(--vec-svg-green)" : "var(--vec-svg-amber)",
      );

      moveHandle(hv, toPx(v[0]), toPy(v[1]));
      moveHandle(
        hw,
        toPx(sx),
        toPy(sy),
        balanced ? "var(--vec-svg-green)" : "var(--vec-svg-amber-stroke)",
      );
      const hwTxt = hw.querySelector("text");
      if (hwTxt) hwTxt.textContent = balanced ? "🏠" : "w";

      if (balanced && !wasBalanced) ctx.sfx.win();
      wasBalanced = balanced;

      if (balanced) {
        ctx.status(`Balanced! (${v[0]}, ${v[1]}) + (${w[0]}, ${w[1]}) = (0, 0)`, "good");
      } else {
        ctx.status(`Landed at (${sx}, ${sy}) — pull w back to (0, 0)!`);
      }

      addReadout(ctx, [
        ["Walk v", `(${v[0]}, ${v[1]})`, "var(--vec-svg-blue)"],
        ["Return w", `(${w[0]}, ${w[1]})`, balanced ? "var(--vec-svg-green)" : "var(--vec-svg-amber)"],
        ["Sum v + w", `(${sx}, ${sy})`, balanced ? "var(--vec-svg-green)" : "var(--vec-svg-coral)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn(
        "🔄 Flip −v",
        () => {
          w = [-v[0], -v[1]];
          ctx.sfx.chime();
          render();
        },
        { primary: true, className: "vec-btn-mint" },
      ),
    ]);

    const presets = ctx.chipGroup(
      [
        ["walk", "(3, 2)"],
        ["climb", "(-2, 3)"],
        ["east", "(4, 0)"],
      ],
      "walk",
      (val) => {
        if (val === "walk") v = [3, 2];
        else if (val === "climb") v = [-2, 3];
        else v = [4, 0];
        w = [-Math.sign(v[0]), -Math.sign(v[1])];
        wasBalanced = false;
        render();
      },
    );
    ctx.controls.append(presets);

    render();
  }

  // 3. 7-12: Scale & Flip: k·v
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

    const defs = ctx.shape(svg, "defs", {});
    const clip = ctx.shape(defs, "clipPath", { id: "vec-lcb-clip" });
    ctx.shape(clip, "rect", { x: 36, y: 16, width: 568, height: 368, rx: 14 });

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
      const kColor =
        k > 0.01 ? "var(--vec-svg-green)" : k < -0.01 ? "var(--vec-svg-coral)" : "var(--vec-svg-amber-stroke)";

      // Guide line through v
      if (vLen > 0.1) {
        const ux = v[0] / vLen;
        const uy = v[1] / vLen;
        ctx.shape(drawLayer, "line", {
          x1: toPx(-ux * 6.2),
          y1: toPy(-uy * 6.2),
          x2: toPx(ux * 6.2),
          y2: toPy(uy * 6.2),
          stroke: "var(--vec-svg-grid)",
          "stroke-width": 1.5,
          "stroke-dasharray": "4 4",
        });
      }

      // Scaled vector k*v
      drawArrow(ctx, drawLayer, ox, oy, toPx(kvx), toPy(kvy), kColor, { width: 7, opacity: 0.9 });
      // Base vector v
      drawArrow(ctx, drawLayer, ox, oy, toPx(v[0]), toPy(v[1]), "var(--vec-svg-blue)", { width: 4 });

      // Offset "v" and "k·v" onto opposite perpendicular sides of the ray, clamped above rail (y <= 304)
      const safeLen = Math.max(0.2, vLen);
      const pxPerp = -v[1] / safeLen; // SVG x-perp
      const pyPerp = -v[0] / safeLen; // SVG y-perp (since screen y is flipped)
      const clearTick = (lx, ly) => {
        let x = lx;
        let y = ly;
        if (Math.abs(y - (oy + 22)) < 18) y = y < oy + 22 ? oy - 14 : oy + 40;
        if (Math.abs(x - (ox - 12)) < 24) x = x <= ox - 12 ? ox - 36 : ox + 14;
        return [clamp(x, 42, 598), clamp(y, 22, 304)];
      };
      const [vLabelX, vLabelY] = clearTick(toPx(v[0] * 0.65) + pxPerp * 20, toPy(v[1] * 0.65) + pyPerp * 20);
      placeLabel(ctx, drawLayer, vLabelX, vLabelY, "v", "var(--vec-svg-blue)");
      if (Math.abs(k) >= 0.2) {
        const kvFrac = Math.abs(k) >= 1.2 ? 0.78 : 0.65;
        let [kvLabelX, kvLabelY] = clearTick(
          toPx(kvx * kvFrac) - pxPerp * 22,
          toPy(kvy * kvFrac) - pyPerp * 22,
        );
        if (Math.hypot(kvLabelX - vLabelX, kvLabelY - vLabelY) < 28) {
          kvLabelY = clamp(kvLabelY + (kvLabelY >= vLabelY ? 22 : -22), 22, 304);
        }
        placeLabel(ctx, drawLayer, kvLabelX, kvLabelY, `${fmtInt(k)}v`, kColor);
      }

      // Scalar rail panel at bottom
      ctx.shape(drawLayer, "rect", {
        x: 64,
        y: 318,
        width: 512,
        height: 62,
        rx: 14,
        class: "vec-svg-panel",
        "stroke-width": 1.5,
      });
      ctx.shape(drawLayer, "line", {
        x1: railX0,
        y1: railY,
        x2: railX1,
        y2: railY,
        stroke: "var(--vec-svg-axis)",
        "stroke-width": 4,
        "stroke-linecap": "round",
      });
      for (const tick of [-2, -1, 0, 1, 2]) {
        const tx = kToPx(tick);
        ctx.shape(drawLayer, "line", {
          x1: tx,
          y1: railY - 7,
          x2: tx,
          y2: railY + 7,
          stroke: "var(--vec-svg-axis)",
          "stroke-width": tick === 0 ? 2.5 : 1.5,
        });
        ctx.shape(
          drawLayer,
          "text",
          {
            x: tx,
            y: railY - 12,
            "text-anchor": "middle",
            "font-size": 11.5,
            "font-weight": 800,
            fill: "var(--vec-svg-muted)",
          },
          tick > 0 ? `+${tick}` : String(tick),
        );
      }
      ctx.shape(
        drawLayer,
        "text",
        { x: 90, y: railY + 5, "text-anchor": "middle", "font-size": 13, "font-weight": 800 },
        "k =",
      );

      moveHandle(hv, toPx(v[0]), toPy(v[1]));
      moveHandle(hk, kToPx(k), railY, kColor);

      if (k === 0) {
        ctx.status("k = 0 squashes the arrow to the zero dot (0, 0)!", "warn");
      } else if (k < 0) {
        ctx.status(`Negative k = ${fmtInt(k)} flips direction & scales ${Math.abs(k)}×!`);
      } else {
        ctx.status(`Positive k = ${fmtInt(k)} keeps direction & scales ${k}×!`);
      }

      addReadout(ctx, [
        ["Scalar k", fmt(k, 2), kColor],
        ["Vector v", `(${fmtInt(v[0])}, ${fmtInt(v[1])})`, "var(--vec-svg-blue)"],
        ["Scaled k·v", `(${fmt(kvx, 1)}, ${fmt(kvy, 1)})`, kColor],
        ["Length |k|‖v‖", fmt(kvLen, 2)],
      ]);
    }

    const kChips = ctx.chipGroup(
      [
        ["-2", "k = −2"],
        ["-1", "k = −1"],
        ["0", "k = 0"],
        ["0.5", "k = 0.5"],
        ["2", "k = 2"],
      ],
      "1.5",
      (val) => {
        k = Number(val);
        render();
      },
    );
    ctx.controls.append(kChips);

    const snapBtn = ctx.btn(
      "Step: 0.5",
      () => {
        snapHalf = !snapHalf;
        snapBtn.textContent = snapHalf ? "Step: 0.5" : "Step: Smooth";
        snapBtn.setAttribute("aria-pressed", String(snapHalf));
        ctx.sfx.pop();
      },
      { pressed: true, className: "vec-btn-sky" },
    );
    ctrlRow(ctx, [
      snapBtn,
      ctx.btn(
        "↺ Reset",
        () => {
          v = [2, 1];
          k = 1.5;
          kChips.setValue("1.5");
          ctx.sfx.pop();
          render();
        },
        { className: "vec-btn-mint" },
      ),
    ]);

    render();
  }

  // 4. 7-12: Subtraction: Arrow Between Tips (b - a)
  function mountVectorSubtractionGap(ctx) {
    const svg = ctx.svg("Vector subtraction b minus a between arrow tips", "0 0 640 400");
    ctx.stage.append(svg);

    let a = [3, 1];
    let b = [1, 3];
    let mode = "tip"; // tip | ghost

    const ox = 320;
    const oy = 210;
    const sc = 38;
    const toPx = (x) => ox + x * sc;
    const toPy = (y) => oy - y * sc;

    const defs = ctx.shape(svg, "defs", {});
    const clip = ctx.shape(defs, "clipPath", { id: "vec-lcb-clip" });
    ctx.shape(clip, "rect", { x: 36, y: 16, width: 568, height: 368, rx: 14 });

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
          const nx = clamp(Math.round(((px - ox) / sc) * 2) / 2, -5, 5);
          const ny = clamp(Math.round(((oy - py) / sc) * 2) / 2, -3.5, 3.5);
          a = [nx, ny];
          ctx.sfx.tone(260 + nx * 15, 0.04);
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
          const nx = clamp(Math.round(((px - ox) / sc) * 2) / 2, -5, 5);
          const ny = clamp(Math.round(((oy - py) / sc) * 2) / 2, -3.5, 3.5);
          b = [nx, ny];
          ctx.sfx.tone(320 + ny * 15, 0.04);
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
        // Show b + (-a) from origin AND parallelogram ghost
        drawArrow(ctx, drawLayer, toPx(b[0]), toPy(b[1]), toPx(dx), toPy(dy), "var(--vec-svg-blue)", {
          width: 3.5,
          dash: "6 5",
          opacity: 0.72,
        });
        drawArrow(ctx, drawLayer, ox, oy, toPx(dx), toPy(dy), "var(--vec-svg-green)", {
          width: 5,
          opacity: 0.9,
        });
        placeLabel(
          ctx,
          drawLayer,
          toPx(b[0] - a[0] * 0.5) - 12,
          toPy(b[1] - a[1] * 0.5) - 12,
          "−a",
          "var(--vec-svg-blue)",
        );
        placeLabel(ctx, drawLayer, toPx(dx * 0.6), toPy(dy * 0.6) + 18, "b − a", "var(--vec-svg-green)");
      }

      drawArrow(ctx, drawLayer, ox, oy, toPx(a[0]), toPy(a[1]), "var(--vec-svg-blue)", { width: 5 });
      drawArrow(ctx, drawLayer, ox, oy, toPx(b[0]), toPy(b[1]), "var(--vec-svg-amber-stroke)", { width: 5 });

      // Tip-to-tip arrow from a's tip to b's tip
      drawArrow(
        ctx,
        drawLayer,
        toPx(a[0]),
        toPy(a[1]),
        toPx(b[0]),
        toPy(b[1]),
        "var(--vec-svg-green)",
        { width: 5, dash: mode === "ghost" ? "5 4" : "" },
      );

      placeLabel(ctx, drawLayer, toPx(a[0] * 0.5), toPy(a[1] * 0.5) + 18, "a", "var(--vec-svg-blue)");
      placeLabel(ctx, drawLayer, toPx(b[0] * 0.5) - 14, toPy(b[1] * 0.5), "b", "var(--vec-svg-amber)");
      if (mode === "tip" && Math.hypot(dx, dy) > 0.2) {
        placeLabel(
          ctx,
          drawLayer,
          toPx((a[0] + b[0]) * 0.5) + 14,
          toPy((a[1] + b[1]) * 0.5) - 12,
          "b − a",
          "var(--vec-svg-green)",
        );
      }

      moveHandle(ha, toPx(a[0]), toPy(a[1]));
      moveHandle(hb, toPx(b[0]), toPy(b[1]));

      const dist = Math.hypot(dx, dy);
      ctx.status(
        mode === "tip"
          ? `a + (b − a) = b! Gap arrow is (${fmtInt(dx)}, ${fmtInt(dy)})`
          : `Ghost triangle: b + (−a) = (${fmtInt(dx)}, ${fmtInt(dy)})`,
      );

      addReadout(ctx, [
        ["Arrow a", `(${fmtInt(a[0])}, ${fmtInt(a[1])})`, "var(--vec-svg-blue)"],
        ["Arrow b", `(${fmtInt(b[0])}, ${fmtInt(b[1])})`, "var(--vec-svg-amber)"],
        ["Diff b − a", `(${fmtInt(dx)}, ${fmtInt(dy)})`, "var(--vec-svg-green)"],
        ["Gap ‖b−a‖", fmt(dist, 2)],
      ]);
    }

    const modeChips = ctx.chipGroup(
      [
        ["tip", "Tip-to-Tip (b − a)"],
        ["ghost", "b + (−a) Ghost"],
      ],
      "tip",
      (val) => {
        mode = val;
        render();
      },
    );
    ctx.controls.append(modeChips);

    ctrlRow(ctx, [
      ctx.btn(
        "⇄ Swap a ↔ b",
        () => {
          const tmp = a;
          a = b;
          b = tmp;
          ctx.sfx.whoosh();
          render();
        },
        { className: "vec-btn-violet" },
      ),
      ctx.btn(
        "↺ Reset",
        () => {
          a = [3, 1];
          b = [1, 3];
          mode = "tip";
          modeChips.setValue("tip");
          ctx.sfx.pop();
          render();
        },
        { className: "vec-btn-mint" },
      ),
    ]);

    render();
  }

  // 5. HS: Polar Compass & Components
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

    const defs = ctx.shape(svg, "defs", {});
    const clip = ctx.shape(defs, "clipPath", { id: "vec-lcb-clip" });
    ctx.shape(clip, "rect", { x: 36, y: 16, width: 568, height: 368, rx: 14 });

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

      // Polar rings
      for (const ring of [1, 2, 3, 4]) {
        ctx.shape(drawLayer, "circle", {
          cx: ox,
          cy: oy,
          r: ring * sc,
          fill: "none",
          stroke: "var(--vec-svg-grid)",
          "stroke-width": ring === 1 ? 1.6 : 1.2,
          "stroke-dasharray": ring % 2 === 1 ? "4 4" : "",
        });
      }
      // Axes
      ctx.shape(drawLayer, "line", { x1: ox - 180, y1: oy, x2: ox + 180, y2: oy, stroke: "var(--vec-svg-axis)", "stroke-width": 1.6 });
      ctx.shape(drawLayer, "line", { x1: ox, y1: oy - 172, x2: ox, y2: oy + 172, stroke: "var(--vec-svg-axis)", "stroke-width": 1.6 });

      placeLabel(ctx, drawLayer, ox + 190, oy + 5, "E 0°", "var(--vec-svg-muted)", "start", 12);
      placeLabel(ctx, drawLayer, ox, oy - 180, "N 90°", "var(--vec-svg-muted)", "middle", 12);
      placeLabel(ctx, drawLayer, ox - 188, oy + 5, "W 180°", "var(--vec-svg-muted)", "end", 12);
      placeLabel(ctx, drawLayer, ox, oy + 188, "S 270°", "var(--vec-svg-muted)", "middle", 12);

      const rad = (deg * Math.PI) / 180;
      const vx = r * Math.cos(rad);
      const vy = r * Math.sin(rad);

      // Angle arc
      if (deg > 2) {
        const arcR = 30;
        const ex = ox + arcR * Math.cos(rad);
        const ey = oy - arcR * Math.sin(rad);
        const largeArc = deg > 180 ? 1 : 0;
        ctx.shape(drawLayer, "path", {
          d: `M ${ox + arcR} ${oy} A ${arcR} ${arcR} 0 ${largeArc} 0 ${ex.toFixed(1)} ${ey.toFixed(1)}`,
          fill: "none",
          stroke: "var(--vec-svg-violet)",
          "stroke-width": 2.8,
        });
      }

      if (showLegs) {
        // Right triangle fill
        ctx.shape(drawLayer, "polygon", {
          points: `${ox},${oy} ${toPx(vx)},${oy} ${toPx(vx)},${toPy(vy)}`,
          fill: "var(--vec-svg-green-fill)",
          stroke: "none",
        });
        // East leg
        drawArrow(ctx, drawLayer, ox, oy, toPx(vx), oy, "var(--vec-svg-amber-stroke)", { width: 4 });
        // North leg
        drawArrow(ctx, drawLayer, toPx(vx), oy, toPx(vx), toPy(vy), "var(--vec-svg-green)", { width: 4 });

        // Right-angle marker if both legs visible
        if (Math.abs(vx) > 0.35 && Math.abs(vy) > 0.35) {
          const sx = vx >= 0 ? -10 : 10;
          const sy = vy >= 0 ? -10 : 10;
          const cx = toPx(vx);
          ctx.shape(drawLayer, "polyline", {
            points: `${cx + sx},${oy} ${cx + sx},${oy + sy} ${cx},${oy + sy}`,
            fill: "none",
            stroke: "var(--vec-svg-ink)",
            "stroke-width": 1.6,
          });
        }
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

    const legsBtn = ctx.btn(
      "📐 Hide E/N Legs",
      () => {
        showLegs = !showLegs;
        legsBtn.textContent = showLegs ? "📐 Hide E/N Legs" : "📐 Show E/N Legs";
        legsBtn.setAttribute("aria-pressed", String(showLegs));
        ctx.sfx.pop();
        render();
      },
      { pressed: true, className: "vec-btn-mint" },
    );

    const snapBtn = ctx.btn(
      "🧲 Snap 15°",
      () => {
        snap15 = !snap15;
        if (snap15) deg = Math.round(deg / 15) * 15;
        snapBtn.setAttribute("aria-pressed", String(snap15));
        ctx.sfx.pop();
        render();
      },
      { pressed: false, className: "vec-btn-sky" },
    );

    ctrlRow(ctx, [legsBtn, snapBtn]);

    const angleChips = ctx.chipGroup(
      [
        ["0", "0°"],
        ["30", "30°"],
        ["45", "45°"],
        ["60", "60°"],
        ["135", "135°"],
      ],
      "37",
      (val) => {
        deg = Number(val);
        render();
      },
    );
    ctx.controls.append(angleChips);

    render();
  }

  // 6. HS: Dot Product Flashlight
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

    const defs = ctx.shape(svg, "defs", {});
    const clip = ctx.shape(defs, "clipPath", { id: "vec-lcb-clip" });
    ctx.shape(clip, "rect", { x: 36, y: 16, width: 568, height: 368, rx: 14 });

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

      // Infinite line along b
      ctx.shape(drawLayer, "line", {
        x1: toPx(-ux * 6),
        y1: toPy(-uy * 6),
        x2: toPx(ux * 6),
        y2: toPy(uy * 6),
        stroke: "var(--vec-svg-grid)",
        "stroke-width": 2,
        "stroke-dasharray": "5 5",
      });

      const cosTheta = lenA > 1e-6 ? clamp(dot / (lenA * lenB), -1, 1) : 1;
      const isPerp = lenA > 0.1 && lenB > 0.1 && Math.abs(cosTheta) < 0.03;
      const toneColor =
        lenA <= 0.1
          ? "var(--vec-svg-muted)"
          : isPerp
            ? "var(--vec-svg-violet)"
            : dot > 0
              ? "var(--vec-svg-green)"
              : "var(--vec-svg-coral)";

      // Flashlight beam perpendicular to b from a down to projection p
      ctx.shape(drawLayer, "line", {
        x1: toPx(a[0]),
        y1: toPy(a[1]),
        x2: toPx(px),
        y2: toPy(py),
        stroke: toneColor,
        "stroke-width": 2.6,
        "stroke-dasharray": "6 4",
      });

      // Right angle corner at projection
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
        ctx.shape(drawLayer, "polyline", {
          points: `${p1} ${p2} ${p3}`,
          fill: "none",
          stroke: toneColor,
          "stroke-width": 1.8,
        });
      }

      // Shadow segment on b's line
      drawArrow(ctx, drawLayer, ox, oy, toPx(px), toPy(py), toneColor, { width: 8, opacity: 0.72 });

      // Flashlight icon floating above a
      const nX = -uy;
      const nY = ux;
      const side = (a[0] - px) * nX + (a[1] - py) * nY >= 0 ? 1 : -1;
      ctx.shape(
        drawLayer,
        "text",
        {
          x: clamp(toPx(a[0] + side * nX * 0.7), 34, 606),
          y: clamp(toPy(a[1] + side * nY * 0.7), 28, 376),
          "text-anchor": "middle",
          "font-size": 20,
        },
        "🔦",
      );

      drawArrow(ctx, drawLayer, ox, oy, toPx(b[0]), toPy(b[1]), "var(--vec-svg-amber-stroke)", { width: 4.5 });
      drawArrow(ctx, drawLayer, ox, oy, toPx(a[0]), toPy(a[1]), "var(--vec-svg-blue)", { width: 5.5 });

      moveHandle(ha, toPx(a[0]), toPy(a[1]));
      moveHandle(hb, toPx(b[0]), toPy(b[1]));

      const angDeg = Math.round((Math.acos(cosTheta) * 180) / Math.PI);

      if (lenA <= 0.1) {
        ctx.status(`Zero vector a = (0, 0) · dot product a·b = 0.00`);
      } else if (isPerp) {
        ctx.status(`90° Perpendicular! Dot product a·b ≈ 0 (zero shadow)`, "warn");
      } else if (dot > 0) {
        ctx.status(`Same way (${angDeg}°): positive shadow a·b = +${fmt(dot, 2)}`, "good");
      } else {
        ctx.status(`Opposite way (${angDeg}°): negative a·b = ${fmt(dot, 2)}`, "danger");
      }

      addReadout(ctx, [
        ["Dot a·b", fmt(dot, 2), toneColor],
        ["Angle θ", lenA < 1e-6 ? "0° (a=0)" : `${angDeg}°`],
        ["Shadow len", fmt(scalarProj, 2), toneColor],
      ]);
    }

    const presets = ctx.chipGroup(
      [
        ["same", "Same 0°"],
        ["acute", "Acute 45°"],
        ["perp", "90° Zero"],
        ["obtuse", "Opp 150°"],
      ],
      "acute",
      (val) => {
        b = [3.5, 0];
        if (val === "same") a = [3, 0];
        else if (val === "acute") a = [2.4, 2.4];
        else if (val === "perp") a = [0, 3];
        else a = [-2.6, 1.5];
        if (val === "perp") ctx.sfx.chime();
        render();
      },
    );
    ctx.controls.append(presets);

    ctrlRow(ctx, [
      ctx.btn(
        "Unit b̂ (‖b‖=1)",
        () => {
          const lb = Math.max(0.4, Math.hypot(b[0], b[1]));
          b = [Math.round((b[0] / lb) * 100) / 100, Math.round((b[1] / lb) * 100) / 100];
          ctx.sfx.pop();
          render();
        },
        { className: "vec-btn-amber" },
      ),
    ]);

    render();
  }

  // 7. UG: Reach the Flag: c1*u + c2*v
  function mountLinearComboBasis(ctx) {
    const svg = ctx.svg("Parallelogram linear combination c1 u plus c2 v reaching target flag", "0 0 640 400");
    ctx.stage.append(svg);

    const bases = {
      skew: { u: [2, 0.5], v: [0.5, 2], flag: [3.5, 3.0] },
      shear: { u: [2, 0], v: [1, 1.5], flag: [4.0, 3.0] },
      slanted: { u: [2, 1], v: [-1, 1.5], flag: [2.0, 3.5] },
    };

    let basisKey = "skew";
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

    const defs = ctx.shape(svg, "defs", {});
    const clip = ctx.shape(defs, "clipPath", { id: "vec-lcb-clip" });
    ctx.shape(clip, "rect", { x: 36, y: 16, width: 568, height: 368, rx: 14 });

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

      // Faint skewed grid lines along u and v (clipped cleanly inside stage frame)
      const skewGrid = ctx.shape(drawLayer, "g", { "clip-path": "url(#vec-lcb-clip)" });
      for (let i = -3; i <= 3; i++) {
        ctx.shape(skewGrid, "line", {
          x1: toPx(i * v[0] - 3 * u[0]),
          y1: toPy(i * v[1] - 3 * u[1]),
          x2: toPx(i * v[0] + 3 * u[0]),
          y2: toPy(i * v[1] + 3 * u[1]),
          stroke: "var(--vec-svg-blue)",
          "stroke-width": 0.9,
          opacity: 0.22,
        });
        ctx.shape(skewGrid, "line", {
          x1: toPx(i * u[0] - 3 * v[0]),
          y1: toPy(i * u[1] - 3 * v[1]),
          x2: toPx(i * u[0] + 3 * v[0]),
          y2: toPy(i * u[1] + 3 * v[1]),
          stroke: "var(--vec-svg-amber-stroke)",
          "stroke-width": 0.9,
          opacity: 0.22,
        });
      }

      const p1x = c1 * u[0];
      const p1y = c1 * u[1];
      const p2x = c2 * v[0];
      const p2y = c2 * v[1];
      const px = p1x + p2x;
      const py = p1y + p2y;

      // Parallelogram fill
      ctx.shape(drawLayer, "polygon", {
        points: `${ox},${oy} ${toPx(p1x)},${toPy(p1y)} ${toPx(px)},${toPy(py)} ${toPx(p2x)},${toPy(p2y)}`,
        fill: "var(--vec-svg-green-fill)",
        stroke: "none",
      });

      // Basis unit arrows u and v
      drawArrow(ctx, drawLayer, ox, oy, toPx(u[0]), toPy(u[1]), "var(--vec-svg-blue)", { width: 3, opacity: 0.5 });
      drawArrow(ctx, drawLayer, ox, oy, toPx(v[0]), toPy(v[1]), "var(--vec-svg-amber-stroke)", { width: 3, opacity: 0.5 });

      // Scaled path c1*u then c2*v
      drawArrow(ctx, drawLayer, ox, oy, toPx(p1x), toPy(p1y), "var(--vec-svg-blue)", { width: 5 });
      drawArrow(ctx, drawLayer, toPx(p1x), toPy(p1y), toPx(px), toPy(py), "var(--vec-svg-amber-stroke)", { width: 5 });

      // Target flag
      const dist = Math.hypot(px - flag[0], py - flag[1]);
      const reached = dist < 0.2;
      ctx.shape(drawLayer, "circle", {
        cx: toPx(flag[0]),
        cy: toPy(flag[1]),
        r: reached ? 24 : 18,
        fill: reached ? "var(--vec-svg-green-fill)" : "var(--vec-svg-violet-fill)",
        stroke: reached ? "var(--vec-svg-green)" : "var(--vec-svg-violet)",
        "stroke-width": 2.5,
      });
      ctx.shape(
        drawLayer,
        "text",
        { x: toPx(flag[0]), y: toPy(flag[1]) + 8, "text-anchor": "middle", "font-size": 22 },
        "🚩",
      );

      // Sum result arrow
      drawArrow(ctx, drawLayer, ox, oy, toPx(px), toPy(py), "var(--vec-svg-green)", { width: 3.5, dash: "5 4" });
      moveHandle(hP, toPx(px), toPy(py));

      if (reached && !hitBefore) ctx.sfx.win();
      hitBefore = reached;

      if (reached) {
        ctx.status(`Flag captured! ${fmt(c1, 2)}u + ${fmt(c2, 2)}v`, "good");
      } else {
        ctx.status(`Path: ${fmt(c1, 2)}u + ${fmt(c2, 2)}v · Gap ${fmt(dist, 2)}`);
      }

      addReadout(ctx, [
        ["Weights (c₁,c₂)", `(${fmt(c1, 2)}, ${fmt(c2, 2)})`, "var(--vec-svg-green)"],
        ["Point P", `(${fmt(px, 2)}, ${fmt(py, 2)})`],
        ["Flag Goal", `(${fmt(flag[0], 1)}, ${fmt(flag[1], 1)})`, "var(--vec-svg-violet)"],
      ]);
    }

    const basisChips = ctx.chipGroup(
      [
        ["skew", "Skew"],
        ["shear", "Shear"],
        ["slanted", "Slanted"],
      ],
      "skew",
      (val) => {
        basisKey = val;
        u = [...bases[val].u];
        v = [...bases[val].v];
        flag = [...bases[val].flag];
        c1 = 1;
        c2 = 0.5;
        hitBefore = false;
        render();
      },
    );
    ctx.controls.append(basisChips);

    ctrlRow(ctx, [
      ctx.btn("c₁ −", () => { c1 = clamp(c1 - 0.5, -2.5, 2.5); ctx.sfx.pop(); render(); }, { className: "vec-btn-sky", ariaLabel: "Decrease c1 by 0.5" }),
      ctx.btn("c₁ +", () => { c1 = clamp(c1 + 0.5, -2.5, 2.5); ctx.sfx.pop(); render(); }, { className: "vec-btn-sky", ariaLabel: "Increase c1 by 0.5" }),
      ctx.btn("c₂ −", () => { c2 = clamp(c2 - 0.5, -2.5, 2.5); ctx.sfx.pop(); render(); }, { className: "vec-btn-amber", ariaLabel: "Decrease c2 by 0.5" }),
      ctx.btn("c₂ +", () => { c2 = clamp(c2 + 0.5, -2.5, 2.5); ctx.sfx.pop(); render(); }, { className: "vec-btn-amber", ariaLabel: "Increase c2 by 0.5" }),
    ]);

    ctrlRow(ctx, [
      ctx.btn(
        "🎯 Solve Flag",
        () => {
          const det = u[0] * v[1] - u[1] * v[0];
          if (Math.abs(det) > 0.1) {
            c1 = clamp((flag[0] * v[1] - flag[1] * v[0]) / det, -2.5, 2.5);
            c2 = clamp((u[0] * flag[1] - u[1] * flag[0]) / det, -2.5, 2.5);
          }
          render();
        },
        { className: "vec-btn-mint" },
      ),
      ctx.btn(
        "🚩 Move Flag",
        () => {
          const kc1 = [1.5, -1, 2, 0.5][Math.floor(Math.random() * 4)];
          const kc2 = [1, 1.5, -1, 2][Math.floor(Math.random() * 4)];
          flag = [
            Math.round((kc1 * u[0] + kc2 * v[0]) * 4) / 4,
            Math.round((kc1 * u[1] + kc2 * v[1]) * 4) / 4,
          ];
          hitBefore = false;
          ctx.sfx.whoosh();
          render();
        },
        { className: "vec-btn-violet" },
      ),
    ]);

    render();
  }

  // 8. UG: Cross Product Area & Torque
  function mountCrossProductTorque(ctx) {
    const svg = ctx.svg("3D oblique parallelogram spanned by a and b with signed cross product z arrow", "0 0 640 400");
    ctx.stage.append(svg);

    let a = [2.2, 0.4];
    let b = [0.6, 2.0];

    const ox = 310;
    const oy = 225;
    // Right-handed oblique projection: +x down-right, +y up-right, +z straight up!
    const axX = 46, axY = 16;
    const ayX = 36, ayY = -22;
    const azY = -26;
    const detP = axX * ayY - ayX * axY;

    const proj = (x, y, z = 0) => [ox + x * axX + y * ayX, oy + x * axY + y * ayY + z * azY];
    const unproj = (px, py) => {
      const dx = px - ox;
      const dy = py - oy;
      const x = (dx * ayY - ayX * dy) / detP;
      const y = (axX * dy - dx * axY) / detP;
      return [clamp(Math.round(x * 5) / 5, -2.6, 2.6), clamp(Math.round(y * 5) / 5, -2.6, 2.6)];
    };

    const defs = ctx.shape(svg, "defs", {});
    const clip = ctx.shape(defs, "clipPath", { id: "vec-lcb-clip" });
    ctx.shape(clip, "rect", { x: 36, y: 16, width: 568, height: 368, rx: 14 });

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const ha = ctx.handle(handleLayer, ...proj(a[0], a[1]), {
      color: "var(--vec-svg-blue)",
      r: 13,
      hitR: 26,
      label: "a",
      pulse: true,
      attrs: { "aria-label": "Drag wrench vector a on tilted plane" },
      onDrag: {
        onMove: (px, py) => {
          a = unproj(px, py);
          ctx.sfx.tone(260 + Math.abs(a[0] * b[1] - a[1] * b[0]) * 25, 0.04);
          render();
        },
      },
    });

    const hb = ctx.handle(handleLayer, ...proj(b[0], b[1]), {
      color: "var(--vec-svg-amber-stroke)",
      r: 13,
      hitR: 26,
      label: "b",
      attrs: { "aria-label": "Drag force vector b on tilted plane" },
      onDrag: {
        onMove: (px, py) => {
          b = unproj(px, py);
          ctx.sfx.tone(260 + Math.abs(a[0] * b[1] - a[1] * b[0]) * 25, 0.04);
          render();
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();

      // Tilted 3D ground grid
      for (let i = -3; i <= 3; i++) {
        const [x1, y1] = proj(i, -3);
        const [x2, y2] = proj(i, 3);
        ctx.shape(drawLayer, "line", { x1, y1, x2, y2, stroke: "var(--vec-svg-grid)", "stroke-width": i === 0 ? 1.8 : 1 });
        const [u1, v1] = proj(-3, i);
        const [u2, v2] = proj(3, i);
        ctx.shape(drawLayer, "line", { x1: u1, y1: v1, x2: u2, y2: v2, stroke: "var(--vec-svg-grid)", "stroke-width": i === 0 ? 1.8 : 1 });
      }

      // Vertical z-axis pole
      ctx.shape(drawLayer, "line", {
        x1: ox,
        y1: 36,
        x2: ox,
        y2: 368,
        stroke: "var(--vec-svg-axis)",
        "stroke-width": 1.6,
        "stroke-dasharray": "5 5",
      });
      placeLabel(ctx, drawLayer, ox + 16, 46, "+z (CCW)", "var(--vec-svg-muted)", "start", 11.5);
      placeLabel(ctx, drawLayer, ox + 16, 366, "−z (CW)", "var(--vec-svg-muted)", "start", 11.5);

      const crossZ = a[0] * b[1] - a[1] * b[0];
      const pos = crossZ >= 0;
      const zeroArea = Math.abs(crossZ) < 0.12;
      const areaColor = zeroArea
        ? "var(--vec-svg-violet)"
        : pos
          ? "var(--vec-svg-green)"
          : "var(--vec-svg-coral)";
      const areaFill = zeroArea
        ? "var(--vec-svg-violet-fill)"
        : pos
          ? "var(--vec-svg-green-fill)"
          : "var(--vec-svg-coral-fill)";

      // Parallelogram on tilted plane
      const p0 = proj(0, 0);
      const pa = proj(a[0], a[1]);
      const pb = proj(b[0], b[1]);
      const pab = proj(a[0] + b[0], a[1] + b[1]);
      ctx.shape(drawLayer, "polygon", {
        points: [p0, pa, pab, pb].map((p) => p.map((n) => n.toFixed(1)).join(",")).join(" "),
        fill: areaFill,
        stroke: areaColor,
        "stroke-width": 2,
      });

      // Out-of-plane cross product z arrow (clamped inside viewBox)
      const zClamped = clamp(crossZ, -6.4, 5.4);
      const zTip = proj(0, 0, zClamped);
      drawArrow(ctx, drawLayer, ox, oy, zTip[0], clamp(zTip[1], 44, 366), areaColor, { width: 6.5 });
      if (!zeroArea) {
        placeLabel(
          ctx,
          drawLayer,
          ox - 16,
          clamp(zTip[1], 56, 356),
          `a×b = ${fmt(crossZ, 1)}k̂`,
          areaColor,
          "end",
          12.5,
        );
      }

      drawArrow(ctx, drawLayer, ox, oy, pa[0], pa[1], "var(--vec-svg-blue)", { width: 5 });
      drawArrow(ctx, drawLayer, ox, oy, pb[0], pb[1], "var(--vec-svg-amber-stroke)", { width: 5 });

      moveHandle(ha, pa[0], pa[1]);
      moveHandle(hb, pb[0], pb[1]);

      if (zeroArea) {
        ctx.status("Parallel vectors: area = 0, zero torque!", "warn");
      } else if (pos) {
        ctx.status(`CCW curl → +z up! Signed area = +${fmt(crossZ, 2)}`, "good");
      } else {
        ctx.status(`CW curl → −z down! Signed area = ${fmt(crossZ, 2)}`, "danger");
      }

      addReadout(ctx, [
        ["a × b (z)", fmt(crossZ, 2), areaColor],
        ["Area |a×b|", fmt(Math.abs(crossZ), 2)],
        ["Spin", zeroArea ? "Zero (Collinear)" : pos ? "CCW (+z Up)" : "CW (−z Down)", areaColor],
      ]);
    }

    const presets = ctx.chipGroup(
      [
        ["ccw", "CCW +Area"],
        ["cw", "CW −Area"],
        ["zero", "Parallel 0"],
        ["perp", "90° Max"],
      ],
      "ccw",
      (val) => {
        if (val === "ccw") { a = [2.2, 0.4]; b = [0.6, 2.0]; }
        else if (val === "cw") { a = [0.6, 2.0]; b = [2.2, 0.4]; }
        else if (val === "zero") { a = [2.0, 1.0]; b = [1.0, 0.5]; }
        else { a = [2.2, 0]; b = [0, 2.2]; }
        render();
      },
    );
    ctx.controls.append(presets);

    ctrlRow(ctx, [
      ctx.btn(
        "⇄ Swap a ↔ b (Flip Sign)",
        () => {
          const tmp = a;
          a = b;
          b = tmp;
          ctx.sfx.whoosh();
          render();
        },
        { className: "vec-btn-violet" },
      ),
    ]);

    render();
  }

  // 9. MS: Cauchy-Schwarz & Triangle Bound
  function mountCauchySchwarzTriangle(ctx) {
    const svg = ctx.svg("Cauchy-Schwarz and triangle inequality live gauges", "0 0 640 400");
    ctx.stage.append(svg);

    let u = [2.2, 1.0];
    let v = [1.0, 2.0];
    let hitEqBefore = false;

    const ox = 235;
    const oy = 215;
    const sc = 36;
    const toPx = (x) => ox + x * sc;
    const toPy = (y) => oy - y * sc;

    const defs = ctx.shape(svg, "defs", {});
    const clip = ctx.shape(defs, "clipPath", { id: "vec-lcb-clip" });
    ctx.shape(clip, "rect", { x: 36, y: 16, width: 568, height: 368, rx: 14 });

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const hu = ctx.handle(handleLayer, toPx(u[0]), toPy(u[1]), {
      color: "var(--vec-svg-blue)",
      r: 12,
      hitR: 25,
      label: "u",
      attrs: { "aria-label": "Drag vector u tip" },
      onDrag: {
        onMove: (px, py) => {
          u = [
            clamp(Math.round(((px - ox) / sc) * 10) / 10, -4.5, 4.5),
            clamp(Math.round(((oy - py) / sc) * 10) / 10, -3.5, 3.5),
          ];
          ctx.sfx.tone(240 + Math.hypot(u[0], u[1]) * 30, 0.04);
          render();
        },
      },
    });

    const hv = ctx.handle(handleLayer, toPx(u[0] + v[0]), toPy(u[1] + v[1]), {
      color: "var(--vec-svg-amber-stroke)",
      r: 12,
      hitR: 25,
      label: "v",
      pulse: true,
      attrs: { "aria-label": "Drag vector v tip from u" },
      onDrag: {
        onMove: (px, py) => {
          const sx = clamp((px - ox) / sc, -5.0, 5.0);
          const sy = clamp((oy - py) / sc, -4.0, 4.0);
          v = [
            clamp(Math.round((sx - u[0]) * 10) / 10, -4.5, 4.5),
            clamp(Math.round((sy - u[1]) * 10) / 10, -3.5, 3.5),
          ];
          ctx.sfx.tone(280 + Math.hypot(v[0], v[1]) * 30, 0.04);
          render();
        },
      },
    });

    function drawGauge(x, y, w, title, lhs, rhs, color) {
      ctx.shape(drawLayer, "rect", {
        x,
        y,
        width: w,
        height: 128,
        rx: 14,
        class: "vec-svg-panel",
        "stroke-width": 1.5,
      });
      placeLabel(ctx, drawLayer, x + 10, y + 24, title, "var(--vec-svg-ink)", "start", 11.5);
      const maxVal = Math.max(rhs, lhs, 1e-6);
      const barW = w - 24;
      const lhsW = clamp((lhs / maxVal) * barW, 0, barW);

      // Ceiling bar
      ctx.shape(drawLayer, "rect", {
        x: x + 12,
        y: y + 40,
        width: barW,
        height: 20,
        rx: 6,
        fill: "var(--vec-svg-grid)",
      });
      ctx.shape(
        drawLayer,
        "text",
        { x: x + 16, y: y + 54, "font-size": 11, "font-weight": 800, fill: "var(--vec-svg-ink)" },
        `Bound = ${fmt(rhs, 2)}`,
      );

      // LHS bar
      ctx.shape(drawLayer, "rect", {
        x: x + 12,
        y: y + 72,
        width: Math.max(6, lhsW),
        height: 20,
        rx: 6,
        fill: color,
      });
      placeLabel(ctx, drawLayer, x + 12, y + 112, `Actual = ${fmt(lhs, 2)}`, color, "start", 12);
    }

    function render() {
      drawLayer.replaceChildren();
      drawGrid(ctx, drawLayer, { ox, oy, sx: sc, sy: sc, xMin: -5, xMax: 5, yMin: -4, yMax: 4 });

      const nu = Math.hypot(u[0], u[1]);
      const nv = Math.hypot(v[0], v[1]);
      const sx = u[0] + v[0];
      const sy = u[1] + v[1];
      const nSum = Math.hypot(sx, sy);
      const absDot = Math.abs(u[0] * v[0] + u[1] * v[1]);
      const prodNorm = nu * nv;
      const sumNorm = nu + nv;

      const sinApprox = prodNorm > 1e-6 ? Math.abs(u[0] * v[1] - u[1] * v[0]) / prodNorm : 0;
      const isCollinear = prodNorm > 0.08 && sinApprox < 0.05;
      const sameDir = isCollinear && u[0] * v[0] + u[1] * v[1] >= 0;

      // Triangle fill
      ctx.shape(drawLayer, "polygon", {
        points: `${ox},${oy} ${toPx(u[0])},${toPy(u[1])} ${toPx(sx)},${toPy(sy)}`,
        fill: isCollinear ? "var(--vec-svg-green-fill)" : "var(--vec-svg-violet-fill)",
        stroke: "none",
      });

      drawArrow(ctx, drawLayer, ox, oy, toPx(sx), toPy(sy), "var(--vec-svg-green)", { width: 5, dash: "6 4" });
      drawArrow(ctx, drawLayer, ox, oy, toPx(u[0]), toPy(u[1]), "var(--vec-svg-blue)", { width: 5 });
      drawArrow(ctx, drawLayer, toPx(u[0]), toPy(u[1]), toPx(sx), toPy(sy), "var(--vec-svg-amber-stroke)", { width: 5 });

      moveHandle(hu, toPx(u[0]), toPy(u[1]));
      moveHandle(hv, toPx(sx), toPy(sy));

      // Right-hand live gauges
      drawGauge(428, 46, 188, "Cauchy: |u·v| ≤ ‖u‖‖v‖", absDot, prodNorm, isCollinear ? "var(--vec-svg-green)" : "var(--vec-svg-blue)");
      drawGauge(428, 198, 188, "Triangle: ‖u+v‖ ≤ ‖u‖+‖v‖", nSum, sumNorm, sameDir ? "var(--vec-svg-green)" : "var(--vec-svg-amber)");

      if (sameDir && !hitEqBefore) ctx.sfx.win();
      hitEqBefore = sameDir;

      if (sameDir) {
        ctx.status("Collinear same way! Both equalities hit 100%!", "good");
      } else if (isCollinear) {
        ctx.status("Collinear opposite! |u·v| = ‖u‖‖v‖ hits equality!", "good");
      } else {
        ctx.status(`|u·v|=${fmt(absDot, 2)} ≤ ${fmt(prodNorm, 2)} · ‖u+v‖=${fmt(nSum, 2)} ≤ ${fmt(sumNorm, 2)}`);
      }

      const cosAng = prodNorm > 1e-6 ? clamp((u[0] * v[0] + u[1] * v[1]) / prodNorm, -1, 1) : 1;
      const ang = Math.round((Math.acos(cosAng) * 180) / Math.PI);

      addReadout(ctx, [
        ["|u·v| ≤ ‖u‖‖v‖", `${fmt(absDot, 2)} ≤ ${fmt(prodNorm, 2)}`, isCollinear ? "var(--vec-svg-green)" : null],
        ["‖u+v‖ ≤ ‖u‖+‖v‖", `${fmt(nSum, 2)} ≤ ${fmt(sumNorm, 2)}`, sameDir ? "var(--vec-svg-green)" : null],
        ["Angle θ", prodNorm < 1e-6 ? "0°" : `${ang}°`],
      ]);
    }

    const presets = ctx.chipGroup(
      [
        ["same", "Collinear (=)"],
        ["perp", "90° Perp"],
        ["opp", "Opposite (−)"],
        ["skew", "Skew"],
      ],
      "skew",
      (val) => {
        if (val === "same") { u = [2, 1]; v = [2, 1]; }
        else if (val === "perp") { u = [2.5, 0]; v = [0, 2.5]; }
        else if (val === "opp") { u = [2.4, 1.2]; v = [-1.2, -0.6]; }
        else { u = [2.2, 1.0]; v = [1.0, 2.0]; }
        hitEqBefore = false;
        render();
      },
    );
    ctx.controls.append(presets);

    render();
  }

  // 10. MS: Gram-Schmidt Perpendicularizer
  function mountGramSchmidtPerp(ctx) {
    const svg = ctx.svg("Gram-Schmidt orthogonalization subtracting projection onto v1", "0 0 640 400");
    ctx.stage.append(svg);

    let v1 = [2.6, 0.7];
    let v2 = [1.6, 2.2];
    let step = 1; // 0: raw, 1: subtract proj (w2 perp v1), 2: orthonormal {e1, e2}

    const ox = 310;
    const oy = 235;
    const sc = 48;
    const toPx = (x) => ox + x * sc;
    const toPy = (y) => oy - y * sc;

    const defs = ctx.shape(svg, "defs", {});
    const clip = ctx.shape(defs, "clipPath", { id: "vec-lcb-clip" });
    ctx.shape(clip, "rect", { x: 36, y: 16, width: 568, height: 368, rx: 14 });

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
        ctx.shape(drawLayer, "circle", {
          cx: ox,
          cy: oy,
          r: sc,
          fill: "none",
          stroke: "var(--vec-svg-violet)",
          "stroke-width": 2,
          "stroke-dasharray": "5 4",
        });
      }

      // Raw inputs
      drawArrow(ctx, drawLayer, ox, oy, toPx(v1[0]), toPy(v1[1]), "var(--vec-svg-blue)", {
        width: step === 2 ? 3 : 5,
        opacity: step === 2 ? 0.45 : 1,
      });
      drawArrow(ctx, drawLayer, ox, oy, toPx(v2[0]), toPy(v2[1]), "var(--vec-svg-amber-stroke)", {
        width: step >= 1 ? 3 : 5,
        opacity: step >= 1 ? 0.45 : 1,
      });

      // Projection dashed line
      drawArrow(ctx, drawLayer, ox, oy, toPx(proj[0]), toPy(proj[1]), "var(--vec-svg-coral)", {
        width: 3.5,
        dash: "5 4",
        opacity: 0.8,
      });
      ctx.shape(drawLayer, "line", {
        x1: toPx(v2[0]),
        y1: toPy(v2[1]),
        x2: toPx(proj[0]),
        y2: toPy(proj[1]),
        stroke: "var(--vec-svg-coral)",
        "stroke-width": 2,
        "stroke-dasharray": "4 4",
      });

      if (step === 1 && !dep) {
        drawArrow(ctx, drawLayer, ox, oy, toPx(w2[0]), toPy(w2[1]), "var(--vec-svg-green)", { width: 5.5 });
        const wAnchor = w2[0] <= 0.15 ? "end" : "start";
        const wOff = w2[0] <= 0.15 ? -18 : 18;
        placeLabel(ctx, drawLayer, toPx(w2[0]) + wOff, toPy(w2[1]) - 8, "w₂ ⟂ v₁", "var(--vec-svg-green)", wAnchor);
      } else if (step === 2 && !dep) {
        drawArrow(ctx, drawLayer, ox, oy, toPx(e1[0]), toPy(e1[1]), "var(--vec-svg-blue)", { width: 5.5 });
        drawArrow(ctx, drawLayer, ox, oy, toPx(e2[0]), toPy(e2[1]), "var(--vec-svg-green)", { width: 5.5 });
        placeLabel(ctx, drawLayer, toPx(e1[0]) + 14, toPy(e1[1]) + 18, "e₁", "var(--vec-svg-blue)", "start");
        const eAnchor = e2[0] <= 0.15 ? "end" : "start";
        const eOff = e2[0] <= 0.15 ? -16 : 16;
        placeLabel(ctx, drawLayer, toPx(e2[0]) + eOff, toPy(e2[1]) - 8, "e₂", "var(--vec-svg-green)", eAnchor);
      }

      // Right angle marker when step >= 1 and not dependent
      if (step >= 1 && !dep) {
        const sz = 10;
        const p1 = `${(ox + e1[0] * sz).toFixed(1)},${(oy - e1[1] * sz).toFixed(1)}`;
        const p2 = `${(ox + (e1[0] + e2[0]) * sz).toFixed(1)},${(oy - (e1[1] + e2[1]) * sz).toFixed(1)}`;
        const p3 = `${(ox + e2[0] * sz).toFixed(1)},${(oy - e2[1] * sz).toFixed(1)}`;
        ctx.shape(drawLayer, "polyline", {
          points: `${p1} ${p2} ${p3}`,
          fill: "none",
          stroke: "var(--vec-svg-green)",
          "stroke-width": 2,
        });
      }

      moveHandle(h1, toPx(v1[0]), toPy(v1[1]));
      moveHandle(h2, toPx(v2[0]), toPy(v2[1]));

      if (dep) {
        ctx.status("v₁ and v₂ are parallel — pull v₂ off the line!", "warn");
      } else if (step === 0) {
        ctx.status(`Projection along v₁ is ${fmt(dot12, 2)} · Ready to subtract!`);
      } else if (step === 1) {
        ctx.status(`Subtracted proj! w₂ ⟂ v₁ (dot = 0.00)`, "good");
      } else {
        ctx.status(`Orthonormal frame {e₁, e₂}: ‖e₁‖=1, ‖e₂‖=1, e₁·e₂=0`, "good");
      }

      const shownDot = step === 0 ? v1[0] * v2[0] + v1[1] * v2[1] : dep ? 0 : e1[0] * e2[0] + e1[1] * e2[1];
      addReadout(ctx, [
        ["Proj coeff", fmt(dot12, 2), "var(--vec-svg-coral)"],
        [
          step === 0 ? "v₁ · v₂" : step === 2 ? "e₁ · e₂" : "e₁ · w₂",
          fmt(shownDot, 2),
          step >= 1 && !dep ? "var(--vec-svg-green)" : null,
        ],
        [step === 2 ? "‖e₁‖, ‖e₂‖" : "‖w₂‖", step === 2 ? (dep ? "1.00, 0" : "1.00, 1.00") : fmt(nw2, 2)],
      ]);
    }

    const stepChips = ctx.chipGroup(
      [
        ["0", "1. Raw"],
        ["1", "2. Subtract Proj"],
        ["2", "3. Normalize"],
      ],
      "1",
      (val) => {
        step = Number(val);
        if (step >= 1) ctx.sfx.chime();
        render();
      },
    );
    ctx.controls.append(stepChips);

    ctrlRow(ctx, [
      ctx.btn(
        "Nearly Parallel",
        () => {
          v1 = [2.6, 0.7];
          v2 = [2.2, 1.0];
          ctx.sfx.whoosh();
          render();
        },
        { className: "vec-btn-amber" },
      ),
      ctx.btn(
        "↺ Reset",
        () => {
          v1 = [2.6, 0.7];
          v2 = [1.6, 2.2];
          step = 1;
          stepChips.setValue("1");
          ctx.sfx.pop();
          render();
        },
        { className: "vec-btn-mint" },
      ),
    ]);

    render();
  }

  // 11. PhD: Barycentric Weights
  function mountBarycentricTriangle(ctx) {
    const svg = ctx.svg("Barycentric sub-triangle area weights for point P in triangle ABC", "0 0 640 400");
    ctx.stage.append(svg);

    let A = [160, 315];
    let B = [490, 315];
    let C = [325, 78];
    let P = [325, 235];

    const defs = ctx.shape(svg, "defs", {});
    const clip = ctx.shape(defs, "clipPath", { id: "vec-lcb-clip" });
    ctx.shape(clip, "rect", { x: 36, y: 16, width: 568, height: 368, rx: 14 });

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    function clampPt(px, py) {
      return [clamp(Math.round(px), 74, 566), clamp(Math.round(py), 52, 348)];
    }

    const hA = ctx.handle(handleLayer, A[0], A[1], {
      color: "var(--vec-svg-blue)",
      r: 12,
      hitR: 25,
      label: "A",
      attrs: { "aria-label": "Drag vertex A" },
      onDrag: { onMove: (px, py) => { A = clampPt(px, py); ctx.sfx.tone(240, 0.03); render(); } },
    });
    const hB = ctx.handle(handleLayer, B[0], B[1], {
      color: "var(--vec-svg-amber-stroke)",
      r: 12,
      hitR: 25,
      label: "B",
      attrs: { "aria-label": "Drag vertex B" },
      onDrag: { onMove: (px, py) => { B = clampPt(px, py); ctx.sfx.tone(270, 0.03); render(); } },
    });
    const hC = ctx.handle(handleLayer, C[0], C[1], {
      color: "var(--vec-svg-green)",
      r: 12,
      hitR: 25,
      label: "C",
      attrs: { "aria-label": "Drag vertex C" },
      onDrag: { onMove: (px, py) => { C = clampPt(px, py); ctx.sfx.tone(300, 0.03); render(); } },
    });
    const hP = ctx.handle(handleLayer, P[0], P[1], {
      color: "var(--vec-svg-violet)",
      r: 13,
      hitR: 26,
      label: "P",
      pulse: true,
      attrs: { "aria-label": "Drag point P inside or outside triangle" },
      onDrag: { onMove: (px, py) => { P = clampPt(px, py); ctx.sfx.tone(340, 0.03); render(); } },
    });

    const signed2Area = (p1, p2, p3) =>
      (p2[0] - p1[0]) * (p3[1] - p1[1]) - (p2[1] - p1[1]) * (p3[0] - p1[0]);

    function render() {
      drawLayer.replaceChildren();

      const total2 = signed2Area(A, B, C);
      const collinear = Math.abs(total2) < 400;

      if (collinear) {
        ctx.shape(drawLayer, "polygon", {
          points: [A, B, C].map((p) => p.join(",")).join(" "),
          fill: "var(--vec-svg-coral-fill)",
          stroke: "var(--vec-svg-coral)",
          "stroke-width": 3,
        });
        moveHandle(hA, A[0], A[1]);
        moveHandle(hB, B[0], B[1]);
        moveHandle(hC, C[0], C[1]);
        moveHandle(hP, P[0], P[1]);
        ctx.status("Collinear A, B, C — drag a corner to open area!", "warn");
        addReadout(ctx, [
          ["Weights", "Degenerate (Area ≈ 0)", "var(--vec-svg-coral)"],
          ["Sum", "N/A (collinear)"],
        ]);
        return;
      }

      const wA = signed2Area(P, B, C) / total2;
      const wB = signed2Area(A, P, C) / total2;
      const wC = signed2Area(A, B, P) / total2;
      const inside = wA >= -0.001 && wB >= -0.001 && wC >= -0.001;

      const subs = [
        { pts: [P, B, C], w: wA, fill: "var(--vec-svg-blue-fill)", stroke: "var(--vec-svg-blue)" },
        { pts: [A, P, C], w: wB, fill: "var(--vec-svg-amber-fill)", stroke: "var(--vec-svg-amber-stroke)" },
        { pts: [A, B, P], w: wC, fill: "var(--vec-svg-green-fill)", stroke: "var(--vec-svg-green)" },
      ];

      for (const s of subs) {
        const neg = s.w < -0.005;
        ctx.shape(drawLayer, "polygon", {
          points: s.pts.map((p) => p.join(",")).join(" "),
          fill: neg ? "var(--vec-svg-coral-fill)" : s.fill,
          "fill-opacity": neg ? 0.55 : 0.85,
          stroke: neg ? "var(--vec-svg-coral)" : s.stroke,
          "stroke-width": neg ? 2.2 : 1.5,
          "stroke-dasharray": neg ? "5 4" : "",
        });
      }

      // Main triangle border
      ctx.shape(drawLayer, "polygon", {
        points: [A, B, C].map((p) => p.join(",")).join(" "),
        fill: "none",
        stroke: "var(--vec-svg-ink)",
        "stroke-width": 2.5,
      });

      // Weight tags placed cleanly outside vertex handles (and nudged clear of P)
      const cx = (A[0] + B[0] + C[0]) / 3;
      const cy = (A[1] + B[1] + C[1]) / 3;
      for (const [pt, lbl, w, col] of [
        [A, "w_A", wA, "var(--vec-svg-blue)"],
        [B, "w_B", wB, "var(--vec-svg-amber)"],
        [C, "w_C", wC, "var(--vec-svg-green)"],
      ]) {
        const dx = pt[0] - cx;
        const dy = pt[1] - cy;
        const d = Math.max(1, Math.hypot(dx, dy));
        const anchor = dx < -22 ? "end" : dx > 22 ? "start" : "middle";
        let lx = pt[0] + (dx / d) * 32;
        let ly = pt[1] + (dy / d) * 30 + (dy > 0 ? 10 : -4);
        if (Math.hypot(lx - P[0], ly - P[1]) < 34) {
          ly += ly >= P[1] ? 24 : -24;
        }
        placeLabel(
          ctx,
          drawLayer,
          clamp(lx, anchor === "end" ? 90 : 48, anchor === "start" ? 550 : 592),
          clamp(ly, 22, 384),
          `${lbl}=${fmt(w, 2)}`,
          w < -0.005 ? "var(--vec-svg-coral)" : col,
          anchor,
          12,
        );
      }

      moveHandle(hA, A[0], A[1]);
      moveHandle(hB, B[0], B[1]);
      moveHandle(hC, C[0], C[1]);
      moveHandle(hP, P[0], P[1], inside ? "var(--vec-svg-violet)" : "var(--vec-svg-coral)");

      if (inside) {
        ctx.status(`Inside! w = (${fmt(wA, 2)}, ${fmt(wB, 2)}, ${fmt(wC, 2)})`, "good");
      } else {
        ctx.status(`Outside edge! Negative weight · sum = ${fmt(wA + wB + wC, 2)}`, "warn");
      }

      addReadout(ctx, [
        ["(w_A, w_B, w_C)", `(${fmt(wA, 2)}, ${fmt(wB, 2)}, ${fmt(wC, 2)})`, inside ? "var(--vec-svg-green)" : "var(--vec-svg-coral)"],
        ["Sum w_A+w_B+w_C", fmt(wA + wB + wC, 2)],
        ["Region", inside ? "Inside Convex Hull" : "Outside Triangle", inside ? "var(--vec-svg-green)" : "var(--vec-svg-coral)"],
      ]);
    }

    const presets = ctx.chipGroup(
      [
        ["centroid", "Centroid (⅓,⅓,⅓)"],
        ["edge", "Edge (½,½,0)"],
        ["outside", "Outside (−)"],
      ],
      "centroid",
      (val) => {
        if (val === "centroid") {
          P = [Math.round((A[0] + B[0] + C[0]) / 3), Math.round((A[1] + B[1] + C[1]) / 3)];
        } else if (val === "edge") {
          P = [Math.round((A[0] + B[0]) / 2), Math.round((A[1] + B[1]) / 2)];
        } else {
          P = [Math.round(C[0] + 125), Math.round(C[1] + 25)];
          P = clampPt(P[0], P[1]);
        }
        render();
      },
    );
    ctx.controls.append(presets);

    ctrlRow(ctx, [
      ctx.btn(
        "↺ Reset ABC",
        () => {
          A = [160, 315];
          B = [490, 315];
          C = [325, 78];
          P = [325, 236];
          presets.setValue("centroid");
          ctx.sfx.pop();
          render();
        },
        { className: "vec-btn-mint" },
      ),
    ]);

    render();
  }

  // 12. PhD: Dual Covector Stripes
  function mountCovectorLevelLines(ctx) {
    const svg = ctx.svg("Dual covector parallel level stripes pierced by vector v", "0 0 640 400");
    ctx.stage.append(svg);

    let alpha = [1.0, 0.5];
    let v = [2.5, 1.5];

    const ox = 320;
    const oy = 200;
    const sc = 42;
    const toPx = (x) => ox + x * sc;
    const toPy = (y) => oy - y * sc;

    // Clipped stage box for infinite stripes
    const defs = ctx.shape(svg, "defs", {});
    const clip = ctx.shape(defs, "clipPath", { id: "vec-cov-clip" });
    ctx.shape(clip, "rect", { x: 46, y: 20, width: 548, height: 360, rx: 14 });

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const stripeLayer = ctx.shape(drawLayer, "g", { "clip-path": "url(#vec-cov-clip)" });
    const fgLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const hAlpha = ctx.handle(handleLayer, toPx(alpha[0]), toPy(alpha[1]), {
      color: "var(--vec-svg-violet)",
      r: 12,
      hitR: 25,
      label: "α",
      attrs: { "aria-label": "Drag covector alpha to rotate and tighten stripes" },
      onDrag: {
        onMove: (px, py) => {
          const nx = clamp(Math.round(((px - ox) / sc) * 4) / 4, -2.5, 2.5);
          const ny = clamp(Math.round(((oy - py) / sc) * 4) / 4, -2.5, 2.5);
          if (Math.hypot(nx, ny) < 0.35) return;
          alpha = [nx, ny];
          ctx.sfx.tone(220 + Math.hypot(nx, ny) * 60, 0.04);
          render();
        },
      },
    });

    const hv = ctx.handle(handleLayer, toPx(v[0]), toPy(v[1]), {
      color: "var(--vec-svg-amber-stroke)",
      r: 13,
      hitR: 26,
      label: "v",
      pulse: true,
      attrs: { "aria-label": "Drag vector v across covector stripes" },
      onDrag: {
        onMove: (px, py) => {
          const nx = clamp(Math.round(((px - ox) / sc) * 10) / 10, -5.5, 5.5);
          const ny = clamp(Math.round(((oy - py) / sc) * 10) / 10, -3.8, 3.8);
          v = [nx, ny];
          ctx.sfx.tone(280 + Math.abs(alpha[0] * v[0] + alpha[1] * v[1]) * 25, 0.04);
          render();
        },
      },
    });

    function render() {
      stripeLayer.replaceChildren();
      fgLayer.replaceChildren();

      // Subtle background frame inside clip
      ctx.shape(stripeLayer, "rect", {
        x: 46,
        y: 20,
        width: 548,
        height: 360,
        rx: 14,
        fill: "var(--vec-svg-panel)",
        "fill-opacity": 0.45,
      });

      const norm2 = Math.max(0.12, alpha[0] * alpha[0] + alpha[1] * alpha[1]);
      const norm = Math.sqrt(norm2);
      const tx = -alpha[1] / norm;
      const ty = alpha[0] / norm;
      const maxK = Math.min(18, Math.ceil(norm * 6.5));

      // Draw parallel level lines alpha(x, y) = k
      for (let k = -maxK; k <= maxK; k++) {
        // Point on line k: p0 = (k / norm2) * alpha
        const px0 = (k / norm2) * alpha[0];
        const py0 = (k / norm2) * alpha[1];
        const L = 12;
        const x1 = toPx(px0 - tx * L);
        const y1 = toPy(py0 - ty * L);
        const x2 = toPx(px0 + tx * L);
        const y2 = toPy(py0 + ty * L);
        const isZero = k === 0;
        const col = isZero
          ? "var(--vec-svg-ink)"
          : k > 0
            ? "var(--vec-svg-blue)"
            : "var(--vec-svg-coral)";
        ctx.shape(stripeLayer, "line", {
          x1,
          y1,
          x2,
          y2,
          stroke: col,
          "stroke-width": isZero ? 2.6 : 1.5,
          "stroke-dasharray": isZero ? "6 4" : "",
          opacity: isZero ? 0.85 : 0.48,
        });
      }

      // Origin crosshair
      ctx.shape(fgLayer, "rect", {
        x: 46,
        y: 20,
        width: 548,
        height: 360,
        rx: 14,
        fill: "none",
        stroke: "var(--vec-svg-panel-stroke)",
        "stroke-width": 1.6,
      });
      ctx.shape(fgLayer, "circle", { cx: ox, cy: oy, r: 4.5, fill: "var(--vec-svg-ink)" });

      // Vector v and covector normal arrow alpha
      drawArrow(ctx, fgLayer, ox, oy, toPx(alpha[0]), toPy(alpha[1]), "var(--vec-svg-violet)", {
        width: 3.8,
        dash: "4 3",
      });
      drawArrow(ctx, fgLayer, ox, oy, toPx(v[0]), toPy(v[1]), "var(--vec-svg-amber-stroke)", { width: 5.5 });

      const pairing = alpha[0] * v[0] + alpha[1] * v[1];
      const spacing = 1 / norm;
      const toneColor =
        Math.abs(pairing) < 0.08
          ? "var(--vec-svg-ink)"
          : pairing > 0
            ? "var(--vec-svg-blue)"
            : "var(--vec-svg-coral)";

      moveHandle(hAlpha, toPx(alpha[0]), toPy(alpha[1]));
      moveHandle(hv, toPx(v[0]), toPy(v[1]));

      if (Math.abs(pairing) < 0.08) {
        ctx.status("α(v) ≈ 0 — vector v slides right along the 0-stripe!", "warn");
      } else {
        ctx.status(`α(v) = ${fmt(pairing, 2)} stripes crossed!`, pairing > 0 ? "good" : "danger");
      }

      addReadout(ctx, [
        ["Covector α", `[${fmt(alpha[0], 2)}, ${fmt(alpha[1], 2)}]`, "var(--vec-svg-violet)"],
        ["Vector v", `(${fmt(v[0], 1)}, ${fmt(v[1], 1)})`, "var(--vec-svg-amber)"],
        ["α(v) Crossed", fmt(pairing, 2), toneColor],
        ["Stripe Gap 1/‖α‖", fmt(spacing, 2)],
      ]);
    }

    const presets = ctx.chipGroup(
      [
        ["base", "α = [1, 0.5]"],
        ["double", "2× Dense"],
        ["diag", "α = [1, 1]"],
        ["perp", "Kernel α(v)=0"],
      ],
      "base",
      (val) => {
        if (val === "base") alpha = [1.0, 0.5];
        else if (val === "double") alpha = [alpha[0] * 2 <= 2.5 ? alpha[0] * 2 : 2, alpha[1] * 2 <= 2.5 ? alpha[1] * 2 : 1];
        else if (val === "diag") alpha = [1.0, 1.0];
        else {
          const s = Math.min(
            2,
            5 / Math.max(0.01, Math.abs(alpha[1])),
            3.5 / Math.max(0.01, Math.abs(alpha[0])),
          );
          v = [-alpha[1] * s, alpha[0] * s];
        }
        render();
      },
    );
    ctx.controls.append(presets);

    ctrlRow(ctx, [
      ctx.btn(
        "🔄 Flip −α",
        () => {
          alpha = [-alpha[0], -alpha[1]];
          ctx.sfx.whoosh();
          render();
        },
        { className: "vec-btn-violet" },
      ),
      ctx.btn(
        "↺ Reset",
        () => {
          alpha = [1.0, 0.5];
          v = [2.5, 1.5];
          presets.setValue("base");
          ctx.sfx.pop();
          render();
        },
        { className: "vec-btn-mint" },
      ),
    ]);

    render();
  }

  S.create({
    id: "vectors",
    title: "Vectors · Arrow Adventure",
    icon: "🏹",
    subtitle: "From treasure-map footsteps to dual covector stripes",
    help: "Drag any glowing handle on the arrow map, tap mode chips to test new ideas, or open the bigger idea whenever you feel curious.",
    chapters: [
      {
        id: "tip-to-tail-treasure",
        tier: "3-6",
        icon: "🏹",
        title: "Tip-to-Tail Treasure",
        prompt: "Walk the blue arrow, then the gold arrow, straight to the treasure!",
        speech: {
          en: "Walk the blue arrow, then the gold arrow, straight to the treasure!",
          fr: "Suis la flèche bleue, puis la flèche dorée, jusqu'au trésor !",
          zh: "先走蓝色箭头，再走金色箭头，一直走到宝藏那里！",
          yue: "先跟住藍色箭嘴行，再跟住金色箭嘴行，一直行到去寶藏嗰度！",
        },
        biggerIdea: {
          summary:
            "Every arrow is a tiny trip: so many steps across and so many steps up. Put the gold arrow's tail right on the blue arrow's nose, and together they make one giant shortcut!",
          formula: "v₁ + v₂ = (x₁ + x₂, y₁ + y₂)",
          note: "Vector addition works component-by-component, independent of path order: v₁ + v₂ = v₂ + v₁.",
        },
        mount: (ctx) => mountTipToTailTreasure(wrapCtx(ctx)),
      },
      {
        id: "opposite-home-arrows",
        tier: "3-6",
        icon: "🏠",
        title: "Opposite Home Arrows",
        prompt: "Pull the gold arrow so it carries you all the way back home!",
        speech: {
          en: "Pull the gold arrow so it carries you all the way back home!",
          fr: "Tire la flèche dorée pour qu'elle te ramène tout droit à la maison !",
          zh: "拉动金色箭头，让它带你一路回到温暖的家！",
          yue: "拉郁金色箭嘴，等佢帶你返到去溫暖嘅屋企！",
        },
        biggerIdea: {
          summary:
            "If you walk three steps east and two steps north, how do you get right back to your front door? Walk the exact opposite trip: three west and two south!",
          formula: "v + (−v) = (0, 0)",
          note: "Every vector v has a unique additive inverse −v of equal length pointing in the opposite direction.",
        },
        mount: (ctx) => mountOppositeHomeArrows(wrapCtx(ctx)),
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
          summary:
            "Multiplying an arrow by a number k is like zooming a rubber band. Bigger than 1 stretches it out, zero squashes it to a dot, and negative k turns it completely around!",
          formula: "k · (x, y) = (kx, ky),   ‖k·v‖ = |k| ‖v‖",
          note: "Scalar multiplication scales magnitude by |k| and reverses orientation whenever k < 0.",
        },
        mount: (ctx) => mountScaleAndStretch(wrapCtx(ctx)),
      },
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
          summary:
            "Want to jump from the tip of arrow a to the tip of arrow b? That green bridge arrow is b − a, because starting at a and crossing b − a lands you right at b!",
          formula: "a + (b − a) = b   ⇔   b − a = b + (−a)",
          note: "Vector subtraction measures displacement from a's tip to b's tip, equal to adding the opposite vector −a.",
        },
        mount: (ctx) => mountVectorSubtractionGap(wrapCtx(ctx)),
      },
      {
        id: "components-compass",
        tier: "hs",
        icon: "🧭",
        title: "Polar Compass & Components",
        prompt: "Sail the boat on the compass rings to split speed into East and North legs!",
        speech: {
          en: "Sail the boat on the compass rings to split speed into East and North legs!",
          fr: "Navigue sur les cercles de la boussole pour décomposer le vecteur en Est et Nord !",
          zh: "在罗盘圆环上移动小船，把速度分解成向东和向北两条直角边！",
          yue: "喺指南針圓環上面移動隻船仔，將速度拆開做向東同向北兩條邊！",
        },
        biggerIdea: {
          summary:
            "A sailboat cuts diagonally across the water at distance r and compass angle θ. Drop a shadow straight down and sideways to see its East and North pieces!",
          formula: "v = (r cos θ, r sin θ),   r = √(v_x² + v_y²)",
          note: "Polar coordinates (r, θ) and Cartesian components (v_x, v_y) describe the exact same vector via right-triangle trigonometry.",
        },
        mount: (ctx) => mountComponentsCompass(wrapCtx(ctx)),
      },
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
          summary:
            "Imagine shining a flashlight straight down onto arrow b. The dot product checks how much the two arrows pull together—same way is positive, ninety degrees is zero, backward is negative!",
          formula: "a · b = a_x b_x + a_y b_y = ‖a‖‖b‖ cos θ",
          note: "Orthogonal vectors satisfy a · b = 0. Dividing a · b by ‖b‖ gives the signed scalar projection of a onto b.",
        },
        mount: (ctx) => mountDotProductFlashlight(wrapCtx(ctx)),
      },
      {
        id: "linear-combo-basis",
        tier: "ug",
        icon: "🎯",
        title: "Reach the Flag: c₁u + c₂v",
        prompt: "Walk along tilted basis steps u and v to plant your path right on the flag!",
        speech: {
          en: "Walk along tilted basis steps u and v to plant your path right on the flag!",
          fr: "Marche selon les pas inclinés u et v pour atteindre exactement le drapeau !",
          zh: "沿着倾斜的基向量 u 和 v 迈步，正好走到目标小红旗！",
          yue: "跟住斜斜哋嘅基向量 u 同 v 行，啱啱好行到去目標旗仔嗰度！",
        },
        biggerIdea: {
          summary:
            "Who says grid streets have to meet at square corners? Any two non-parallel arrows u and v weave a tilted checkerboard that can still reach every point on the map!",
          formula: "P = c₁ u + c₂ v,   [c₁, c₂]ᵀ = [u  v]⁻¹ P",
          note: "Two linearly independent vectors in ℝ² form a basis, guaranteeing unique coordinates (c₁, c₂) for every target.",
        },
        mount: (ctx) => mountLinearComboBasis(wrapCtx(ctx)),
      },
      {
        id: "cross-product-torque",
        tier: "ug",
        icon: "⚙️",
        title: "Cross Product Area & Torque",
        prompt: "Pull wrench a and push b to spin the out-of-plane torque arrow up or down!",
        speech: {
          en: "Pull wrench a and push b to spin the out-of-plane torque arrow up or down!",
          fr: "Tire la clé a et pousse b pour faire tourner la flèche de couple vers le haut ou le bas !",
          zh: "拉动扳手向量 a 和推力 b，看看垂直于平面的扭矩箭头指向上方还是下方！",
          yue: "拉動扳手向量 a 同推力 b，睇下垂直平面嘅力矩箭嘴指向上定向下！",
        },
        biggerIdea: {
          summary:
            "Twist a wrench with two arrows on a table: the area of the diamond between them measures how hard the bolt turns, and your right-hand thumb points up or down!",
          formula: "a × b = (0, 0, a_x b_y − a_y b_x),   ‖a × b‖ = ‖a‖‖b‖ |sin θ|",
          note: "The 2D determinant a_x b_y − a_y b_x equals the signed parallelogram area and the z-component of the 3D cross product.",
        },
        mount: (ctx) => mountCrossProductTorque(wrapCtx(ctx)),
      },
      {
        id: "cauchy-schwarz-triangle",
        tier: "ms",
        icon: "📐",
        title: "Cauchy-Schwarz & Triangle Bound",
        prompt: "Drag u and v freely and try to make either live inequality gauge break!",
        speech: {
          en: "Drag u and v freely and try to make either live inequality gauge break!",
          fr: "Déplace u et v librement et essaie de dépasser l'une des deux bornes en direct !",
          zh: "自由拖动 u 和 v，试着看看能不能打破右边两条实时不等式！",
          yue: "隨意拉動 u 同 v，試下睇下能唔能夠打破右邊兩條實時不等式！",
        },
        biggerIdea: {
          summary:
            "Two famous speed limits rule all arrow worlds: shadows can never outgrow the arrows' lengths, and the shortcut across a triangle can never beat walking both sides!",
          formula: "|u · v| ≤ ‖u‖‖v‖   and   ‖u + v‖ ≤ ‖u‖ + ‖v‖",
          note: "Equality holds in Cauchy-Schwarz iff u and v are linearly dependent; the triangle inequality hits equality iff one is a nonnegative multiple of the other.",
        },
        mount: (ctx) => mountCauchySchwarzTriangle(wrapCtx(ctx)),
      },
      {
        id: "gram-schmidt-perp",
        tier: "ms",
        icon: "✨",
        title: "Gram-Schmidt Perpendicularizer",
        prompt: "Shave off the sideways shadow along v₁ until the leftover arrow stands square!",
        speech: {
          en: "Shave off the sideways shadow along v1 until the leftover arrow stands square!",
          fr: "Retire la projection le long de v1 jusqu'à ce que la flèche restante soit perpendiculaire !",
          zh: "把沿着 v1 的投影部分减去，让剩下的箭头正好与 v1 垂直！",
          yue: "將沿住 v1 嘅投影部分減走，等淨低嘅箭嘴啱啱好同 v1 垂直！",
        },
        biggerIdea: {
          summary:
            "Got two crooked arrows? Subtract the part of the second arrow that leans along the first—what remains stands at an exact ninety-degree corner, ready to shrink to length one!",
          formula: "w₂ = v₂ − (v₂ · e₁) e₁,   eᵢ = wᵢ / ‖wᵢ‖",
          note: "Gram-Schmidt iteratively subtracts orthogonal projections onto previously constructed unit vectors to build an orthonormal basis.",
        },
        mount: (ctx) => mountGramSchmidtPerp(wrapCtx(ctx)),
      },
      {
        id: "barycentric-triangle",
        tier: "phd",
        icon: "🔺",
        title: "Barycentric Weights",
        prompt: "Carry point P inside and outside triangle ABC to balance the three corner weights!",
        speech: {
          en: "Carry point P inside and outside triangle ABC to balance the three corner weights!",
          fr: "Déplace le point P dedans et dehors du triangle ABC pour équilibrer les trois poids !",
          zh: "在三角形 ABC 内外移动点 P，观察三个顶点对应的面积权重怎样平衡！",
          yue: "喺三角形 ABC 入面同出面移動點 P，觀察三個頂點對應嘅面積權重點樣平衡！",
        },
        biggerIdea: {
          summary:
            "Each corner pulls on point P like three friends holding a blanket. Inside the triangle every pull is positive and sums to 1; cross an edge and the opposite corner turns negative!",
          formula: "P = w_A A + w_B B + w_C C,   w_A + w_B + w_C = 1",
          note: "Barycentric coordinates equal signed sub-triangle area ratios Area(PBC)/Area(ABC); non-negativity characterizes the convex hull.",
        },
        mount: (ctx) => mountBarycentricTriangle(wrapCtx(ctx)),
      },
      {
        id: "covector-level-lines",
        tier: "phd",
        icon: "🦓",
        title: "Dual Covector Stripes",
        prompt: "Sweep vector v across the zebra stripes and count how many levels α(v) pierces!",
        speech: {
          en: "Sweep vector v across the zebra stripes and count how many levels alpha of v pierces!",
          fr: "Balaie les rayures avec le vecteur v et compte combien de niveaux alpha de v traverse !",
          zh: "拖动向量 v 穿过平行条纹，数一数余向量 α 对 v 的配对值穿过了几道线！",
          yue: "拉動向量 v 穿過平行條紋，數下餘向量 α 對 v 嘅配對值穿過咗幾多條線！",
        },
        biggerIdea: {
          summary:
            "A covector isn't an arrow—it's a stack of evenly spaced contour stripes! Point an arrow v through the stack and α(v) simply counts how many stripes the arrow crosses.",
          formula: "α(v) = α₁ v₁ + α₂ v₂ ∈ ℝ,   stripe spacing = 1 / ‖α‖",
          note: "Linear functionals α ∈ (ℝ²)∗ represent families of parallel hyperplanes; doubling α halves stripe spacing and doubles every pairing α(v).",
        },
        mount: (ctx) => mountCovectorLevelLines(wrapCtx(ctx)),
      },
    ],
  });
})();
