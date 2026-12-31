/* Vectors · Arrow Adventure — 66 interactive chapters across 8 units from Ages 3–6 to PhD + Extra Material. */
(() => {
  const S = window.StemStudio;
  const EC = window.StemEngines?.common;
  const clamp = (v, lo, hi) => (EC ? EC.clamp(v, lo, hi) : Math.max(lo, Math.min(hi, v)));
  const lerp = (a, b, t) => (EC ? EC.lerp(a, b, t) : a + (b - a) * t);
  const safeDiv = (n, d, fb = 0) => (EC ? EC.safeDiv(n, d, fb) : !Number.isFinite(n) || !Number.isFinite(d) || d === 0 ? fb : n / d);
  const fmt = (v, d = 2, fb = "0") => (EC ? EC.fmt(v, d, fb) : Number.isFinite(v) ? (Math.abs(v) < 1e-9 ? 0 : v).toFixed(d) : fb);
  const fmtInt = (v) => {
    if (!Number.isFinite(v)) return "0";
    const r = Math.round(v * 10) / 10;
    return Math.abs(r - Math.round(r)) < 1e-6 ? String(Math.round(r)) : r.toFixed(1);
  };

  function wrapCtx(ctx) {
    if (ctx._vecWrapped) return ctx;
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
      origStatus(s.length > 68 ? s.slice(0, 67) + "…" : s, tone);
    };
    ctx._vecWrapped = true;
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
    if (EC?.readout) {
      EC.readout(ctx, rows);
      return;
    }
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

  function makeClip(ctx, svg, id, x = 36, y = 16, width = 568, height = 368, rx = 14) {
    const defs = ctx.shape(svg, "defs", {});
    const clip = ctx.shape(defs, "clipPath", { id });
    ctx.shape(clip, "rect", { x, y, width, height, rx });
    return `url(#${id})`;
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
            y: oy + 20,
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
    if (!Number.isFinite(x1) || !Number.isFinite(y1) || !Number.isFinite(x2) || !Number.isFinite(y2)) return;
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
      x1: fmt(x1, 1),
      y1: fmt(y1, 1),
      x2: fmt(sx, 1),
      y2: fmt(sy, 1),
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

  function callout(ctx, parent, x, y, text, opts = {}) {
    if (EC?.callout) {
      return EC.callout(ctx, parent, x, y, text, {
        bg: "var(--vec-svg-panel)",
        stroke: "var(--vec-svg-panel-stroke)",
        color: "var(--vec-svg-ink)",
        ...opts,
      });
    }
    placeLabel(ctx, parent, x, y, text, opts.color || "var(--vec-svg-ink)");
    return null;
  }

  window.BabyVecKit = {
    clamp,
    lerp,
    safeDiv,
    fmt,
    fmtInt,
    wrapCtx,
    moveHandle,
    addReadout,
    ctrlRow,
    makeClip,
    drawGrid,
    drawArrow,
    placeLabel,
    callout,
  };

  // =========================================================================
  // UNIT 1 (3–6 · Ages 3–6): Treasure Arrows & First Pushes (Synchronous)
  // =========================================================================

  // 1.1 (Preserved Ch. 0): Tip-to-Tail Treasure
  function mountTipToTailTreasure(ctx) {
    const svg = ctx.svg("Tip-to-tail blue and gold arrows on treasure grid", "0 0 640 400");
    ctx.stage.append(svg);

    let v1 = [2, 1];
    let v2 = [-1, 2];
    let goal = [2, 3];
    let lastWin = false;

    const ox = 320;
    const oy = 200;
    const sc = 38;
    const toPx = (x) => ox + x * sc;
    const toPy = (y) => oy - y * sc;

    makeClip(ctx, svg, "vec-u1-clip");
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

      ctx.shape(drawLayer, "circle", {
        cx: toPx(goal[0]),
        cy: toPy(goal[1]),
        r: hitGoal ? 26 : 21,
        fill: hitGoal ? "var(--vec-svg-green-fill)" : "var(--vec-svg-amber-fill)",
        stroke: hitGoal ? "var(--vec-svg-green)" : "var(--vec-svg-amber-stroke)",
        "stroke-width": hitGoal ? 3 : 2,
        "stroke-dasharray": hitGoal ? "" : "5 4",
      });

      if (!isHomeGoal) {
        ctx.shape(drawLayer, "text", { x: ox - 16, y: oy + 24, "text-anchor": "middle", "font-size": 22 }, "🏠");
      }

      ctx.shape(
        drawLayer,
        "text",
        { x: toPx(goal[0]), y: toPy(goal[1]) + 8, "text-anchor": "middle", "font-size": 24 },
        isHomeGoal ? "🏠" : "💎",
      );

      drawArrow(ctx, drawLayer, ox, oy, toPx(sumX), toPy(sumY), "var(--vec-svg-green)", {
        width: 5,
        dash: "7 5",
        opacity: 0.78,
      });

      drawArrow(ctx, drawLayer, ox, oy, toPx(v1[0]), toPy(v1[1]), "var(--vec-svg-blue)", { width: 5.5 });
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

      placeLabel(ctx, drawLayer, toPx(v1[0] * 0.5) - 14, toPy(v1[1] * 0.5) - 10, "v₁", "var(--vec-svg-blue)");
      placeLabel(ctx, drawLayer, toPx(v1[0] + v2[0] * 0.5) + 16, toPy(v1[1] + v2[1] * 0.5) - 10, "v₂", "var(--vec-svg-amber)");

      moveHandle(h1, toPx(v1[0]), toPy(v1[1]));
      moveHandle(h2, toPx(sumX), toPy(sumY));

      if (hitGoal && !lastWin) ctx.sfx.win();
      lastWin = hitGoal;

      if (hitGoal) {
        ctx.status(isHomeGoal ? "Welcome home! v₁ + v₂ = (0, 0)!" : `Treasure found at (${sumX}, ${sumY})!`, "good");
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

  // 1.2: Toy Boat Wind + River Pushes
  function mountToyBoatWindRiver(ctx) {
    const svg = ctx.svg("Toy boat steered by wind arrow and river current arrow to dock", "0 0 640 400");
    ctx.stage.append(svg);

    let wind = [1.5, 2.0];
    let river = [2.0, -0.5];
    let dock = [4.0, 2.0];
    let won = false;

    const ox = 160;
    const oy = 220;
    const sc = 44;
    const toPx = (x) => ox + x * sc;
    const toPy = (y) => oy - y * sc;

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const hWind = ctx.handle(handleLayer, toPx(wind[0]), toPy(wind[1]), {
      color: "var(--vec-svg-blue)",
      r: 13,
      hitR: 26,
      label: "💨",
      pulse: true,
      attrs: { "aria-label": "Drag wind push arrow" },
      onDrag: {
        onMove: (px, py) => {
          wind = [
            clamp(Math.round(((px - ox) / sc) * 2) / 2, -2.5, 5.5),
            clamp(Math.round(((oy - py) / sc) * 2) / 2, -3.0, 3.5),
          ];
          ctx.sfx.pop();
          render();
        },
      },
    });

    const hRiver = ctx.handle(handleLayer, toPx(river[0]), toPy(river[1]), {
      color: "var(--vec-svg-amber-stroke)",
      r: 13,
      hitR: 26,
      label: "🌊",
      attrs: { "aria-label": "Drag river current arrow" },
      onDrag: {
        onMove: (px, py) => {
          river = [
            clamp(Math.round(((px - ox) / sc) * 2) / 2, -2.5, 5.5),
            clamp(Math.round(((oy - py) / sc) * 2) / 2, -3.0, 3.5),
          ];
          ctx.sfx.pop();
          render();
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();

      // River water band
      ctx.shape(drawLayer, "rect", {
        x: 24,
        y: 26,
        width: 592,
        height: 348,
        rx: 18,
        fill: "var(--vec-svg-blue-fill)",
        opacity: 0.45,
      });
      for (let row = 0; row < 5; row++) {
        const wy = 70 + row * 68;
        ctx.shape(drawLayer, "path", {
          d: `M 44 ${wy} Q 140 ${wy - 12} 240 ${wy} T 440 ${wy} T 596 ${wy}`,
          fill: "none",
          stroke: "var(--vec-svg-blue)",
          "stroke-width": 1.6,
          "stroke-dasharray": "10 8",
          opacity: 0.3,
        });
      }

      const net = [wind[0] + river[0], wind[1] + river[1]];
      const dist = Math.hypot(net[0] - dock[0], net[1] - dock[1]);
      const docked = dist < 0.35;

      // Dock ring
      ctx.shape(drawLayer, "circle", {
        cx: toPx(dock[0]),
        cy: toPy(dock[1]),
        r: docked ? 28 : 23,
        fill: docked ? "var(--vec-svg-green-fill)" : "var(--vec-svg-panel)",
        stroke: docked ? "var(--vec-svg-green)" : "var(--vec-svg-amber-stroke)",
        "stroke-width": 3,
      });
      ctx.shape(drawLayer, "text", { x: toPx(dock[0]), y: toPy(dock[1]) + 8, "text-anchor": "middle", "font-size": 22 }, "⚓");

      // Parallelogram dashed ghost
      ctx.shape(drawLayer, "line", {
        x1: toPx(wind[0]),
        y1: toPy(wind[1]),
        x2: toPx(net[0]),
        y2: toPy(net[1]),
        stroke: "var(--vec-svg-amber-stroke)",
        "stroke-width": 2.5,
        "stroke-dasharray": "5 4",
        opacity: 0.65,
      });
      ctx.shape(drawLayer, "line", {
        x1: toPx(river[0]),
        y1: toPy(river[1]),
        x2: toPx(net[0]),
        y2: toPy(net[1]),
        stroke: "var(--vec-svg-blue)",
        "stroke-width": 2.5,
        "stroke-dasharray": "5 4",
        opacity: 0.65,
      });

      drawArrow(ctx, drawLayer, ox, oy, toPx(wind[0]), toPy(wind[1]), "var(--vec-svg-blue)", { width: 5 });
      drawArrow(ctx, drawLayer, ox, oy, toPx(river[0]), toPy(river[1]), "var(--vec-svg-amber-stroke)", { width: 5 });
      drawArrow(ctx, drawLayer, ox, oy, toPx(net[0]), toPy(net[1]), "var(--vec-svg-green)", { width: 6 });

      // Little toy boat at origin & landing spot
      ctx.shape(drawLayer, "text", { x: ox, y: oy + 8, "text-anchor": "middle", "font-size": 24 }, "⛵");
      ctx.shape(drawLayer, "circle", { cx: toPx(net[0]), cy: toPy(net[1]), r: 7, fill: "var(--vec-svg-green)" });

      moveHandle(hWind, toPx(wind[0]), toPy(wind[1]));
      moveHandle(hRiver, toPx(river[0]), toPy(river[1]));

      if (docked && !won) ctx.sfx.win();
      won = docked;

      ctx.status(docked ? "Ahoy! Wind + river pushed the boat right to the dock!" : `Boat lands at (${fmt(net[0], 1)}, ${fmt(net[1], 1)}) · Aim for ⚓`, docked ? "good" : "");
      addReadout(ctx, [
        ["Wind 💨", `(${fmt(wind[0], 1)}, ${fmt(wind[1], 1)})`, "var(--vec-svg-blue)"],
        ["River 🌊", `(${fmt(river[0], 1)}, ${fmt(river[1], 1)})`, "var(--vec-svg-amber)"],
        ["Boat Path", `(${fmt(net[0], 1)}, ${fmt(net[1], 1)})`, docked ? "var(--vec-svg-green)" : null],
      ]);
    }

    const dockChips = ctx.chipGroup(
      [
        ["north", "⚓ North Dock"],
        ["east", "⚓ Far Pier"],
        ["south", "⚓ Cove Pier"],
      ],
      "north",
      (v) => {
        if (v === "north") dock = [4.0, 2.0];
        else if (v === "east") dock = [5.5, 0.0];
        else dock = [3.5, -2.0];
        won = false;
        render();
      },
    );
    ctx.controls.append(dockChips);

    ctrlRow(ctx, [
      ctx.btn("💨 Calm River", () => { river = [0, 0]; ctx.sfx.whoosh(); render(); }, { className: "vec-btn-sky" }),
      ctx.btn("↺ Reset", () => { wind = [1.5, 2.0]; river = [2.0, -0.5]; dock = [4.0, 2.0]; dockChips.setValue("north"); won = false; ctx.sfx.pop(); render(); }, { className: "vec-btn-mint" }),
    ]);

    render();
  }

  // 1.3: Stretch & Shrink Arrows
  function mountStretchShrinkArrows(ctx) {
    const svg = ctx.svg("Stretch and shrink bunny jump arrows across stepping stones", "0 0 640 400");
    ctx.stage.append(svg);

    let base = [2, 1];
    let mult = 2;
    let targetMult = 3;

    const ox = 110;
    const oy = 305;
    const sc = 48;
    const toPx = (x) => ox + x * sc;
    const toPy = (y) => oy - y * sc;

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const hBase = ctx.handle(handleLayer, toPx(base[0]), toPy(base[1]), {
      color: "var(--vec-svg-blue)",
      r: 12,
      hitR: 25,
      label: "1×",
      attrs: { "aria-label": "Drag base hop arrow" },
      onDrag: {
        onMove: (px, py) => {
          const nx = clamp(Math.round(((px - ox) / sc) * 2) / 2, 1, 2.5);
          const ny = clamp(Math.round(((oy - py) / sc) * 2) / 2, 0.5, 1.5);
          base = [nx, ny];
          ctx.sfx.pop();
          render();
        },
      },
    });

    const hTip = ctx.handle(handleLayer, toPx(base[0] * mult), toPy(base[1] * mult), {
      color: "var(--vec-svg-green)",
      r: 14,
      hitR: 26,
      label: "🐰",
      pulse: true,
      attrs: { "aria-label": "Drag stretched bunny arrow" },
      onDrag: {
        onMove: (px, py) => {
          const dx = (px - ox) / sc;
          const dy = (oy - py) / sc;
          const len2 = Math.max(0.2, base[0] * base[0] + base[1] * base[1]);
          const proj = (dx * base[0] + dy * base[1]) / len2;
          const next = clamp(Math.round(proj * 2) / 2, 0.5, 4);
          if (next !== mult) {
            mult = next;
            ctx.sfx.tone(240 + mult * 70, 0.05);
            render();
          }
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      drawGrid(ctx, drawLayer, { ox, oy, sx: sc, sy: sc, xMin: 0, xMax: 10, yMin: 0, yMax: 6 });

      // Stepping stones at 1x, 2x, 3x, 4x
      for (let m = 1; m <= 4; m++) {
        const sx = toPx(base[0] * m);
        const sy = toPy(base[1] * m);
        const isGoal = m === targetMult;
        ctx.shape(drawLayer, "circle", {
          cx: sx,
          cy: sy,
          r: isGoal ? 22 : 14,
          fill: isGoal ? "var(--vec-svg-amber-fill)" : "var(--vec-svg-panel)",
          stroke: isGoal ? "var(--vec-svg-amber-stroke)" : "var(--vec-svg-grid)",
          "stroke-width": isGoal ? 3 : 2,
        });
        if (isGoal) {
          ctx.shape(drawLayer, "text", { x: sx, y: sy + 7, "text-anchor": "middle", "font-size": 19 }, "🥕");
        } else {
          placeLabel(ctx, drawLayer, sx, sy + 28, `${m}×`, "var(--vec-svg-muted)", "middle", 11);
        }
      }

      const sx = base[0] * mult;
      const sy = base[1] * mult;
      const hit = Math.abs(mult - targetMult) < 0.05;

      drawArrow(ctx, drawLayer, ox, oy, toPx(sx), toPy(sy), hit ? "var(--vec-svg-green)" : "var(--vec-svg-amber-stroke)", { width: 7, opacity: 0.78 });
      drawArrow(ctx, drawLayer, ox, oy, toPx(base[0]), toPy(base[1]), "var(--vec-svg-blue)", { width: 4.5 });

      moveHandle(hBase, toPx(base[0]), toPy(base[1]));
      moveHandle(hTip, toPx(sx), toPy(sy), hit ? "var(--vec-svg-green)" : "var(--vec-svg-amber-stroke)");

      ctx.status(hit ? `Hop! ${fmtInt(mult)}× base arrow lands right on the carrot!` : `Stretch ${fmtInt(mult)}× · Carrot is at ${targetMult}×`, hit ? "good" : "");
      addReadout(ctx, [
        ["Base Hop", `(${fmtInt(base[0])}, ${fmtInt(base[1])})`, "var(--vec-svg-blue)"],
        ["Stretch", `${fmtInt(mult)}×`, "var(--vec-svg-green)"],
        ["Stretched", `(${fmt(sx, 1)}, ${fmt(sy, 1)})`],
      ]);
    }

    const multChips = ctx.chipGroup(
      [
        ["0.5", "½× Shrink"],
        ["1", "1× Same"],
        ["2", "2× Double"],
        ["3", "3× Triple"],
      ],
      "2",
      (v) => {
        mult = Number(v);
        if (Math.abs(mult - targetMult) < 0.05) ctx.sfx.win();
        render();
      },
    );
    ctx.controls.append(multChips);

    ctrlRow(ctx, [
      ctx.btn("🥕 Move Carrot", () => { targetMult = targetMult === 3 ? 2 : targetMult === 2 ? 4 : 3; ctx.sfx.whoosh(); render(); }, { className: "vec-btn-amber" }),
      ctx.btn("↺ Reset", () => { base = [2, 1]; mult = 2; targetMult = 3; multChips.setValue("2"); ctx.sfx.pop(); render(); }, { className: "vec-btn-mint" }),
    ]);

    render();
  }

  // 1.4 (Preserved Ch. 1): Opposite Home Arrows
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

    makeClip(ctx, svg, "vec-u1-opp-clip");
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

      placeLabel(ctx, drawLayer, toPx(v[0] * 0.5) - 14, toPy(v[1] * 0.5) - 12, "v", "var(--vec-svg-blue)");
      placeLabel(
        ctx,
        drawLayer,
        toPx(v[0] + w[0] * 0.5) + 14,
        toPy(v[1] + w[1] * 0.5) + 18,
        balanced ? "−v" : "w",
        balanced ? "var(--vec-svg-green)" : "var(--vec-svg-amber)",
      );

      moveHandle(hv, toPx(v[0]), toPy(v[1]));
      moveHandle(hw, toPx(sx), toPy(sy), balanced ? "var(--vec-svg-green)" : "var(--vec-svg-amber-stroke)");
      const hwTxt = hw.querySelector("text");
      if (hwTxt) hwTxt.textContent = balanced ? "🏠" : "w";

      if (balanced && !wasBalanced) ctx.sfx.win();
      wasBalanced = balanced;

      if (balanced) ctx.status(`Balanced! (${v[0]}, ${v[1]}) + (${w[0]}, ${w[1]}) = (0, 0)`, "good");
      else ctx.status(`Landed at (${sx}, ${sy}) — pull w back to (0, 0)!`);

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

  // 1.5: Robot Step Paths
  function mountRobotStepPaths(ctx) {
    const svg = ctx.svg("Robot rover walking step arrows on garden grid", "0 0 640 400");
    ctx.stage.append(svg);

    let steps = [[1, 0], [0, 1]];
    let berry = [2, 2];
    let showShortcut = true;

    const ox = 320;
    const oy = 215;
    const sc = 42;
    const toPx = (x) => ox + x * sc;
    const toPy = (y) => oy - y * sc;

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const hBerry = ctx.handle(handleLayer, toPx(berry[0]), toPy(berry[1]), {
      color: "var(--vec-svg-coral)",
      r: 13,
      hitR: 26,
      label: "🍓",
      attrs: { "aria-label": "Drag strawberry target" },
      onDrag: {
        onMove: (px, py) => {
          berry = [clamp(Math.round((px - ox) / sc), -4, 4), clamp(Math.round((oy - py) / sc), -3, 3)];
          ctx.sfx.pop();
          render();
        },
      },
    });

    function addStep(dx, dy) {
      if (steps.length >= 8) steps.shift();
      steps.push([dx, dy]);
      ctx.sfx.pop();
      render();
    }

    function render() {
      drawLayer.replaceChildren();
      drawGrid(ctx, drawLayer, { ox, oy, sx: sc, sy: sc, xMin: -5, xMax: 5, yMin: -3, yMax: 4 });

      let cx = 0;
      let cy = 0;
      const pts = [[0, 0]];
      for (const [dx, dy] of steps) {
        const nx = cx + dx;
        const ny = cy + dy;
        drawArrow(ctx, drawLayer, toPx(cx), toPy(cy), toPx(nx), toPy(ny), "var(--vec-svg-blue)", { width: 4.5 });
        cx = nx;
        cy = ny;
        pts.push([cx, cy]);
      }

      if (showShortcut) {
        drawArrow(ctx, drawLayer, ox, oy, toPx(cx), toPy(cy), "var(--vec-svg-green)", { width: 5, dash: "7 5", opacity: 0.85 });
      }

      const found = cx === berry[0] && cy === berry[1];
      ctx.shape(drawLayer, "circle", {
        cx: toPx(berry[0]),
        cy: toPy(berry[1]),
        r: found ? 24 : 18,
        fill: found ? "var(--vec-svg-green-fill)" : "var(--vec-svg-coral-fill)",
        stroke: found ? "var(--vec-svg-green)" : "var(--vec-svg-coral)",
        "stroke-width": 2.5,
      });

      ctx.shape(drawLayer, "text", { x: toPx(cx), y: toPy(cy) + 8, "text-anchor": "middle", "font-size": 24 }, "🤖");
      moveHandle(hBerry, toPx(berry[0]), toPy(berry[1]));

      ctx.status(found ? `Yum! Robot reached 🍓 in ${steps.length} steps!` : `Robot at (${cx}, ${cy}) · Berry at (${berry[0]}, ${berry[1]})`, found ? "good" : "");
      addReadout(ctx, [
        ["Steps Used", `${steps.length} / 8`],
        ["Robot Pos", `(${cx}, ${cy})`, found ? "var(--vec-svg-green)" : "var(--vec-svg-blue)"],
        ["Berry Goal", `(${berry[0]}, ${berry[1]})`, "var(--vec-svg-coral)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("⬆ N", () => addStep(0, 1), { className: "vec-btn-sky" }),
      ctx.btn("⬇ S", () => addStep(0, -1), { className: "vec-btn-sky" }),
      ctx.btn("⬅ W", () => addStep(-1, 0), { className: "vec-btn-amber" }),
      ctx.btn("➡ E", () => addStep(1, 0), { className: "vec-btn-amber" }),
    ]);

    const shortBtn = ctx.btn(
      "Shortcut On",
      () => {
        showShortcut = !showShortcut;
        shortBtn.textContent = showShortcut ? "Shortcut On" : "Shortcut Off";
        shortBtn.setAttribute("aria-pressed", String(showShortcut));
        ctx.sfx.pop();
        render();
      },
      { pressed: true, className: "vec-btn-mint" },
    );

    ctrlRow(ctx, [
      shortBtn,
      ctx.btn("⌫ Undo", () => { steps.pop(); ctx.sfx.pop(); render(); }, { className: "vec-btn-violet" }),
      ctx.btn("↺ Clear", () => { steps = []; ctx.sfx.whoosh(); render(); }, { className: "vec-btn-coral" }),
    ]);

    render();
  }

  // 1.6: Compass Directions
  function mountCompassDirections(ctx) {
    const svg = ctx.svg("Friendly 8-point compass rose with spinning weathervane arrow", "0 0 640 400");
    ctx.stage.append(svg);

    let deg = 90;
    let r = 2.6;
    const ox = 320;
    const oy = 200;
    const sc = 46;

    const dirs = [
      [90, "N", "North"],
      [45, "NE", "Northeast"],
      [0, "E", "East"],
      [315, "SE", "Southeast"],
      [270, "S", "South"],
      [225, "SW", "Southwest"],
      [180, "W", "West"],
      [135, "NW", "Northwest"],
    ];

    const drawLayer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});

    const toTip = () => {
      const rad = (deg * Math.PI) / 180;
      return [ox + r * sc * Math.cos(rad), oy - r * sc * Math.sin(rad)];
    };

    const hPtr = ctx.handle(handleLayer, ...toTip(), {
      color: "var(--vec-svg-blue)",
      r: 14,
      hitR: 26,
      label: "🧭",
      pulse: true,
      attrs: { "aria-label": "Spin compass arrow" },
      onDrag: {
        onMove: (px, py) => {
          const dx = px - ox;
          const dy = oy - py;
          r = clamp(Math.round((Math.hypot(dx, dy) / sc) * 4) / 4, 1.0, 3.0);
          let a = ((Math.atan2(dy, dx) * 180) / Math.PI + 360) % 360;
          deg = Math.round(a / 15) * 15;
          if (deg >= 360) deg = 0;
          ctx.sfx.tone(260 + deg * 0.4, 0.04);
          render();
        },
      },
    });

    function nearestDir() {
      let best = dirs[0];
      let bestDiff = 999;
      for (const d of dirs) {
        const diff = Math.abs((((deg - d[0]) + 540) % 360) - 180);
        if (diff < bestDiff) {
          bestDiff = diff;
          best = d;
        }
      }
      return best;
    }

    function render() {
      drawLayer.replaceChildren();
      for (const ring of [1, 2, 3]) {
        ctx.shape(drawLayer, "circle", {
          cx: ox,
          cy: oy,
          r: ring * sc,
          fill: ring === 3 ? "var(--vec-svg-panel)" : "none",
          "fill-opacity": ring === 3 ? 0.45 : 1,
          stroke: "var(--vec-svg-grid)",
          "stroke-width": ring === 3 ? 2.5 : 1.4,
        });
      }

      // Clickable 8 compass direction badges
      for (const [dDeg, short, full] of dirs) {
        const rad = (dDeg * Math.PI) / 180;
        const bx = ox + 3.45 * sc * Math.cos(rad);
        const by = oy - 3.45 * sc * Math.sin(rad);
        const isSel = Math.abs((((deg - dDeg) + 540) % 360) - 180) <= 22;
        const g = ctx.shape(drawLayer, "g", {
          class: "vec-clickable",
          role: "button",
          tabindex: "0",
          "aria-label": `Point compass ${full}`,
        });
        ctx.shape(g, "circle", {
          cx: bx,
          cy: by,
          r: 20,
          fill: isSel ? "var(--vec-svg-blue)" : "var(--vec-svg-panel)",
          stroke: "var(--vec-svg-blue)",
          "stroke-width": 2,
        });
        ctx.shape(
          g,
          "text",
          {
            x: bx,
            y: by + 5,
            "text-anchor": "middle",
            "font-size": 12.5,
            "font-weight": 800,
            fill: isSel ? "var(--vec-svg-panel)" : "var(--vec-svg-ink)",
          },
          short,
        );
        const choose = () => {
          deg = dDeg;
          ctx.sfx.chime();
          render();
        };
        g.onclick = choose;
        g.onkeydown = (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); choose(); } };
      }

      const [tx, ty] = toTip();
      drawArrow(ctx, drawLayer, ox, oy, tx, ty, "var(--vec-svg-blue)", { width: 6 });
      ctx.shape(drawLayer, "text", { x: ox, y: oy + 7, "text-anchor": "middle", "font-size": 20 }, "🦉");
      moveHandle(hPtr, tx, ty);

      const d = nearestDir();
      const vx = r * Math.cos((deg * Math.PI) / 180);
      const vy = r * Math.sin((deg * Math.PI) / 180);
      ctx.status(`Owl faces ${d[2]} (${deg}°) with ${fmt(r, 1)} steps!`);
      addReadout(ctx, [
        ["Direction", `${d[1]} · ${d[2]}`, "var(--vec-svg-blue)"],
        ["Angle", `${deg}°`],
        ["Steps (E, N)", `(${fmt(vx, 1)}, ${fmt(vy, 1)})`],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("↺ Turn Left 45°", () => { deg = (deg + 45) % 360; ctx.sfx.pop(); render(); }, { className: "vec-btn-sky" }),
      ctx.btn("↻ Turn Right 45°", () => { deg = (deg + 315) % 360; ctx.sfx.pop(); render(); }, { className: "vec-btn-amber" }),
    ]);

    render();
  }

  // 1.7: Arrow Balance Tug
  function mountArrowBalanceTug(ctx) {
    const svg = ctx.svg("Two puppies tugging rope in opposite arrows to balance knot", "0 0 640 400");
    ctx.stage.append(svg);

    let fLeft = [-2.5, 0.5];
    let fRight = [2.0, 0.0];
    let wasZero = false;

    const ox = 320;
    const oy = 210;
    const sc = 42;
    const toPx = (x) => ox + x * sc;
    const toPy = (y) => oy - y * sc;

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const hL = ctx.handle(handleLayer, toPx(fLeft[0]), toPy(fLeft[1]), {
      color: "var(--vec-svg-blue)",
      r: 13,
      hitR: 26,
      label: "🐶",
      attrs: { "aria-label": "Drag blue puppy pull" },
      onDrag: {
        onMove: (px, py) => {
          fLeft = [clamp(Math.round(((px - ox) / sc) * 2) / 2, -5.5, -0.5), clamp(Math.round(((oy - py) / sc) * 2) / 2, -2.5, 2.5)];
          ctx.sfx.pop();
          render();
        },
      },
    });

    const hR = ctx.handle(handleLayer, toPx(fRight[0]), toPy(fRight[1]), {
      color: "var(--vec-svg-amber-stroke)",
      r: 13,
      hitR: 26,
      label: "🐕",
      pulse: true,
      attrs: { "aria-label": "Drag gold puppy pull" },
      onDrag: {
        onMove: (px, py) => {
          fRight = [clamp(Math.round(((px - ox) / sc) * 2) / 2, 0.5, 5.5), clamp(Math.round(((oy - py) / sc) * 2) / 2, -2.5, 2.5)];
          ctx.sfx.pop();
          render();
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      drawGrid(ctx, drawLayer, { ox, oy, sx: sc, sy: sc, xMin: -6, xMax: 6, yMin: -3, yMax: 3 });

      const net = [fLeft[0] + fRight[0], fLeft[1] + fRight[1]];
      const balanced = Math.hypot(net[0], net[1]) < 0.05;

      // Target calm circle around center knot
      ctx.shape(drawLayer, "circle", {
        cx: ox,
        cy: oy,
        r: balanced ? 28 : 20,
        fill: balanced ? "var(--vec-svg-green-fill)" : "var(--vec-svg-panel)",
        stroke: balanced ? "var(--vec-svg-green)" : "var(--vec-svg-grid)",
        "stroke-width": 2.5,
      });

      drawArrow(ctx, drawLayer, ox, oy, toPx(fLeft[0]), toPy(fLeft[1]), "var(--vec-svg-blue)", { width: 6 });
      drawArrow(ctx, drawLayer, ox, oy, toPx(fRight[0]), toPy(fRight[1]), "var(--vec-svg-amber-stroke)", { width: 6 });
      if (!balanced) {
        drawArrow(ctx, drawLayer, ox, oy, toPx(net[0]), toPy(net[1]), "var(--vec-svg-coral)", { width: 5, dash: "5 4" });
      }

      ctx.shape(drawLayer, "text", { x: ox, y: oy + 7, "text-anchor": "middle", "font-size": 20 }, balanced ? "🎀" : "🚩");
      moveHandle(hL, toPx(fLeft[0]), toPy(fLeft[1]));
      moveHandle(hR, toPx(fRight[0]), toPy(fRight[1]));

      if (balanced && !wasZero) ctx.sfx.win();
      wasZero = balanced;

      ctx.status(balanced ? "Tie! Both pulls cancel out: F₁ + F₂ = (0, 0)!" : `Flag drifts (${fmt(net[0], 1)}, ${fmt(net[1], 1)}) — match opposite pulls!`, balanced ? "good" : "");
      addReadout(ctx, [
        ["Blue Pull", `(${fmt(fLeft[0], 1)}, ${fmt(fLeft[1], 1)})`, "var(--vec-svg-blue)"],
        ["Gold Pull", `(${fmt(fRight[0], 1)}, ${fmt(fRight[1], 1)})`, "var(--vec-svg-amber)"],
        ["Net Pull", `(${fmt(net[0], 1)}, ${fmt(net[1], 1)})`, balanced ? "var(--vec-svg-green)" : "var(--vec-svg-coral)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("⚖️ Match Opposite", () => { fRight = [-fLeft[0], -fLeft[1]]; ctx.sfx.win(); render(); }, { primary: true, className: "vec-btn-mint" }),
      ctx.btn("🎲 New Tug", () => { fLeft = [-3.0, 1.0]; fRight = [1.5, -0.5]; wasZero = false; ctx.sfx.whoosh(); render(); }, { className: "vec-btn-sky" }),
    ]);

    render();
  }

  // 1.8: Kite String Pulls
  function mountKiteStringPulls(ctx) {
    const svg = ctx.svg("Two kite strings combining to lift a kite into the sunny cloud", "0 0 640 400");
    ctx.stage.append(svg);

    let s1 = [-2.0, 1.5];
    let s2 = [2.0, 1.5];
    let cloud = [1.0, 3.0];
    let won = false;

    const ox = 320;
    const oy = 325;
    const sc = 48;
    const toPx = (x) => ox + x * sc;
    const toPy = (y) => oy - y * sc;

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const h1 = ctx.handle(handleLayer, toPx(s1[0]), toPy(s1[1]), {
      color: "var(--vec-svg-blue)",
      r: 13,
      hitR: 26,
      label: "A",
      attrs: { "aria-label": "Drag left kite string A" },
      onDrag: {
        onMove: (px, py) => {
          s1 = [clamp(Math.round(((px - ox) / sc) * 2) / 2, -4, 3), clamp(Math.round(((oy - py) / sc) * 2) / 2, 0.5, 4)];
          ctx.sfx.pop();
          render();
        },
      },
    });

    const h2 = ctx.handle(handleLayer, toPx(s2[0]), toPy(s2[1]), {
      color: "var(--vec-svg-amber-stroke)",
      r: 13,
      hitR: 26,
      label: "B",
      pulse: true,
      attrs: { "aria-label": "Drag right kite string B" },
      onDrag: {
        onMove: (px, py) => {
          s2 = [clamp(Math.round(((px - ox) / sc) * 2) / 2, -3, 4), clamp(Math.round(((oy - py) / sc) * 2) / 2, 0.5, 4)];
          ctx.sfx.pop();
          render();
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      drawGrid(ctx, drawLayer, { ox, oy, sx: sc, sy: sc, xMin: -5, xMax: 5, yMin: 0, yMax: 6 });

      const kx = s1[0] + s2[0];
      const ky = s1[1] + s2[1];
      const hit = Math.hypot(kx - cloud[0], ky - cloud[1]) < 0.35;

      // Sunny cloud ring
      ctx.shape(drawLayer, "circle", {
        cx: toPx(cloud[0]),
        cy: toPy(cloud[1]),
        r: hit ? 30 : 24,
        fill: hit ? "var(--vec-svg-green-fill)" : "var(--vec-svg-amber-fill)",
        stroke: hit ? "var(--vec-svg-green)" : "var(--vec-svg-amber-stroke)",
        "stroke-width": 2.5,
      });
      ctx.shape(drawLayer, "text", { x: toPx(cloud[0]), y: toPy(cloud[1]) + 8, "text-anchor": "middle", "font-size": 24 }, "☁️");

      // Parallelogram dashed strings
      ctx.shape(drawLayer, "line", { x1: toPx(s1[0]), y1: toPy(s1[1]), x2: toPx(kx), y2: toPy(ky), stroke: "var(--vec-svg-amber-stroke)", "stroke-width": 2.5, "stroke-dasharray": "5 4" });
      ctx.shape(drawLayer, "line", { x1: toPx(s2[0]), y1: toPy(s2[1]), x2: toPx(kx), y2: toPy(ky), stroke: "var(--vec-svg-blue)", "stroke-width": 2.5, "stroke-dasharray": "5 4" });

      drawArrow(ctx, drawLayer, ox, oy, toPx(s1[0]), toPy(s1[1]), "var(--vec-svg-blue)", { width: 5 });
      drawArrow(ctx, drawLayer, ox, oy, toPx(s2[0]), toPy(s2[1]), "var(--vec-svg-amber-stroke)", { width: 5 });
      drawArrow(ctx, drawLayer, ox, oy, toPx(kx), toPy(ky), "var(--vec-svg-green)", { width: 6 });

      ctx.shape(drawLayer, "text", { x: toPx(kx), y: toPy(ky) + 8, "text-anchor": "middle", "font-size": 26 }, "🪁");

      moveHandle(h1, toPx(s1[0]), toPy(s1[1]));
      moveHandle(h2, toPx(s2[0]), toPy(s2[1]));

      if (hit && !won) ctx.sfx.win();
      won = hit;

      ctx.status(hit ? "Soaring high! Two kite strings lift the kite to the cloud!" : `Kite at (${fmt(kx, 1)}, ${fmt(ky, 1)}) · Aim for ☁️ (${cloud[0]}, ${cloud[1]})`, hit ? "good" : "");
      addReadout(ctx, [
        ["String A", `(${fmt(s1[0], 1)}, ${fmt(s1[1], 1)})`, "var(--vec-svg-blue)"],
        ["String B", `(${fmt(s2[0], 1)}, ${fmt(s2[1], 1)})`, "var(--vec-svg-amber)"],
        ["Kite A+B", `(${fmt(kx, 1)}, ${fmt(ky, 1)})`, hit ? "var(--vec-svg-green)" : null],
      ]);
    }

    const cloudChips = ctx.chipGroup(
      [
        ["center", "☁️ High (1,3)"],
        ["west", "☁️ Left (-2,4)"],
        ["east", "☁️ Right (3,4)"],
      ],
      "center",
      (v) => {
        if (v === "center") cloud = [1.0, 3.0];
        else if (v === "west") cloud = [-2.0, 4.0];
        else cloud = [3.0, 4.0];
        won = false;
        render();
      },
    );
    ctx.controls.append(cloudChips);

    ctrlRow(ctx, [
      ctx.btn("↺ Reset", () => { s1 = [-2.0, 1.5]; s2 = [2.0, 1.5]; cloud = [1.0, 3.0]; cloudChips.setValue("center"); won = false; ctx.sfx.pop(); render(); }, { className: "vec-btn-mint" }),
    ]);

    render();
  }

  const unit1Chapters = [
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
        summary: "Every arrow is a tiny trip: so many steps across and so many steps up. Put the gold arrow's tail right on the blue arrow's nose, and together they make one giant shortcut!",
        formula: "v₁ + v₂ = (x₁ + x₂, y₁ + y₂)",
        note: "Vector addition works component-by-component, independent of path order: v₁ + v₂ = v₂ + v₁.",
      },
      mount: (ctx) => mountTipToTailTreasure(wrapCtx(ctx)),
    },
    {
      id: "toy-boat-wind-river",
      tier: "3-6",
      icon: "⛵",
      title: "Toy Boat Wind & River",
      prompt: "Drag the wind arrow and river current arrow to push the sailboat right into the dock!",
      speech: {
        en: "Drag the wind and river arrows to steer the toy boat to the dock!",
        fr: "Fais glisser les flèches du vent et du courant pour guider le petit bateau au quai !",
        zh: "拖动风向箭头和水流箭头，把小船推进码头！",
        yue: "拉動風向箭嘴同水流箭嘴，將隻船仔推進碼頭！",
      },
      biggerIdea: {
        summary: "When wind blows one way and water flows another, the boat follows both pushes at once! Combining two pushes makes the diagonal corner of a tilted box.",
        formula: "v_boat = v_wind + v_river",
        note: "The parallelogram rule and tip-to-tail addition always produce the exact same resultant vector.",
      },
      mount: (ctx) => mountToyBoatWindRiver(wrapCtx(ctx)),
    },
    {
      id: "stretch-shrink-arrows",
      tier: "3-6",
      icon: "🥕",
      title: "Stretch & Shrink Arrows",
      prompt: "Pull the bunny arrow longer or shorter so equal hops land right on the carrot!",
      speech: {
        en: "Stretch or shrink the bunny arrow so equal hops reach the carrot!",
        fr: "Étire ou rétrécis la flèche du lapin pour atterrir juste sur la carotte !",
        zh: "把小兔子的箭头拉长或缩短，让相等的跳跃刚好落在胡萝卜上！",
        yue: "將兔仔嘅箭嘴拉長或者縮短，等佢一跳就啱啱好踩中紅蘿蔔！",
      },
      biggerIdea: {
        summary: "Making an arrow 2× or 3× longer keeps it pointing the exact same way while multiplying every step inside it!",
        formula: "k · (x, y) = (kx, ky)",
        note: "Scaling a vector by a positive number k > 0 preserves direction and multiplies length by k.",
      },
      mount: (ctx) => mountStretchShrinkArrows(wrapCtx(ctx)),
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
        summary: "If you walk three steps east and two steps north, how do you get right back to your front door? Walk the exact opposite trip: three west and two south!",
        formula: "v + (−v) = (0, 0)",
        note: "Every vector v has a unique additive inverse −v of equal length pointing in the opposite direction.",
      },
      mount: (ctx) => mountOppositeHomeArrows(wrapCtx(ctx)),
    },
    {
      id: "robot-step-paths",
      tier: "3-6",
      icon: "🤖",
      title: "Robot Step Paths",
      prompt: "Tap North, South, East, or West arrow cards to guide the little robot to the strawberry!",
      speech: {
        en: "Tap direction arrows to walk the robot step by step to the strawberry!",
        fr: "Touche les flèches de direction pour guider le robot jusqu'à la fraise !",
        zh: "点击东南西北箭头卡，一步一步带小机器人找到草莓！",
        yue: "撳東南西北方向掣，帶小機械人一步步去搵士多啤梨！",
      },
      biggerIdea: {
        summary: "Whether the robot zigzags up and across or walks straight along the green shortcut arrow, only the total East steps and North steps decide where it ends up!",
        formula: "Δp = Σ stepᵢ = (E − W, N − S)",
        note: "Path order does not affect final displacement—vector addition is commutative and associative.",
      },
      mount: (ctx) => mountRobotStepPaths(wrapCtx(ctx)),
    },
    {
      id: "compass-directions",
      tier: "3-6",
      icon: "🦉",
      title: "Compass Directions",
      prompt: "Spin the weathervane or tap any compass badge to turn the friendly owl!",
      speech: {
        en: "Spin the compass arrow to see North, East, South, and West directions!",
        fr: "Fais tourner l'aiguille de la boussole pour explorer Nord, Est, Sud et Ouest !",
        zh: "转动指南针箭头，看看北、东、南、西八个方向！",
        yue: "轉動指南針箭嘴，認識北、東、南、西八個方向！",
      },
      biggerIdea: {
        summary: "An arrow needs two clues: how long it is and which compass direction it faces! Turning the arrow changes direction even when its length stays the same.",
        formula: "v = (r cos θ, r sin θ)",
        note: "Directions around the compass span 0° to 360°, with 90° quarter-turns separating N, W, S, and E.",
      },
      mount: (ctx) => mountCompassDirections(wrapCtx(ctx)),
    },
    {
      id: "arrow-balance-tug",
      tier: "3-6",
      icon: "🐶",
      title: "Arrow Balance Tug",
      prompt: "Pull both puppy arrows in opposite ways until the center ribbon sits completely still!",
      speech: {
        en: "Balance both puppy tug arrows so the middle ribbon stays still at zero!",
        fr: "Équilibre les deux flèches des chiots pour que le ruban reste immobile au milieu !",
        zh: "拉动两只小狗的拉力箭头，让中间的蝴蝶结刚好停在零点！",
        yue: "拉動兩隻狗仔嘅拉力箭嘴，等中間條絲帶啱啱好停喺零點！",
      },
      biggerIdea: {
        summary: "When two equal pulls tug in exact opposite directions, neither team wins and the center stays calm at zero!",
        formula: "F₁ + F₂ = (0, 0)  ⟺  F₂ = −F₁",
        note: "Static equilibrium means the vector sum of all forces acting on an object equals the zero vector.",
      },
      mount: (ctx) => mountArrowBalanceTug(wrapCtx(ctx)),
    },
    {
      id: "kite-string-pulls",
      tier: "3-6",
      icon: "🪁",
      title: "Kite String Pulls",
      prompt: "Drag both kite strings to lift the bright kite right into the sunny cloud!",
      speech: {
        en: "Drag both kite strings to fly the kite straight into the cloud!",
        fr: "Tire les deux ficelles du cerf-volant pour l'envoyer droit dans le nuage !",
        zh: "拖动两根风筝线，把风筝送到高高的云朵里！",
        yue: "拉動兩條風箏線，將隻風箏升到去雲朵嗰度！",
      },
      biggerIdea: {
        summary: "Two strings pulling up and sideways add their lifts together so the kite sails straight into the sky between them!",
        formula: "F_kite = F_A + F_B",
        note: "Every pair of upward vectors adds to a combined vector whose vertical lift is the sum of both heights.",
      },
      mount: (ctx) => mountKiteStringPulls(wrapCtx(ctx)),
    },
  ];

  window.BabyVecUnit1Chapters = unit1Chapters;

  const units = [
    {
      id: "u1-treasure-arrows",
      level: "3-6",
      course: "Early Vector Play",
      title: "Unit 1 · Treasure Map Arrows",
      shortTitle: "Unit 1 · Arrows",
      icon: "🏹",
      script: "units/u1-treasure-arrows.js",
      chapters: unit1Chapters.map((c) => ({
        id: c.id,
        tier: c.tier,
        title: c.title,
        icon: c.icon,
        prompt: c.prompt,
        formula: c.biggerIdea.formula,
      })),
    },
    {
      id: "u2-components-forces",
      level: "7-12",
      course: "2D Vectors & Forces",
      title: "Unit 2 · Grid Components & Forces",
      shortTitle: "Unit 2 · Forces",
      icon: "📏",
      script: "units/u2-components-forces.js",
      chapters: [
        { id: "vector-subtraction-gap", tier: "7-12", title: "Subtraction: Arrow Between Tips", icon: "📏", prompt: "Drag both arrows from home and watch b − a bridge their tips!", formula: "b − a = b + (−a)" },
        { id: "scale-and-stretch", tier: "7-12", title: "Scale & Flip: k·v", icon: "🎈", prompt: "Slide k along the number rail to stretch, shrink, or flip the arrow!", formula: "k·(x, y) = (kx, ky)" },
        { id: "grid-components-dx-dy", tier: "7-12", title: "Grid Components (dx, dy)", icon: "🧱", prompt: "Drag the arrow tip and toggle East-then-North vs North-then-East steps!", formula: "v = dx î + dy ĵ" },
        { id: "pythagorean-arrow-length", tier: "7-12", title: "Pythagorean Arrow Length", icon: "📐", prompt: "Drag the tip to watch the x² and y² squares add up to the hypotenuse square!", formula: "‖v‖ = √(dx² + dy²)" },
        { id: "force-equilibrium-triangle", tier: "7-12", title: "Force Equilibrium Triangle", icon: "🏮", prompt: "Pull ropes F₁ and F₂ so the three forces close into a zero-net triangle!", formula: "F₁ + F₂ + W = 0" },
        { id: "velocity-vs-speed", tier: "7-12", title: "Velocity Arrow vs Speed", icon: "🏎️", prompt: "Watch the racer circle the track—constant speed, constantly turning velocity!", formula: "speed = ‖v‖,  a ⟂ v" },
        { id: "unit-step-compass", tier: "7-12", title: "Unit Step Compass û", icon: "🧭", prompt: "Drag any arrow v and watch its length-1 twin û stay glued to the unit ring!", formula: "û = v / ‖v‖,  ‖û‖ = 1" },
        { id: "reflection-bounce", tier: "7-12", title: "Mirror Reflection Bounce", icon: "🔦", prompt: "Aim the laser ray and tilt the wall normal n̂ to bounce at equal angles!", formula: "v' = v − 2(v·n̂)n̂" },
      ],
    },
    {
      id: "u3-dot-span-gram",
      level: "hs",
      course: "Analytic Geometry & Dot Products",
      title: "Unit 3 · Dot Products, Span & Gram-Schmidt",
      shortTitle: "Unit 3 · Dot & Span",
      icon: "🔦",
      script: "units/u3-dot-span-gram.js",
      chapters: [
        { id: "dot-product-flashlight", tier: "hs", title: "Dot Product Shadow", icon: "🔦", prompt: "Swing arrow a above arrow b and watch the flashlight shadow grow or vanish!", formula: "a · b = ‖a‖‖b‖ cos θ" },
        { id: "angle-between-vectors", tier: "hs", title: "Angle Between Vectors", icon: "📐", prompt: "Drag arrows a and b to measure their cosine gauge and angle θ!", formula: "cos θ = (a · b) / (‖a‖‖b‖)" },
        { id: "components-compass", tier: "hs", title: "Orthogonal Polar Components", icon: "🧭", prompt: "Sail the boat on the compass rings to split speed into East and North legs!", formula: "v = (r cos θ, r sin θ)" },
        { id: "projectile-velocity-vectors", tier: "hs", title: "Parametric Projectile Vectors", icon: "🚀", prompt: "Drag launch velocity v₀ and scrub time t along the arc to watch v(t) tilt!", formula: "r(t) = v₀t + ½ g t²" },
        { id: "work-force-displacement", tier: "hs", title: "Work W = F · d on a Ramp", icon: "🛷", prompt: "Pull the sled with force F along path d—see when pulling sideways does zero work!", formula: "W = F · d = ‖F‖‖d‖ cos θ" },
        { id: "determinant-area-parallelogram", tier: "hs", title: "2D Determinant Area", icon: "💎", prompt: "Drag columns u and v to see signed parallelogram area flip when orientation swaps!", formula: "det[u v] = uₓ v_y − u_y vₓ" },
        { id: "linear-combo-basis", tier: "hs", title: "Linear Combinations & Span", icon: "🎯", prompt: "Walk along tilted basis steps u and v to plant your path right on the flag!", formula: "P = c₁u + c₂v" },
        { id: "gram-schmidt-perp", tier: "hs", title: "Gram-Schmidt 2D", icon: "✨", prompt: "Shave off the sideways shadow along v₁ until the leftover arrow stands square!", formula: "w₂ = v₂ − (v₂·e₁)e₁" },
      ],
    },
    {
      id: "u4-3d-basis-duals",
      level: "ug",
      course: "Multivariable & Linear Vector Spaces",
      title: "Unit 4 · 3D Cross, Bases & Dual Covectors",
      shortTitle: "Unit 4 · 3D & Duals",
      icon: "⚙️",
      script: "units/u4-3d-basis-duals.js",
      chapters: [
        { id: "cross-product-torque", tier: "ug", title: "3D Cross Product & Torque", icon: "⚙️", prompt: "Pull wrench a and push b to spin the out-of-plane torque arrow up or down!", formula: "a × b = ‖a‖‖b‖ sin θ n̂" },
        { id: "scalar-triple-product", tier: "ug", title: "Scalar Triple Product Volume", icon: "📦", prompt: "Lift vector c above the base a × b to inflate or flatten the 3D box volume!", formula: "V = |a · (b × c)|" },
        { id: "planes-normal-equations", tier: "ug", title: "Planes & Normal Equations", icon: "🛫", prompt: "Tilt normal n and drag point P to measure signed distance from the plane!", formula: "n · (x − p₀) = 0" },
        { id: "change-of-basis-frames", tier: "ug", title: "Change of Basis P⁻¹v", icon: "🔀", prompt: "Drag target vector v and basis arrows b₁, b₂ to compare standard vs B-coordinates!", formula: "[v]_B = [b₁  b₂]⁻¹ v" },
        { id: "orthonormal-qr-frames", tier: "ug", title: "Orthonormal Frames & QR", icon: "🧊", prompt: "Drag columns a₁, a₂ of A and watch A factor into rotation Q and upper-triangular R!", formula: "A = Q R,  QᵀQ = I" },
        { id: "cauchy-schwarz-triangle", tier: "ug", title: "Cauchy-Schwarz & Triangle", icon: "📏", prompt: "Drag u and v freely and try to make either live inequality gauge break!", formula: "|u·v| ≤ ‖u‖‖v‖, ‖u+v‖ ≤ ‖u‖+‖v‖" },
        { id: "covector-level-lines", tier: "ug", title: "Dual Covector Stripes", icon: "🦓", prompt: "Sweep vector v across the zebra stripes and count how many levels α(v) pierces!", formula: "α(v) = α₁v₁ + α₂v₂" },
        { id: "frenet-tnb-curves", tier: "ug", title: "Vector Curves & TNB Frame", icon: "🎢", prompt: "Scrub t along a 3D helix to watch Tangent T, Normal N, and Binormal B spin!", formula: "T' = κ N,  B = T × N" },
        { id: "barycentric-triangle", tier: "ug", title: "Barycentric Weights", icon: "🔺", prompt: "Carry point P inside and outside triangle ABC to balance the three corner weights!", formula: "P = w_A A + w_B B + w_C C" },
      ],
    },
    {
      id: "u5-fields-svd-quaternions",
      level: "ms",
      course: "Vector Calculus, SVD & Normed Spaces",
      title: "Unit 5 · Vector Fields, SVD & Quaternions",
      shortTitle: "Unit 5 · Fields & SVD",
      icon: "🌀",
      script: "units/u5-fields-svd-quaternions.js",
      chapters: [
        { id: "vector-fields-div-curl", tier: "ug", title: "Vector Fields: Div & Curl", icon: "🌀", prompt: "Move the tiny paddlewheel probe across sources, vortices, and saddles!", formula: "div F = ∇·F,  curl F = ∇×F" },
        { id: "line-integrals-potentials", tier: "ug", title: "Line Integrals & Potentials", icon: "🗺️", prompt: "Bend path A → M → B to test path-independence in conservative vs swirling fields!", formula: "∫_C ∇φ·dr = φ(B) − φ(A)" },
        { id: "flux-across-curves", tier: "ug", title: "Flux Across Closed Curves", icon: "💧", prompt: "Drag the loop center and radius to measure outward fluid flux ∮ F·n̂ ds!", formula: "∮ F·n̂ ds = ∬ (∇·F) dA" },
        { id: "eigen-2x2-maps", tier: "ug", title: "Eigenvalues & Eigenvectors", icon: "🎯", prompt: "Drag vector v around the circle until Av snaps right onto v's own line!", formula: "A v = λ v" },
        { id: "svd-stretch-directions", tier: "ms", title: "SVD Principal Stretches", icon: "🧬", prompt: "Deform the 2×2 map and watch perpendicular inputs V rotate into ellipse axes UΣ!", formula: "A = U Σ Vᵀ" },
        { id: "banach-lp-unit-balls", tier: "ms", title: "Banach L¹ / L² / L∞ Unit Balls", icon: "💎", prompt: "Switch p = 1, 2, 4, ∞ and drag v along the unit norm ball to compare distances!", formula: "‖v‖_p = (|x|^p + |y|^p)^{1/p}" },
        { id: "fourier-function-vectors", tier: "ms", title: "Fourier Orthogonal Waves", icon: "🎼", prompt: "Dial sin(x), sin(2x), sin(3x) weights to see waves add like perpendicular vectors!", formula: "⟨sin mx, sin nx⟩ = π δ_{mn}" },
        { id: "quaternions-3d-rotations", tier: "ms", title: "Quaternions & 3D Spin", icon: "🛰️", prompt: "Spin the 3D quaternion axis and angle θ without any gimbal lock!", formula: "q = cos(θ/2) + û sin(θ/2)" },
      ],
    },
    {
      id: "u6-tensors-forms-krylov",
      level: "ms",
      course: "Multilinear Algebra & Hilbert Spaces",
      title: "Unit 6 · Tensors, Wedge Forms & Krylov",
      shortTitle: "Unit 6 · Tensors",
      icon: "🕸️",
      script: "units/u6-tensors-forms-krylov.js",
      chapters: [
        { id: "tensors-multilinear-machines", tier: "ms", title: "Tensors as Multilinear Machines", icon: "🎛️", prompt: "Feed two arrows u and v into tensor T(u, v) = uᵀAv and test linearity!", formula: "T(au₁+bu₂, v) = aT(u₁,v)+bT(u₂,v)" },
        { id: "cauchy-stress-strain", tier: "ms", title: "Cauchy Stress Ellipse", icon: "🧱", prompt: "Rotate cut normal n̂ to trace normal & shear traction around Mohr's circle!", formula: "t = σ n̂,  σ = σᵀ" },
        { id: "contravariant-covariant-basis", tier: "ms", title: "Contravariant vs Covariant", icon: "🕸️", prompt: "Drag skewed basis e₁, e₂ to compare parallel coordinates v^i with dot projections v_i!", formula: "v = v^i e_i,  e^i · e_j = δ^i_j" },
        { id: "exterior-wedge-products", tier: "ms", title: "Exterior Wedge Product u ∧ v", icon: "🔪", prompt: "Drag u and v to orient 2-blade u ∧ v—swap them to flip orientation!", formula: "u ∧ v = −v ∧ u,  u ∧ u = 0" },
        { id: "hodge-dual-star", tier: "ms", title: "Hodge Dual ★ Operator", icon: "⭐", prompt: "Toggle 2D 90°-turn ★dx = dy and 3D plane-to-normal ★(u ∧ v) = u × v!", formula: "α ∧ ★β = ⟨α, β⟩ vol" },
        { id: "symplectic-skew-inner", tier: "ms", title: "Symplectic Skew-Inner ω(u,v)", icon: "⏳", prompt: "Drag phase arrows u, v and apply symplectic shears preserving area ω(u, v)!", formula: "ω(u, v) = uᵀ J v,  Mᵀ J M = J" },
        { id: "krylov-subspace-projection", tier: "ms", title: "Krylov Subspace K_k(A, b)", icon: "📡", prompt: "Step k = 1..5 to watch A^k b span the dominant subspace and solve Ax = b!", formula: "K_k(A, b) = span{b, Ab, …, A^{k−1}b}" },
        { id: "rkhs-kernel-arrows", tier: "ms", title: "RKHS Kernel Feature Arrows", icon: "🌸", prompt: "Drag query x across kernel bumps k(x_i, ·) to see smooth interpolation!", formula: "f(x) = ⟨f, k(x, ·)⟩_H" },
      ],
    },
    {
      id: "u7-manifolds-bundles-sobolev",
      level: "phd",
      course: "Differential Geometry & Functional Analysis",
      title: "Unit 7 · Manifolds, Bundles & Sobolev Norms",
      shortTitle: "Unit 7 · Manifolds",
      icon: "🔬",
      script: "units/u7-manifolds-bundles-sobolev.js",
      chapters: [
        { id: "tangent-bundles-pushforward", tier: "phd", title: "Tangent Bundles & Pushforward df", icon: "🗺️", prompt: "Drag base point p and tangent arrow v to watch Jacobian dΦ_p warp it on Φ(M)!", formula: "dΦ_p : T_p M → T_{Φ(p)} N" },
        { id: "lie-bracket-vector-fields", tier: "phd", title: "Lie Bracket [X, Y] Flow Gap", icon: "🔄", prompt: "Flow X → Y → −X → −Y from p and watch the non-closing gap reveal [X, Y]!", formula: "[X, Y] = ℒ_X Y" },
        { id: "parallel-transport-holonomy", tier: "phd", title: "Parallel Transport Holonomy", icon: "🌐", prompt: "Carry an arrow around a spherical cap or cone seam and measure its rotation Δθ!", formula: "Δθ = ∬_D K dA" },
        { id: "levi-civita-christoffel", tier: "phd", title: "Levi-Civita & Christoffel Drift", icon: "🧭", prompt: "Slide a tangent arrow on curved polar coordinates to see Γ^k_{ij} cancel coordinate drift!", formula: "∇_v w^k = dw^k + Γ^k_{ij} v^i w^j = 0" },
        { id: "differential-forms-stokes", tier: "phd", title: "Differential Forms & Stokes", icon: "🧩", prompt: "Tile domain Ω into cells to watch interior edges cancel into boundary circulation!", formula: "∫_Ω dω = ∫_{∂Ω} ω" },
        { id: "clifford-geometric-algebra", tier: "phd", title: "Clifford Algebra Cl(2, 0)", icon: "⚔️", prompt: "Multiply u and v into scalar + bivector (uv = u·v + u∧v) and sandwich-rotate w!", formula: "uv = u·v + u∧v,  w' = R w R̃" },
        { id: "vector-bundles-hairy-ball", tier: "phd", title: "Hairy-Ball & Poincaré-Hopf Index", icon: "🧶", prompt: "Compare S² (χ = 2 cowlicks!) against Torus T² (χ = 0 combed flat) and sum indices!", formula: "Σ idx(p) = χ(M)" },
        { id: "sobolev-h1-energy-norms", tier: "phd", title: "Sobolev H¹ Energy Norms", icon: "🌊", prompt: "Wiggle frequency k to watch L² stay tiny while gradient energy ∫|f'|² explodes!", formula: "‖f‖²_{H¹} = ∫ (|f|² + |f'|²) dx" },
      ],
    },
    {
      id: "u8-vector-frontiers",
      level: "phd",
      course: "Extra Material · Case Studies & Challenge Labs",
      title: "Unit 8 · Extra Material: Frontiers & Case Studies",
      shortTitle: "Unit 8 · Extra",
      icon: "🌟",
      isExtra: true,
      script: "units/u8-vector-frontiers.js",
      chapters: [
        { id: "sailboat-tacking-apparent-wind", tier: "3-6", isExtra: true, title: "Case Study: Sailboat Apparent Wind", icon: "⛵", prompt: "Steer the sailboat heading against true wind to feel the combined apparent wind push!", formula: "W_app = W_true − V_boat" },
        { id: "truss-force-cremona", tier: "7-12", isExtra: true, title: "Case Study: Truss Cremona Forces", icon: "🌉", prompt: "Drag the bridge roof load and watch tension and compression arrows balance every joint!", formula: "Σ F_joint = 0" },
        { id: "word2vec-semantic-arithmetic", tier: "hs", isExtra: true, title: "Frontier: Word2Vec Arithmetic", icon: "💬", prompt: "Subtract Man and add Woman to King—watch the vector parallelogram land on Queen!", formula: "v(King) − v(Man) + v(Woman) ≈ v(Queen)" },
        { id: "graphics-phong-shading", tier: "hs", isExtra: true, title: "Case Study: Phong 3D Shading", icon: "💡", prompt: "Drag light arrow L and eye arrow V around the 3D sphere to move diffuse & specular shine!", formula: "I = k_d max(0, N·L) + k_s max(0, R·V)^p" },
        { id: "robotic-6dof-jacobian-wrench", tier: "ug", isExtra: true, title: "Case Study: Robot Arm Jacobian", icon: "🦾", prompt: "Drag the robot wrist near full reach to watch the manipulability ellipse flatten!", formula: "v = J(q) q̇,  τ = J(q)ᵀ F" },
        { id: "quantum-bloch-spin-vectors", tier: "ms", isExtra: true, title: "Frontier: Quantum Bloch Spin", icon: "⚛️", prompt: "Drag the Bloch arrow (θ, φ) and apply X, Y, Z, H gates to steer spin probabilities!", formula: "|ψ⟩ = cos(θ/2)|0⟩ + e^{iφ} sin(θ/2)|1⟩" },
        { id: "challenge-ill-conditioned-basis", tier: "ms", isExtra: true, title: "Challenge: Beat Ill-Conditioning", icon: "🏆", prompt: "Fix the squished basis (κ > 25) by rotating v₂ until condition number κ(A) drops ≤ 1.5!", formula: "κ(A) = σ_max / σ_min" },
        { id: "fluid-vortex-biot-savart", tier: "phd", isExtra: true, title: "Frontier: Biot-Savart Vortex Plumes", icon: "🌪️", prompt: "Drag two vortex cores and flip circulation Γ to watch fluid tracers swirl and leapfrog!", formula: "u(x) = Σ (Γ_i / 2πr²) (−Δy, Δx)" },
        { id: "satellite-quaternion-slerp", tier: "phd", isExtra: true, title: "Case Study: Satellite SLERP", icon: "🛰️", prompt: "Drag start & target attitudes and scrub t to compare smooth SLERP vs warped NLERP!", formula: "SLERP(q₀, q₁, t) = q₀(q₀⁻¹q₁)^t" },
      ],
    },
  ];

  // Clean icon typo guard in u5 stub (no duplicate property)
  units[4].chapters[2].icon = "💧";

  const hadChapterParam = new URLSearchParams(location.search).has("chapter");
  const initialUrl = location.pathname + location.search + location.hash;

  S.create({
    id: "vectors",
    title: "Vectors · Arrow Adventure",
    icon: "🏹",
    subtitle: "66 interactive labs from treasure-map arrows to manifolds and Bloch spheres",
    help: "Drag glowing handles on the arrow map, tap mode chips to test ideas, or open the bigger idea whenever you feel curious.",
    units,
    initialChapters: unit1Chapters,
  });

  if (!hadChapterParam) {
    try {
      history.replaceState(history.state, "", initialUrl);
    } catch {}
  }
})();
