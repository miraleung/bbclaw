/* Multivariable Calc · Hill Explorer — 12 interactive chapters from Ages 3–6 to PhD. */
(() => {
  const S = window.StemStudio;
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const fmt = (v, d = 2) => {
    const n = Math.abs(v) < 1e-9 ? 0 : v;
    return n.toFixed(d);
  };

  function wrapCtx(ctx) {
    const origShape = ctx.shape;
    ctx.shape = (parent, tag, attrs, text) =>
      origShape(
        parent,
        tag,
        tag === "text" ? { fill: "var(--mv-svg-ink)", ...(attrs || {}) } : attrs,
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
      t.setAttribute("y", Number(y) + 5);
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
    const row = ctx.E("div", { class: "mv-ctrl-row" }, nodes);
    ctx.controls.append(row);
    return row;
  }

  function drawGrid(ctx, parent, opts = {}) {
    const {
      ox = 176,
      oy = 200,
      sx = 42,
      sy = 42,
      xMin = -3,
      xMax = 3,
      yMin = -3,
      yMax = 3,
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
        stroke: "var(--mv-svg-grid)",
        "stroke-width": i === 0 ? 1.6 : 1,
      });
      if (showLabels && i !== 0 && i % 1 === 0 && Math.abs(i) <= 3) {
        ctx.shape(
          parent,
          "text",
          {
            x: ox + i * sx,
            y: bottom + 14,
            "text-anchor": "middle",
            "font-size": 10,
            "font-weight": 700,
            fill: "var(--mv-svg-muted)",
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
        stroke: "var(--mv-svg-grid)",
        "stroke-width": j === 0 ? 1.6 : 1,
      });
      if (showLabels && j !== 0 && Math.abs(j) <= 3) {
        ctx.shape(
          parent,
          "text",
          {
            x: left - 6,
            y: oy - j * sy + 3.5,
            "text-anchor": "end",
            "font-size": 10,
            "font-weight": 700,
            fill: "var(--mv-svg-muted)",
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
      stroke: "var(--mv-svg-axis)",
      "stroke-width": 1.8,
    });
    ctx.shape(parent, "line", {
      x1: ox,
      y1: top,
      x2: ox,
      y2: bottom,
      stroke: "var(--mv-svg-axis)",
      "stroke-width": 1.8,
    });
  }

  function drawArrow(ctx, parent, x1, y1, x2, y2, color, opts = {}) {
    const { width = 4, dash = "", headSize = 11, opacity = 1 } = opts;
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len = Math.hypot(dx, dy);
    if (len < 2) {
      ctx.shape(parent, "circle", { cx: x1, cy: y1, r: 4, fill: color, opacity });
      return;
    }
    const ux = dx / len;
    const uy = dy / len;
    const hs = Math.min(headSize, len * 0.6);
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
    ctx.shape(parent, "polygon", { points: `${p1} ${p2} ${p3}`, fill: color, opacity });
  }

  function placeLabel(ctx, parent, x, y, text, color, anchor = "middle", size = 12) {
    ctx.shape(
      parent,
      "text",
      {
        x: clamp(x, 28, 612),
        y: clamp(y, 18, 384),
        "text-anchor": anchor,
        "font-size": size,
        "font-weight": 800,
        fill: color,
      },
      text,
    );
  }

  function drawSidePanel(ctx, parent, x, y, w, h, title) {
    ctx.shape(parent, "rect", {
      x,
      y,
      width: w,
      height: h,
      rx: 18,
      class: "mv-svg-panel",
      "stroke-width": 2,
    });
    if (title) {
      ctx.shape(
        parent,
        "text",
        {
          x: x + w / 2,
          y: y + 24,
          "text-anchor": "middle",
          "font-size": 12.5,
          "font-weight": 800,
          fill: "var(--mv-svg-muted)",
        },
        title,
      );
    }
  }

  // 1. 3-6: Contour Hill Ladybug (dragChapter! Preserves direct <circle> contours + <rect> side panel)
  function mountContourHillLadybug(ctx) {
    const svg = ctx.svg("Contour map with a ladybug explorer, uphill arrow, and side elevation profile", "0 0 640 400");
    ctx.stage.append(svg);

    let x = 1.9;
    let y = 1.1;
    let celebrated = false;

    const cx = 176;
    const cy = 200;
    const scale = 44;
    const px = (v) => cx + v * scale;
    const py = (v) => cy - v * scale;

    // Direct <circle> children of .stem-svg (r > 20) — maxContourRight = 176 + 132 = 308
    const rings = [
      [3.0, "rgba(13, 122, 95, 0.09)", "0.48"],
      [2.5, "rgba(13, 122, 95, 0.14)", "0.38"],
      [2.0, "rgba(13, 122, 95, 0.21)", "0.34"],
      [1.5, "rgba(13, 122, 95, 0.28)", "0.30"],
      [1.0, "rgba(13, 122, 95, 0.36)", "0.28"],
      [0.5, "rgba(13, 122, 95, 0.46)", "0.28"],
    ];
    for (const [r, fill, op] of rings) {
      ctx.shape(svg, "circle", {
        cx,
        cy,
        r: r * scale,
        fill,
        stroke: "var(--mv-svg-green)",
        "stroke-opacity": op,
        "stroke-width": r === 3 ? 2 : 1.5,
      });
    }

    // Direct <rect> child of .stem-svg on the right (panelX = 342 > 308 -> ZERO overlap!)
    const panelX = 342;
    const panelY = 44;
    const panelW = 272;
    const panelH = 312;
    ctx.shape(svg, "rect", {
      x: panelX,
      y: panelY,
      width: panelW,
      height: panelH,
      rx: 18,
      class: "mv-svg-panel",
      "stroke-width": 2,
    });

    const hitLayer = ctx.shape(svg, "g", {});
    const hitRect = ctx.shape(hitLayer, "rect", {
      x: 10,
      y: 10,
      width: panelX - 20,
      height: 380,
      fill: "transparent",
    });
    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const bug = ctx.handle(handleLayer, px(x), py(y), {
      color: "var(--mv-svg-coral)",
      r: 17,
      hitR: 26,
      label: "🐞",
      pulse: true,
      attrs: { "aria-label": "Drag ladybug explorer" },
      onDrag: {
        onStart: () => {
          const z = Math.max(0, 9 - x * x - y * y);
          ctx.sfx.tone(260 + z * 40, 0.08);
        },
        onMove: (mx, my) => {
          x = clamp((mx - cx) / scale, -3, 3);
          y = clamp((cy - my) / scale, -3, 3);
          render();
        },
      },
    });

    ctx.drag(hitRect, {
      onMove: (mx, my) => {
        x = clamp((mx - cx) / scale, -3, 3);
        y = clamp((cy - my) / scale, -3, 3);
        render();
      },
    });

    function render() {
      drawLayer.replaceChildren();

      // Subtle axes over contour rings
      ctx.shape(drawLayer, "line", {
        x1: cx - 3.1 * scale,
        y1: cy,
        x2: cx + 3.1 * scale,
        y2: cy,
        stroke: "var(--mv-svg-axis)",
        "stroke-opacity": "0.35",
        "stroke-width": 1.2,
      });
      ctx.shape(drawLayer, "line", {
        x1: cx,
        y1: cy - 3.1 * scale,
        x2: cx,
        y2: cy + 3.1 * scale,
        stroke: "var(--mv-svg-axis)",
        "stroke-opacity": "0.35",
        "stroke-width": 1.2,
      });

      // Summit badge (inside drawLayer, r=16); hide 🏁 when ladybug reaches the top
      const dist = Math.hypot(x, y);
      const atTop = dist < 0.15;
      ctx.shape(drawLayer, "circle", {
        cx,
        cy,
        r: atTop ? 24 : 16,
        fill: atTop ? "var(--mv-svg-green-fill)" : "var(--mv-svg-amber-fill)",
        stroke: atTop ? "var(--mv-svg-green)" : "var(--mv-svg-amber-stroke)",
        "stroke-width": atTop ? 2.5 : 2,
      });
      if (!atTop) {
        ctx.shape(
          drawLayer,
          "text",
          { x: cx, y: cy + 7, "text-anchor": "middle", "font-size": 19 },
          "🏁",
        );
      } else {
        ctx.shape(
          drawLayer,
          "text",
          { x: cx, y: cy - 28, "text-anchor": "middle", "font-size": 18 },
          "🌟",
        );
      }

      // Ring elevation tag on bottom of outer ring
      placeLabel(ctx, drawLayer, cx, cy + 3 * scale + 18, "Contour map: z = 9 − x² − y²", "var(--mv-svg-muted)", "middle", 11.5);
      placeLabel(ctx, drawLayer, cx, cy - 3 * scale - 10, "Hilltop = 9.0", "var(--mv-svg-green)", "middle", 11.5);

      const z = Math.max(0, 9 - x * x - y * y);
      const gx = dist < 3 ? -2 * x : 0;
      const gy = dist < 3 ? -2 * y : 0;

      // Dashed horizontal slice line y = const
      ctx.shape(drawLayer, "line", {
        x1: cx - 3 * scale,
        y1: py(y),
        x2: cx + 3 * scale,
        y2: py(y),
        stroke: "var(--mv-svg-blue)",
        "stroke-width": 1.5,
        "stroke-dasharray": "4 4",
        "stroke-opacity": "0.65",
      });

      // Uphill gradient arrow
      if (dist >= 0.15 && dist < 3) {
        const step = Math.min(0.95, dist * 0.65) / dist;
        drawArrow(
          ctx,
          drawLayer,
          px(x),
          py(y),
          px(x - x * step),
          py(y - y * step),
          "var(--mv-svg-amber-stroke)",
          { width: 5, headSize: 13 },
        );
      }

      // Side profile inside the right panel
      const sx = (v) => panelX + panelW / 2 + v * 37;
      const sy = (zv) => panelY + panelH - 54 - zv * 21;

      ctx.shape(
        drawLayer,
        "text",
        {
          x: panelX + panelW / 2,
          y: panelY + 26,
          "text-anchor": "middle",
          "font-size": 13,
          "font-weight": 800,
          fill: "var(--mv-svg-muted)",
        },
        `Side slice · y = ${fmt(y, 1)}`,
      );

      const pts = [];
      for (let i = 0; i <= 48; i++) {
        const xv = -3 + (i * 6) / 48;
        pts.push([sx(xv), sy(Math.max(0, 9 - xv * xv - y * y))]);
      }
      ctx.shape(drawLayer, "polygon", {
        points: `${sx(-3).toFixed(1)},${sy(0).toFixed(1)} ${pts.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(" ")} ${sx(3).toFixed(1)},${sy(0).toFixed(1)}`,
        fill: "var(--mv-svg-green-fill)",
      });
      ctx.shape(drawLayer, "line", {
        x1: sx(-3),
        y1: sy(0),
        x2: sx(3),
        y2: sy(0),
        stroke: "var(--mv-svg-axis)",
        "stroke-width": 2,
      });
      ctx.shape(drawLayer, "polyline", {
        points: pts.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(" "),
        fill: "none",
        stroke: "var(--mv-svg-green)",
        "stroke-width": 3.5,
        "stroke-linecap": "round",
      });
      ctx.shape(drawLayer, "line", {
        x1: sx(x),
        y1: sy(0),
        x2: sx(x),
        y2: sy(z),
        stroke: "var(--mv-svg-amber-stroke)",
        "stroke-width": 2.2,
        "stroke-dasharray": "4 4",
      });
      ctx.shape(drawLayer, "circle", {
        cx: sx(x),
        cy: sy(z),
        r: 7,
        fill: "var(--mv-svg-coral)",
        stroke: "var(--mv-svg-panel)",
        "stroke-width": 2,
      });
      ctx.shape(
        drawLayer,
        "text",
        {
          x: panelX + panelW / 2,
          y: panelY + panelH - 18,
          "text-anchor": "middle",
          "font-size": 14,
          "font-weight": 800,
          fill: "var(--mv-svg-ink)",
        },
        `Height z = ${fmt(z, 2)} / 9.00`,
      );

      moveHandle(bug, px(x), py(y));

      const atTopCheck = dist < 0.15;
      if (atTopCheck && !celebrated) {
        celebrated = true;
        ctx.sfx.win();
      } else if (!atTopCheck) {
        celebrated = false;
      }

      if (atTopCheck) {
        ctx.status("🌟 You found the top! Height z = 9.00", "good");
      } else if (dist >= 3) {
        ctx.status("Flat meadow (z = 0)! Walk inward to climb.");
      } else {
        ctx.status(`Climbing! Height z = ${fmt(z, 2)} · Follow gold arrow`);
      }

      addReadout(ctx, [
        ["Position (x, y)", `(${fmt(x, 2)}, ${fmt(y, 2)})`, "var(--mv-svg-blue)"],
        ["Height z", fmt(z, 2), atTop ? "var(--mv-svg-green)" : "var(--mv-svg-amber)"],
        ["Gradient ∇z", `(${fmt(gx, 1)}, ${fmt(gy, 1)})`, "var(--mv-svg-amber)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("🏁 Jump to Top", () => {
        x = 0;
        y = 0;
        render();
      }, { className: "mv-btn-mint" }),
      ctx.btn("🎲 New Spot", () => {
        const ang = (Math.atan2(y, x) + 2.1) % (Math.PI * 2);
        x = 2.1 * Math.cos(ang);
        y = 2.1 * Math.sin(ang);
        ctx.sfx.whoosh();
        render();
      }, { className: "mv-btn-sky" }),
      ctx.btn("↺ Reset", () => {
        x = 1.9;
        y = 1.1;
        celebrated = false;
        ctx.sfx.pop();
        render();
      }, { className: "mv-btn-amber" }),
    ]);

    render();
  }

  // 2. 3-6: Cross-Section Slicer
  function mountCrossSectionSlicer(ctx) {
    const svg = ctx.svg("Slice plane across contour map with live 2D parabolic profile", "0 0 640 400");
    ctx.stage.append(svg);

    let axis = "y"; // "y" -> slice y = c; "x" -> slice x = c
    let shapeMode = "dome"; // "dome" (9 - x^2 - y^2) or "bowl" (x^2 + y^2)
    let cVal = 1.2;

    const cx = 176;
    const cy = 200;
    const scale = 42;
    const px = (v) => cx + v * scale;
    const py = (v) => cy - v * scale;

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const knifeHandle = ctx.handle(handleLayer, px(0), py(cVal), {
      color: "var(--mv-svg-coral)",
      r: 14,
      hitR: 26,
      label: "🔪",
      pulse: true,
      attrs: { "aria-label": "Drag slice plane" },
      onDrag: {
        onMove: (mx, my) => {
          const next = axis === "y" ? (cy - my) / scale : (mx - cx) / scale;
          const snapped = Math.round(clamp(next, -2.8, 2.8) * 10) / 10;
          if (snapped !== cVal) {
            cVal = snapped;
            ctx.sfx.pop();
            render();
          }
        },
      },
    });

    function evalZ(x, y) {
      if (shapeMode === "dome") return Math.max(0, 9 - x * x - y * y);
      return Math.min(9, x * x + y * y);
    }

    function render() {
      drawLayer.replaceChildren();

      // Contour circles
      const radii = [2.8, 2.3, 1.8, 1.3, 0.8];
      for (let i = 0; i < radii.length; i++) {
        const r = radii[i];
        const col = shapeMode === "dome" ? "var(--mv-svg-green)" : "var(--mv-svg-blue)";
        const fill = shapeMode === "dome" ? "var(--mv-svg-green-fill)" : "var(--mv-svg-blue-fill)";
        ctx.shape(drawLayer, "circle", {
          cx,
          cy,
          r: r * scale,
          fill,
          "fill-opacity": shapeMode === "dome" ? String(0.18 + i * 0.08) : String(0.45 - i * 0.07),
          stroke: col,
          "stroke-opacity": "0.55",
          "stroke-width": 1.5,
        });
      }

      drawGrid(ctx, drawLayer, { ox: cx, oy: cy, sx: scale, sy: scale, xMin: -3, xMax: 3, yMin: -3, yMax: 3 });

      // Slice line across contour map
      if (axis === "y") {
        ctx.shape(drawLayer, "line", {
          x1: cx - 3 * scale,
          y1: py(cVal),
          x2: cx + 3 * scale,
          y2: py(cVal),
          stroke: "var(--mv-svg-coral)",
          "stroke-width": 3.5,
        });
        moveHandle(knifeHandle, px(-2.2), py(cVal));
      } else {
        ctx.shape(drawLayer, "line", {
          x1: px(cVal),
          y1: cy - 3 * scale,
          x2: px(cVal),
          y2: cy + 3 * scale,
          stroke: "var(--mv-svg-coral)",
          "stroke-width": 3.5,
        });
        moveHandle(knifeHandle, px(cVal), py(2.2));
      }

      // Side profile panel on right
      const panelX = 344;
      const panelY = 44;
      const panelW = 272;
      const panelH = 312;
      drawSidePanel(ctx, drawLayer, panelX, panelY, panelW, panelH, `Slice: ${axis} = ${fmt(cVal, 1)}`);

      const sx = (v) => panelX + panelW / 2 + v * 37;
      const sy = (zv) => panelY + panelH - 54 - zv * 21;

      const pts = [];
      let peakOrFloor = shapeMode === "dome" ? 0 : 9;
      for (let i = 0; i <= 50; i++) {
        const t = -3 + (i * 6) / 50;
        const z = axis === "y" ? evalZ(t, cVal) : evalZ(cVal, t);
        if (shapeMode === "dome") peakOrFloor = Math.max(peakOrFloor, z);
        else peakOrFloor = Math.min(peakOrFloor, z);
        pts.push([sx(t), sy(z)]);
      }

      ctx.shape(drawLayer, "polygon", {
        points: `${sx(-3).toFixed(1)},${sy(0).toFixed(1)} ${pts.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(" ")} ${sx(3).toFixed(1)},${sy(0).toFixed(1)}`,
        fill: shapeMode === "dome" ? "var(--mv-svg-green-fill)" : "var(--mv-svg-blue-fill)",
      });
      ctx.shape(drawLayer, "line", {
        x1: sx(-3),
        y1: sy(0),
        x2: sx(3),
        y2: sy(0),
        stroke: "var(--mv-svg-axis)",
        "stroke-width": 2,
      });
      ctx.shape(drawLayer, "polyline", {
        points: pts.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(" "),
        fill: "none",
        stroke: "var(--mv-svg-coral)",
        "stroke-width": 3.5,
        "stroke-linecap": "round",
      });

      const extremumVal = shapeMode === "dome" ? Math.max(0, 9 - cVal * cVal) : Math.min(9, cVal * cVal);
      ctx.shape(drawLayer, "circle", {
        cx: sx(0),
        cy: sy(extremumVal),
        r: 6,
        fill: "var(--mv-svg-amber-stroke)",
        stroke: "var(--mv-svg-panel)",
        "stroke-width": 2,
      });

      const varLabel = axis === "y" ? "x" : "y";
      placeLabel(
        ctx,
        drawLayer,
        panelX + panelW / 2,
        panelY + panelH - 18,
        `${shapeMode === "dome" ? "Peak" : "Floor"} along ${varLabel}: z = ${fmt(extremumVal, 2)}`,
        "var(--mv-svg-ink)",
        "middle",
        13,
      );

      ctx.status(`Slice ${axis} = ${fmt(cVal, 1)} · ${shapeMode === "dome" ? "Peak" : "Floor"} z = ${fmt(extremumVal, 2)}`);
      addReadout(ctx, [
        ["Slice Plane", `${axis} = ${fmt(cVal, 1)}`, "var(--mv-svg-coral)"],
        ["Surface", shapeMode === "dome" ? "9 − x² − y²" : "x² + y²"],
        [shapeMode === "dome" ? "Slice Peak" : "Slice Floor", fmt(extremumVal, 2), "var(--mv-svg-green)"],
      ]);
    }

    const axisChips = ctx.chipGroup(
      [
        ["y", "🔪 Slice y = c"],
        ["x", "🔪 Slice x = c"],
      ],
      axis,
      (v) => {
        axis = v;
        render();
      },
    );
    const shapeChips = ctx.chipGroup(
      [
        ["dome", "⛰️ Hill Dome"],
        ["bowl", "🥣 Bowl Valley"],
      ],
      shapeMode,
      (v) => {
        shapeMode = v;
        render();
      },
    );
    ctx.controls.append(axisChips, shapeChips);
    ctrlRow(ctx, [
      ctx.btn("🎯 Center c = 0", () => {
        cVal = 0;
        ctx.sfx.chime();
        render();
      }, { className: "mv-btn-mint" }),
      ctx.btn("↺ Reset", () => {
        axis = "y";
        shapeMode = "dome";
        cVal = 1.2;
        axisChips.setValue("y");
        shapeChips.setValue("dome");
        ctx.sfx.pop();
        render();
      }, { className: "mv-btn-sky" }),
    ]);

    render();
  }

  // 3. 7-12: Gradient Raindrop Flow
  function mountGradientRaindropFlow(ctx) {
    const svg = ctx.svg("Two-peak contour terrain with steepest gradient raindrop paths", "0 0 640 400");
    ctx.stage.append(svg);

    let flowMode = "descent"; // "descent" (-grad) or "ascent" (+grad)
    let drops = [];
    let probe = [0.2, 1.4];
    let animId = null;

    const ox = 205;
    const oy = 200;
    const sc = 48;
    const px = (x) => ox + x * sc;
    const py = (y) => oy - y * sc;

    function terrain(x, y) {
      const p1 = 4.2 * Math.exp(-((x + 1.05) ** 2 + (y - 0.5) ** 2) / 1.35);
      const p2 = 3.1 * Math.exp(-((x - 1.15) ** 2 + (y + 0.55) ** 2) / 1.2);
      return p1 + p2;
    }

    function grad(x, y) {
      const e1 = 4.2 * Math.exp(-((x + 1.05) ** 2 + (y - 0.5) ** 2) / 1.35);
      const e2 = 3.1 * Math.exp(-((x - 1.15) ** 2 + (y + 0.55) ** 2) / 1.2);
      const fx = (-2 * (x + 1.05) / 1.35) * e1 + (-2 * (x - 1.15) / 1.2) * e2;
      const fy = (-2 * (y - 0.5) / 1.35) * e1 + (-2 * (y + 0.55) / 1.2) * e2;
      return [fx, fy];
    }

    function tracePath(x0, y0, mode) {
      const pts = [[x0, y0]];
      let cx = x0;
      let cy = y0;
      const sign = mode === "ascent" ? 1 : -1;
      for (let step = 0; step < 52; step++) {
        const [gx, gy] = grad(cx, cy);
        const mag = Math.hypot(gx, gy);
        if (mag < 0.04) break;
        const dt = 0.085;
        const nx = clamp(cx + sign * (gx / mag) * dt * Math.min(1.5, mag), -3.2, 3.2);
        const ny = clamp(cy + sign * (gy / mag) * dt * Math.min(1.5, mag), -3.0, 3.0);
        if (Math.hypot(nx - cx, ny - cy) < 0.005) break;
        cx = nx;
        cy = ny;
        pts.push([cx, cy]);
        if (Math.abs(cx) >= 3.18 || Math.abs(cy) >= 2.98) break;
      }
      return pts;
    }

    const hitLayer = ctx.shape(svg, "g", {});
    const mapHit = ctx.shape(hitLayer, "rect", {
      x: 10,
      y: 10,
      width: 372,
      height: 380,
      fill: "transparent",
    });
    const bgLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const flowLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    // Pre-draw true 2D marching-squares level curves of terrain(x, y)
    function drawContours() {
      bgLayer.replaceChildren();
      drawGrid(ctx, bgLayer, { ox, oy, sx: sc, sy: sc, xMin: -3, xMax: 3, yMin: -3, yMax: 3 });

      const N = 44;
      const xMin = -3, xMax = 3, yMin = -3, yMax = 3;
      const dx = (xMax - xMin) / N;
      const dy = (yMax - yMin) / N;
      const grid = Array.from({ length: N + 1 }, (_, i) => {
        const xv = xMin + i * dx;
        return Array.from({ length: N + 1 }, (_, j) => terrain(xv, yMin + j * dy));
      });

      const levels = [0.6, 1.2, 1.8, 2.4, 3.0, 3.6, 4.1];
      const interp = (a, b, va, vb, L) => {
        const d = vb - va;
        if (Math.abs(d) < 1e-9) return (a + b) * 0.5;
        return a + ((L - va) / d) * (b - a);
      };

      for (let li = 0; li < levels.length; li++) {
        const L = levels[li];
        let dPath = "";
        for (let i = 0; i < N; i++) {
          const x0 = xMin + i * dx;
          const x1 = x0 + dx;
          for (let j = 0; j < N; j++) {
            const y0 = yMin + j * dy;
            const y1 = y0 + dy;
            const v00 = grid[i][j];
            const v10 = grid[i + 1][j];
            const v11 = grid[i + 1][j + 1];
            const v01 = grid[i][j + 1];
            const b0 = v00 >= L ? 1 : 0;
            const b1 = v10 >= L ? 2 : 0;
            const b2 = v11 >= L ? 4 : 0;
            const b3 = v01 >= L ? 8 : 0;
            const code = b0 | b1 | b2 | b3;
            if (code === 0 || code === 15) continue;

            // Edge crossings: 0=bottom(00-10), 1=right(10-11), 2=top(11-01), 3=left(01-00)
            const pt = (edge) => {
              if (edge === 0) return [px(interp(x0, x1, v00, v10, L)), py(y0)];
              if (edge === 1) return [px(x1), py(interp(y0, y1, v10, v11, L))];
              if (edge === 2) return [px(interp(x0, x1, v01, v11, L)), py(y1)];
              return [px(x0), py(interp(y0, y1, v00, v01, L))];
            };

            let pairs = [];
            if (code === 1 || code === 14) pairs = [[3, 0]];
            else if (code === 2 || code === 13) pairs = [[0, 1]];
            else if (code === 3 || code === 12) pairs = [[3, 1]];
            else if (code === 4 || code === 11) pairs = [[1, 2]];
            else if (code === 6 || code === 9) pairs = [[0, 2]];
            else if (code === 7 || code === 8) pairs = [[2, 3]];
            else if (code === 5) {
              const vc = terrain(x0 + dx * 0.5, y0 + dy * 0.5);
              pairs = vc >= L ? [[3, 2], [0, 1]] : [[3, 0], [1, 2]];
            } else if (code === 10) {
              const vc = terrain(x0 + dx * 0.5, y0 + dy * 0.5);
              pairs = vc >= L ? [[3, 0], [1, 2]] : [[3, 2], [0, 1]];
            }

            for (const [eA, eB] of pairs) {
              const [ax, ay] = pt(eA);
              const [bx, by] = pt(eB);
              dPath += `M${ax.toFixed(1)},${ay.toFixed(1)}L${bx.toFixed(1)},${by.toFixed(1)}`;
            }
          }
        }
        if (dPath) {
          ctx.shape(bgLayer, "path", {
            d: dPath,
            fill: "none",
            stroke: li >= 4 ? "var(--mv-svg-green)" : "var(--mv-svg-blue)",
            "stroke-opacity": String(0.45 + li * 0.07),
            "stroke-width": li % 2 === 0 ? 1.8 : 1.3,
            "stroke-linecap": "round",
          });
        }
      }

      // High-contrast Peak labels with panel backdrop pills
      for (const [lx, ly, lbl, col] of [
        [px(-1.05), py(0.5) - 8, "⛰️ Peak A (4.2)", "var(--mv-mint-ink)"],
        [px(1.15), py(-0.55) + 18, "⛰️ Peak B (3.1)", "var(--mv-sky-ink)"],
      ]) {
        ctx.shape(bgLayer, "rect", {
          x: lx - 48,
          y: ly - 12,
          width: 96,
          height: 17,
          rx: 8,
          fill: "var(--mv-svg-panel)",
          "fill-opacity": "0.88",
        });
        placeLabel(ctx, bgLayer, lx, ly, lbl, col, "middle", 11);
      }

      // Right info gauge panel
      drawSidePanel(ctx, bgLayer, 392, 42, 224, 316, "Steepest Path Gauge");
    }

    const probeHandle = ctx.handle(handleLayer, px(probe[0]), py(probe[1]), {
      color: "var(--mv-svg-blue)",
      r: 14,
      hitR: 26,
      label: "💧",
      pulse: true,
      attrs: { "aria-label": "Drag raindrop probe" },
      onDrag: {
        onMove: (mx, my) => {
          probe = [clamp((mx - ox) / sc, -3, 3), clamp((oy - my) / sc, -2.8, 2.8)];
          render();
        },
        onEnd: () => {
          releaseDrop(probe[0], probe[1]);
        },
      },
    });

    function releaseDrop(x0, y0) {
      const path = tracePath(x0, y0, flowMode);
      drops.push({ path, progress: 1 });
      if (drops.length > 8) drops.shift();
      ctx.sfx.tone(flowMode === "ascent" ? 560 : 340, 0.09);
      startAnim();
    }

    function startAnim() {
      if (animId) return;
      const tick = () => {
        let moving = false;
        for (const d of drops) {
          if (d.progress < d.path.length) {
            d.progress = Math.min(d.path.length, d.progress + 1.4);
            moving = true;
          }
        }
        render();
        if (moving) animId = requestAnimationFrame(tick);
        else animId = null;
      };
      animId = requestAnimationFrame(tick);
    }

    ctx.onCleanup(() => {
      if (animId) cancelAnimationFrame(animId);
    });

    ctx.drag(mapHit, {
      onStart: (mx, my) => {
        const x0 = clamp((mx - ox) / sc, -3, 3);
        const y0 = clamp((oy - my) / sc, -2.8, 2.8);
        probe = [x0, y0];
        releaseDrop(x0, y0);
      },
      onMove: (mx, my) => {
        probe = [clamp((mx - ox) / sc, -3, 3), clamp((oy - my) / sc, -2.8, 2.8)];
        render();
      },
      onEnd: () => {
        releaseDrop(probe[0], probe[1]);
      },
    });

    function render() {
      flowLayer.replaceChildren();
      const preview = tracePath(probe[0], probe[1], flowMode);
      if (preview.length > 1) {
        ctx.shape(flowLayer, "polyline", {
          points: preview.map(([x, y]) => `${px(x).toFixed(1)},${py(y).toFixed(1)}`).join(" "),
          fill: "none",
          stroke: flowMode === "ascent" ? "var(--mv-svg-amber-stroke)" : "var(--mv-svg-blue)",
          "stroke-width": 2.5,
          "stroke-dasharray": "5 4",
        });
      }

      for (const d of drops) {
        const idx = Math.max(1, Math.min(d.path.length, Math.floor(d.progress)));
        const sub = d.path.slice(0, idx);
        if (sub.length > 1) {
          ctx.shape(flowLayer, "polyline", {
            points: sub.map(([x, y]) => `${px(x).toFixed(1)},${py(y).toFixed(1)}`).join(" "),
            fill: "none",
            stroke: flowMode === "ascent" ? "var(--mv-svg-amber-stroke)" : "var(--mv-svg-blue)",
            "stroke-width": 3,
            "stroke-linecap": "round",
          });
        }
        const tip = sub[sub.length - 1];
        ctx.shape(flowLayer, "circle", {
          cx: px(tip[0]),
          cy: py(tip[1]),
          r: 5.5,
          fill: flowMode === "ascent" ? "var(--mv-svg-amber-stroke)" : "var(--mv-svg-blue)",
          stroke: "var(--mv-svg-panel)",
          "stroke-width": 1.8,
        });
      }

      const [gx, gy] = grad(probe[0], probe[1]);
      const mag = Math.hypot(gx, gy);
      const z = terrain(probe[0], probe[1]);
      const sign = flowMode === "ascent" ? 1 : -1;
      if (mag > 0.05) {
        const scaleArr = Math.min(0.95, mag * 0.45) / mag;
        drawArrow(
          ctx,
          flowLayer,
          px(probe[0]),
          py(probe[1]),
          px(probe[0] + sign * gx * scaleArr),
          py(probe[1] + sign * gy * scaleArr),
          flowMode === "ascent" ? "var(--mv-svg-amber-stroke)" : "var(--mv-svg-coral)",
          { width: 4, headSize: 11 },
        );
      }

      // Draw elevation profile along preview path in right panel
      const pX = 416;
      const pW = 176;
      const pBaseY = 300;
      const zPts = preview.map(([x, y], i) => {
        const tx = pX + (i / Math.max(1, preview.length - 1)) * pW;
        const ty = pBaseY - terrain(x, y) * 38;
        return [tx, ty];
      });
      ctx.shape(flowLayer, "line", {
        x1: pX,
        y1: pBaseY,
        x2: pX + pW,
        y2: pBaseY,
        stroke: "var(--mv-svg-axis)",
        "stroke-width": 1.8,
      });
      if (zPts.length > 1) {
        ctx.shape(flowLayer, "polyline", {
          points: zPts.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(" "),
          fill: "none",
          stroke: flowMode === "ascent" ? "var(--mv-svg-amber-stroke)" : "var(--mv-svg-blue)",
          "stroke-width": 3,
          "stroke-linecap": "round",
        });
      }
      placeLabel(
        ctx,
        flowLayer,
        504,
        106,
        flowMode === "ascent" ? "Climbing +∇f uphill" : "Flowing −∇f downhill",
        flowMode === "ascent" ? "var(--mv-svg-amber)" : "var(--mv-svg-blue)",
        "middle",
        12,
      );
      placeLabel(ctx, flowLayer, 504, 330, `|∇f| = ${fmt(mag, 2)} · z = ${fmt(z, 2)}`, "var(--mv-svg-ink)", "middle", 12);

      moveHandle(probeHandle, px(probe[0]), py(probe[1]));

      ctx.status(`${flowMode === "ascent" ? "Climbing +∇f" : "Flowing −∇f"} · Slope |∇f| = ${fmt(mag, 2)}`);
      addReadout(ctx, [
        ["Drop (x, y)", `(${fmt(probe[0], 2)}, ${fmt(probe[1], 2)})`],
        ["Height z", fmt(z, 2), "var(--mv-svg-green)"],
        ["Steepness |∇f|", fmt(mag, 2), "var(--mv-svg-amber)"],
      ]);
    }

    drawContours();
    const modeChips = ctx.chipGroup(
      [
        ["descent", "💧 Roll Down (−∇f)"],
        ["ascent", "🎈 Float Up (+∇f)"],
      ],
      flowMode,
      (v) => {
        flowMode = v;
        drops = [];
        releaseDrop(probe[0], probe[1]);
      },
    );
    ctx.controls.append(modeChips);
    ctrlRow(ctx, [
      ctx.btn("🌧️ Rain Shower", () => {
        drops = [];
        const seeds = [
          [-1.5, 1.1],
          [-0.4, 0.9],
          [0.1, -0.1],
          [1.6, -1.2],
          [0.6, 0.2],
        ];
        seeds.forEach(([sx0, sy0]) => drops.push({ path: tracePath(sx0, sy0, flowMode), progress: 1 }));
        ctx.sfx.chime();
        startAnim();
      }, { className: "mv-btn-sky" }),
      ctx.btn("↺ Clear", () => {
        drops = [];
        probe = [0.2, 1.4];
        ctx.sfx.pop();
        render();
      }, { className: "mv-btn-mint" }),
    ]);

    releaseDrop(probe[0], probe[1]);
  }

  // 4. 7-12: Saddle Mountain Pass (z = x^2 - y^2)
  function mountSaddlePassExplorer(ctx) {
    const svg = ctx.svg("Saddle surface contour map with simultaneous x and y slices", "0 0 640 400");
    ctx.stage.append(svg);

    let x = 0.0;
    let y = 0.0;
    let wasSaddle = true;

    const ox = 176;
    const cy = 200;
    const sc = 56;
    const px = (v) => ox + v * sc;
    const py = (v) => cy - v * sc;

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const hiker = ctx.handle(handleLayer, px(x), py(y), {
      color: "var(--mv-svg-coral)",
      r: 14,
      hitR: 26,
      label: "🐴",
      pulse: true,
      attrs: { "aria-label": "Drag hiker across saddle pass" },
      onDrag: {
        onMove: (mx, my) => {
          x = clamp((mx - ox) / sc, -2.2, 2.2);
          y = clamp((cy - my) / sc, -2.2, 2.2);
          render();
        },
      },
    });

    function hyperbolaPath(cVal) {
      // x^2 - y^2 = cVal
      const segs = [];
      if (Math.abs(cVal) < 1e-6) return [];
      const a = Math.sqrt(Math.abs(cVal));
      for (const sgn of [-1, 1]) {
        const pts = [];
        for (let i = -24; i <= 24; i++) {
          const t = (i / 24) * 2.1;
          if (cVal > 0) {
            const xv = sgn * Math.sqrt(a * a + t * t);
            const yv = t;
            if (Math.abs(xv) <= 2.4 && Math.abs(yv) <= 2.4) pts.push([px(xv), py(yv)]);
          } else {
            const xv = t;
            const yv = sgn * Math.sqrt(a * a + t * t);
            if (Math.abs(xv) <= 2.4 && Math.abs(yv) <= 2.4) pts.push([px(xv), py(yv)]);
          }
        }
        if (pts.length > 1) segs.push(pts);
      }
      return segs;
    }

    function render() {
      drawLayer.replaceChildren();
      drawGrid(ctx, drawLayer, { ox, oy: cy, sx: sc, sy: sc, xMin: -2, xMax: 2, yMin: -2, yMax: 2 });

      // Asymptotes y = x and y = -x (z = 0)
      ctx.shape(drawLayer, "line", {
        x1: px(-2.3),
        y1: py(-2.3),
        x2: px(2.3),
        y2: py(2.3),
        stroke: "var(--mv-svg-muted)",
        "stroke-width": 1.6,
        "stroke-dasharray": "5 4",
      });
      ctx.shape(drawLayer, "line", {
        x1: px(-2.3),
        y1: py(2.3),
        x2: px(2.3),
        y2: py(-2.3),
        stroke: "var(--mv-svg-muted)",
        "stroke-width": 1.6,
        "stroke-dasharray": "5 4",
      });

      for (const c of [-3, -1.5, -0.5, 0.5, 1.5, 3]) {
        const segs = hyperbolaPath(c);
        const col = c > 0 ? "var(--mv-svg-green)" : "var(--mv-svg-blue)";
        for (const pts of segs) {
          ctx.shape(drawLayer, "polyline", {
            points: pts.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(" "),
            fill: "none",
            stroke: col,
            "stroke-width": 1.8,
            "stroke-opacity": "0.65",
          });
        }
      }

      // Crosshairs through hiker
      ctx.shape(drawLayer, "line", {
        x1: px(-2.3),
        y1: py(y),
        x2: px(2.3),
        y2: py(y),
        stroke: "var(--mv-svg-green)",
        "stroke-width": 2,
        "stroke-opacity": "0.6",
      });
      ctx.shape(drawLayer, "line", {
        x1: px(x),
        y1: py(-2.3),
        x2: px(x),
        y2: py(2.3),
        stroke: "var(--mv-svg-blue)",
        "stroke-width": 2,
        "stroke-opacity": "0.6",
      });

      const z = x * x - y * y;
      const atSaddle = Math.hypot(x, y) < 0.14;
      if (atSaddle && !wasSaddle) ctx.sfx.chime();
      wasSaddle = atSaddle;

      // Two simultaneous slice panels on the right
      const pX = 344;
      const pW = 272;

      // Top: x-slice (z = x^2 - y0^2)
      drawSidePanel(ctx, drawLayer, pX, 26, pW, 166, `East–West x-slice · y = ${fmt(y, 1)} (U-valley)`);
      const sx1 = (v) => pX + pW / 2 + v * 46;
      const sy1 = (zv) => 118 - zv * 11;
      const xPts = [];
      for (let i = -24; i <= 24; i++) {
        const xv = (i / 24) * 2.2;
        xPts.push([sx1(xv), sy1(clamp(xv * xv - y * y, -5, 5))]);
      }
      ctx.shape(drawLayer, "line", { x1: sx1(-2.2), y1: sy1(0), x2: sx1(2.2), y2: sy1(0), stroke: "var(--mv-svg-axis)", "stroke-width": 1.4 });
      ctx.shape(drawLayer, "polyline", {
        points: xPts.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(" "),
        fill: "none",
        stroke: "var(--mv-svg-green)",
        "stroke-width": 3,
      });
      ctx.shape(drawLayer, "circle", { cx: sx1(x), cy: sy1(clamp(z, -5, 5)), r: 5.5, fill: "var(--mv-svg-coral)" });

      // Bottom: y-slice (z = x0^2 - y^2)
      drawSidePanel(ctx, drawLayer, pX, 206, pW, 166, `North–South y-slice · x = ${fmt(x, 1)} (Arch)`);
      const sy2 = (zv) => 298 - zv * 11;
      const yPts = [];
      for (let i = -24; i <= 24; i++) {
        const yv = (i / 24) * 2.2;
        yPts.push([sx1(yv), sy2(clamp(x * x - yv * yv, -5, 5))]);
      }
      ctx.shape(drawLayer, "line", { x1: sx1(-2.2), y1: sy2(0), x2: sx1(2.2), y2: sy2(0), stroke: "var(--mv-svg-axis)", "stroke-width": 1.4 });
      ctx.shape(drawLayer, "polyline", {
        points: yPts.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(" "),
        fill: "none",
        stroke: "var(--mv-svg-blue)",
        "stroke-width": 3,
      });
      ctx.shape(drawLayer, "circle", { cx: sx1(y), cy: sy2(clamp(z, -5, 5)), r: 5.5, fill: "var(--mv-svg-coral)" });

      moveHandle(hiker, px(x), py(y));

      ctx.status(
        atSaddle ? "At Saddle (0,0): bottom in x, top in y!" : `z = ${fmt(z, 2)} · ∂z/∂x=${fmt(2 * x, 1)}, ∂z/∂y=${fmt(-2 * y, 1)}`,
        atSaddle ? "good" : "",
      );
      addReadout(ctx, [
        ["Height z = x²−y²", fmt(z, 2)],
        ["x-slope (2x)", fmt(2 * x, 2), "var(--mv-svg-green)"],
        ["y-slope (−2y)", fmt(-2 * y, 2), "var(--mv-svg-blue)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("🐴 Saddle (0,0)", () => {
        x = 0;
        y = 0;
        ctx.sfx.chime();
        render();
      }, { className: "mv-btn-mint" }),
      ctx.btn("⛰️ Ridge (1.5,0)", () => {
        x = 1.5;
        y = 0;
        ctx.sfx.pop();
        render();
      }, { className: "mv-btn-amber" }),
      ctx.btn("🌊 Dip (0,1.5)", () => {
        x = 0;
        y = 1.5;
        ctx.sfx.pop();
        render();
      }, { className: "mv-btn-sky" }),
    ]);

    render();
  }

  // 5. HS: Partial Slopes ∂f/∂x & ∂f/∂y
  function mountPartialSlopesXY(ctx) {
    const svg = ctx.svg("Contour map with East ∂f/∂x and North ∂f/∂y tangent sticks", "0 0 640 400");
    ctx.stage.append(svg);

    let surface = "dome";
    let x = 1.0;
    let y = -0.8;

    const ox = 176;
    const cy = 200;
    const sc = 48;
    const px = (v) => ox + v * sc;
    const py = (v) => cy - v * sc;

    function evalF(xv, yv) {
      if (surface === "dome") return 4 - 0.35 * (xv * xv + yv * yv);
      if (surface === "wave") return 2 + 1.4 * Math.sin(xv) * Math.cos(yv);
      return 1.2 + 0.35 * xv * xv + 0.25 * yv * yv + 0.4 * xv - 0.3 * yv;
    }

    function partials(xv, yv) {
      if (surface === "dome") return [-0.7 * xv, -0.7 * yv];
      if (surface === "wave") return [1.4 * Math.cos(xv) * Math.cos(yv), -1.4 * Math.sin(xv) * Math.sin(yv)];
      return [0.7 * xv + 0.4, 0.5 * yv - 0.3];
    }

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const probe = ctx.handle(handleLayer, px(x), py(y), {
      color: "var(--mv-svg-coral)",
      r: 14,
      hitR: 26,
      label: "🧭",
      pulse: true,
      attrs: { "aria-label": "Drag point to measure partial derivatives" },
      onDrag: {
        onMove: (mx, my) => {
          x = clamp((mx - ox) / sc, -2.4, 2.4);
          y = clamp((cy - my) / sc, -2.4, 2.4);
          render();
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      drawGrid(ctx, drawLayer, { ox, oy: cy, sx: sc, sy: sc, xMin: -2, xMax: 2, yMin: -2, yMax: 2 });

      // Contour visuals tailored per surface
      if (surface === "dome" || surface === "bowl") {
        const cx0 = surface === "dome" ? 0 : -0.4 / 0.7;
        const cy0 = surface === "dome" ? 0 : 0.3 / 0.5;
        [0.6, 1.2, 1.8, 2.4].forEach((r, idx) => {
          ctx.shape(drawLayer, "ellipse", {
            cx: px(cx0),
            cy: py(cy0),
            rx: r * sc,
            ry: r * sc * (surface === "dome" ? 1 : 1.15),
            fill: "var(--mv-svg-green-fill)",
            "fill-opacity": String(0.16 - idx * 0.03),
            stroke: "var(--mv-svg-green)",
            "stroke-opacity": "0.55",
            "stroke-width": 1.4,
          });
        });
      } else {
        for (const [cx0, cy0, col] of [
          [Math.PI / 2, 0, "var(--mv-svg-green)"],
          [-Math.PI / 2, 0, "var(--mv-svg-blue)"],
        ]) {
          [0.5, 1.0].forEach((r) => {
            ctx.shape(drawLayer, "circle", {
              cx: px(cx0),
              cy: py(cy0),
              r: r * sc,
              fill: "none",
              stroke: col,
              "stroke-opacity": "0.55",
              "stroke-width": 1.5,
            });
          });
        }
      }

      // East (+x) and North (+y) slice lines
      ctx.shape(drawLayer, "line", { x1: px(-2.4), y1: py(y), x2: px(2.4), y2: py(y), stroke: "var(--mv-svg-amber-stroke)", "stroke-width": 2, "stroke-dasharray": "5 4" });
      ctx.shape(drawLayer, "line", { x1: px(x), y1: py(-2.4), x2: px(x), y2: py(2.4), stroke: "var(--mv-svg-blue)", "stroke-width": 2, "stroke-dasharray": "5 4" });

      const f0 = evalF(x, y);
      const [fx, fy] = partials(x, y);

      // Right dual slice & tangent panels
      const pX = 344;
      const pW = 272;
      drawSidePanel(ctx, drawLayer, pX, 26, pW, 166, `East Slice (y fixed) · ∂f/∂x = ${fmt(fx, 2)}`);
      const sx1 = (v) => pX + pW / 2 + v * 46;
      const sy1 = (zv) => 154 - clamp(zv, -1, 5) * 20;
      const xPts = [];
      for (let i = -24; i <= 24; i++) {
        const xv = (i / 24) * 2.4;
        xPts.push([sx1(xv), sy1(evalF(xv, y))]);
      }
      ctx.shape(drawLayer, "polyline", { points: xPts.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(" "), fill: "none", stroke: "var(--mv-svg-green)", "stroke-width": 2.5 });
      // Tangent stick for ∂f/∂x
      ctx.shape(drawLayer, "line", {
        x1: sx1(x - 0.8),
        y1: sy1(f0 - 0.8 * fx),
        x2: sx1(x + 0.8),
        y2: sy1(f0 + 0.8 * fx),
        stroke: "var(--mv-svg-amber-stroke)",
        "stroke-width": 3.5,
        "stroke-linecap": "round",
      });
      ctx.shape(drawLayer, "circle", { cx: sx1(x), cy: sy1(f0), r: 5.5, fill: "var(--mv-svg-coral)" });

      drawSidePanel(ctx, drawLayer, pX, 206, pW, 166, `North Slice (x fixed) · ∂f/∂y = ${fmt(fy, 2)}`);
      const sy2 = (zv) => 334 - clamp(zv, -1, 5) * 20;
      const yPts = [];
      for (let i = -24; i <= 24; i++) {
        const yv = (i / 24) * 2.4;
        yPts.push([sx1(yv), sy2(evalF(x, yv))]);
      }
      ctx.shape(drawLayer, "polyline", { points: yPts.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(" "), fill: "none", stroke: "var(--mv-svg-green)", "stroke-width": 2.5 });
      ctx.shape(drawLayer, "line", {
        x1: sx1(y - 0.8),
        y1: sy2(f0 - 0.8 * fy),
        x2: sx1(y + 0.8),
        y2: sy2(f0 + 0.8 * fy),
        stroke: "var(--mv-svg-blue)",
        "stroke-width": 3.5,
        "stroke-linecap": "round",
      });
      ctx.shape(drawLayer, "circle", { cx: sx1(y), cy: sy2(f0), r: 5.5, fill: "var(--mv-svg-coral)" });

      moveHandle(probe, px(x), py(y));

      ctx.status(`∂f/∂x = ${fmt(fx, 2)} (East) · ∂f/∂y = ${fmt(fy, 2)} (North)`);
      addReadout(ctx, [
        ["Point (x, y)", `(${fmt(x, 2)}, ${fmt(y, 2)})`],
        ["East ∂f/∂x", fmt(fx, 2), "var(--mv-svg-amber)"],
        ["North ∂f/∂y", fmt(fy, 2), "var(--mv-svg-blue)"],
        ["Height f", fmt(f0, 2)],
      ]);
    }

    const surfChips = ctx.chipGroup(
      [
        ["dome", "⛰️ Dome"],
        ["wave", "🌊 Wave"],
        ["bowl", "🥣 Tilted Bowl"],
      ],
      surface,
      (v) => {
        surface = v;
        render();
      },
    );
    ctx.controls.append(surfChips);
    ctrlRow(ctx, [
      ctx.btn("⚖️ Zero East Slope", () => {
        x = surface === "wave" ? 0 : surface === "dome" ? 0 : -0.4 / 0.7;
        ctx.sfx.chime();
        render();
      }, { className: "mv-btn-amber" }),
      ctx.btn("↺ Reset", () => {
        x = 1.0;
        y = -0.8;
        surface = "dome";
        surfChips.setValue("dome");
        ctx.sfx.pop();
        render();
      }, { className: "mv-btn-mint" }),
    ]);

    render();
  }

  // 6. HS: Directional Derivative Compass
  function mountDirectionalDerivativeCompass(ctx) {
    const svg = ctx.svg("Unit direction compass u rotating around point on contour map", "0 0 640 400");
    ctx.stage.append(svg);

    let x0 = -1.2;
    let y0 = -0.9;
    let theta = 0.55; // radians

    const ox = 176;
    const cy = 200;
    const sc = 48;
    const px = (v) => ox + v * sc;
    const py = (v) => cy - v * sc;

    // f(x, y) = 4.5 - 0.35x^2 - 0.25y^2
    const evalF = (x, y) => 4.5 - 0.35 * x * x - 0.25 * y * y;
    const gradF = (x, y) => [-0.7 * x, -0.5 * y];

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const compassR = 1.35; // visual radius of compass ring in world units
    const uHandle = ctx.handle(handleLayer, px(x0 + compassR * Math.cos(theta)), py(y0 + compassR * Math.sin(theta)), {
      color: "var(--mv-svg-coral)",
      r: 14,
      hitR: 26,
      label: "🏹",
      pulse: true,
      attrs: { "aria-label": "Drag unit direction compass u" },
      onDrag: {
        onMove: (mx, my) => {
          const dx = (mx - px(x0)) / sc;
          const dy = (py(y0) - my) / sc;
          if (Math.hypot(dx, dy) > 0.08) {
            theta = Math.atan2(dy, dx);
            render();
          }
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      drawGrid(ctx, drawLayer, { ox, oy: cy, sx: sc, sy: sc, xMin: -2, xMax: 2, yMin: -2, yMax: 2 });

      // Elliptical contours of f(x,y)
      [0.6, 1.2, 1.8, 2.4].forEach((r, idx) => {
        ctx.shape(drawLayer, "ellipse", {
          cx: ox,
          cy,
          rx: r * sc,
          ry: r * sc * Math.sqrt(0.35 / 0.25),
          fill: "var(--mv-svg-green-fill)",
          "fill-opacity": String(0.18 - idx * 0.03),
          stroke: "var(--mv-svg-green)",
          "stroke-opacity": "0.5",
          "stroke-width": 1.4,
        });
      });

      const [gx, gy] = gradF(x0, y0);
      const gMag = Math.hypot(gx, gy);
      const ux = Math.cos(theta);
      const uy = Math.sin(theta);
      const du = gx * ux + gy * uy;
      const deg = ((theta * 180) / Math.PI + 360) % 360;

      // Compass ring around (x0, y0)
      ctx.shape(drawLayer, "circle", {
        cx: px(x0),
        cy: py(y0),
        r: compassR * sc,
        fill: "none",
        stroke: "var(--mv-svg-muted)",
        "stroke-width": 1.5,
        "stroke-dasharray": "4 4",
      });

      // Contour tangent line (perpendicular to grad)
      if (gMag > 0.05) {
        const tx = -gy / gMag;
        const ty = gx / gMag;
        ctx.shape(drawLayer, "line", {
          x1: px(x0 - 1.5 * tx),
          y1: py(y0 - 1.5 * ty),
          x2: px(x0 + 1.5 * tx),
          y2: py(y0 + 1.5 * ty),
          stroke: "var(--mv-svg-violet)",
          "stroke-width": 2,
          "stroke-dasharray": "6 4",
        });
      }

      // Gradient vector ∇f — place label inward/beside shaft away from u handle
      drawArrow(ctx, drawLayer, px(x0), py(y0), px(x0 + gx), py(y0 + gy), "var(--mv-svg-amber-stroke)", { width: 4.5 });
      if (gMag > 0.08) {
        const gAng = Math.atan2(gy, gx);
        let dAng = theta - gAng;
        while (dAng > Math.PI) dAng -= 2 * Math.PI;
        while (dAng < -Math.PI) dAng += 2 * Math.PI;
        const side = dAng >= 0 ? -1 : 1;
        const perpX = (-gy / gMag) * side;
        const perpY = (gx / gMag) * side;
        placeLabel(
          ctx,
          drawLayer,
          px(x0 + 0.56 * gx) + perpX * 15,
          py(y0 + 0.56 * gy) - perpY * 15 + 4,
          "∇f",
          "var(--mv-svg-amber)",
          "middle",
          12,
        );
      }

      // Unit direction vector u
      drawArrow(ctx, drawLayer, px(x0), py(y0), px(x0 + compassR * ux), py(y0 + compassR * uy), "var(--mv-svg-coral)", { width: 4 });
      ctx.shape(drawLayer, "circle", { cx: px(x0), cy: py(y0), r: 5, fill: "var(--mv-svg-ink)" });

      // Right panel: directional slice g(s) = f(x0 + s*u) + D_u f meter
      const pX = 344;
      const pY = 38;
      const pW = 272;
      const pH = 324;
      drawSidePanel(ctx, drawLayer, pX, pY, pW, pH, `Directional Slice · D_u f = ${fmt(du, 2)}`);

      const sx = (s) => pX + pW / 2 + s * 46;
      const sy = (zv) => 225 - zv * 28;
      const f0 = evalF(x0, y0);
      const pts = [];
      for (let i = -24; i <= 24; i++) {
        const s = (i / 24) * 2.1;
        pts.push([sx(s), sy(clamp(evalF(x0 + s * ux, y0 + s * uy), 0, 5))]);
      }
      ctx.shape(drawLayer, "line", { x1: sx(-2.2), y1: sy(0), x2: sx(2.2), y2: sy(0), stroke: "var(--mv-svg-axis)", "stroke-width": 1.6 });
      ctx.shape(drawLayer, "polyline", { points: pts.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(" "), fill: "none", stroke: "var(--mv-svg-green)", "stroke-width": 3 });

      // Tangent line with slope D_u f
      ctx.shape(drawLayer, "line", {
        x1: sx(-0.9),
        y1: sy(f0 - 0.9 * du),
        x2: sx(0.9),
        y2: sy(f0 + 0.9 * du),
        stroke: "var(--mv-svg-coral)",
        "stroke-width": 3.5,
        "stroke-linecap": "round",
      });
      ctx.shape(drawLayer, "circle", { cx: sx(0), cy: sy(f0), r: 6, fill: "var(--mv-svg-coral)" });

      // Slope bar gauge
      const barCenter = pX + pW / 2;
      const barY = 304;
      const barMax = 96;
      ctx.shape(drawLayer, "rect", { x: barCenter - barMax, y: barY, width: barMax * 2, height: 14, rx: 7, fill: "var(--mv-svg-grid)" });
      const ratio = gMag > 1e-6 ? clamp(du / gMag, -1, 1) : 0;
      const barW = Math.abs(ratio) * barMax;
      ctx.shape(drawLayer, "rect", {
        x: ratio >= 0 ? barCenter : barCenter - barW,
        y: barY,
        width: barW,
        height: 14,
        rx: 5,
        fill: ratio >= 0 ? "var(--mv-svg-green)" : "var(--mv-svg-coral)",
      });
      placeLabel(ctx, drawLayer, barCenter, barY + 34, `Max +|∇f| = +${fmt(gMag, 2)} · Zero along contour`, "var(--mv-svg-muted)", "middle", 11);

      moveHandle(uHandle, px(x0 + compassR * ux), py(y0 + compassR * uy));

      const isPeak = gMag > 0.05 && du > gMag * 0.97;
      const isZero = Math.abs(du) < 0.06;
      ctx.status(
        isPeak ? `Peak climb! D_u f = +${fmt(du, 2)} along +∇f` : isZero ? "Level walk! D_u f ≈ 0 along contour" : `Slope D_u f = ${fmt(du, 2)} at θ = ${Math.round(deg)}°`,
        isPeak ? "good" : "",
      );
      addReadout(ctx, [
        ["Direction u", `(${fmt(ux, 2)}, ${fmt(uy, 2)})`, "var(--mv-svg-coral)"],
        ["Slope D_u f", fmt(du, 2), du >= 0 ? "var(--mv-svg-green)" : "var(--mv-svg-coral)"],
        ["Gradient |∇f|", fmt(gMag, 2), "var(--mv-svg-amber)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("⬆️ +∇f Peak", () => {
        const [gx, gy] = gradF(x0, y0);
        theta = Math.atan2(gy, gx);
        ctx.sfx.win();
        render();
      }, { className: "mv-btn-mint" }),
      ctx.btn("➖ Contour (0)", () => {
        const [gx, gy] = gradF(x0, y0);
        theta = Math.atan2(gx, -gy);
        ctx.sfx.chime();
        render();
      }, { className: "mv-btn-violet" }),
      ctx.btn("⬇️ −∇f Steep", () => {
        const [gx, gy] = gradF(x0, y0);
        theta = Math.atan2(-gy, -gx);
        ctx.sfx.pop();
        render();
      }, { className: "mv-btn-coral" }),
    ]);

    render();
  }

  // 7. UG: Tangent Plane Linearization & Zoom
  function mountTangentPlaneZoom(ctx) {
    const svg = ctx.svg("Curved surface compared with its flat tangent plane under magnification", "0 0 640 400");
    ctx.stage.append(svg);

    const x0 = 1.0;
    const y0 = 0.7;
    let dx = 0.65;
    let dy = 0.5;
    let zoom = 1; // 1, 2, 4, 8

    const evalF = (x, y) => 1.8 + 0.38 * x * x + 0.28 * y * y - 0.14 * x * y;
    const f0 = evalF(x0, y0);
    const fx0 = 0.76 * x0 - 0.14 * y0;
    const fy0 = 0.56 * y0 - 0.14 * x0;
    const evalL = (x, y) => f0 + fx0 * (x - x0) + fy0 * (y - y0);

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    // Right contour/error box coordinates for dragging (dx, dy)
    const boxOx = 478;
    const boxOy = 165;
    const boxSc = 82;
    const sampleHandle = ctx.handle(handleLayer, boxOx + dx * boxSc, boxOy - dy * boxSc, {
      color: "var(--mv-svg-coral)",
      r: 13,
      hitR: 26,
      label: "P",
      pulse: true,
      attrs: { "aria-label": "Drag sample offset from tangent point" },
      onDrag: {
        onMove: (mx, my) => {
          dx = clamp((mx - boxOx) / boxSc, -1.1, 1.1);
          dy = clamp((boxOy - my) / boxSc, -1.1, 1.1);
          render();
        },
      },
    });

    function projIso(u, v, w, scaleIso = 72) {
      // u, v in [-1, 1] local patch, w = vertical height offset
      const sx = 186 + (u - v) * scaleIso * 0.92;
      const sy = 236 + (u + v) * scaleIso * 0.44 - w * scaleIso * 0.78;
      return [sx, sy];
    }

    function render() {
      drawLayer.replaceChildren();

      // Left isometric 3D patch around (x0, y0)
      drawSidePanel(ctx, drawLayer, 20, 24, 330, 352, `3D Local Patch · Zoom ${zoom}×`);

      const span = 1.2 / zoom;
      const N = 6;

      // Draw curved surface mesh lines (green) and flat tangent plane outline (amber)
      for (let i = 0; i <= N; i++) {
        const uNorm = -1 + (2 * i) / N;
        const ptsSurf = [];
        const ptsTan = [];
        for (let j = 0; j <= N; j++) {
          const vNorm = -1 + (2 * j) / N;
          const x = x0 + uNorm * span;
          const y = y0 + vNorm * span;
          const zS = (evalF(x, y) - f0) * zoom;
          const zT = (evalL(x, y) - f0) * zoom;
          ptsSurf.push(projIso(uNorm, vNorm, clamp(zS, -1.6, 1.6)));
          ptsTan.push(projIso(uNorm, vNorm, clamp(zT, -1.6, 1.6)));
        }
        ctx.shape(drawLayer, "polyline", {
          points: ptsTan.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(" "),
          fill: "none",
          stroke: "var(--mv-svg-amber-stroke)",
          "stroke-opacity": "0.55",
          "stroke-width": 1.4,
        });
        ctx.shape(drawLayer, "polyline", {
          points: ptsSurf.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(" "),
          fill: "none",
          stroke: "var(--mv-svg-green)",
          "stroke-width": 2,
        });
      }

      for (let j = 0; j <= N; j++) {
        const vNorm = -1 + (2 * j) / N;
        const ptsSurf = [];
        const ptsTan = [];
        for (let i = 0; i <= N; i++) {
          const uNorm = -1 + (2 * i) / N;
          const x = x0 + uNorm * span;
          const y = y0 + vNorm * span;
          ptsSurf.push(projIso(uNorm, vNorm, clamp((evalF(x, y) - f0) * zoom, -1.6, 1.6)));
          ptsTan.push(projIso(uNorm, vNorm, clamp((evalL(x, y) - f0) * zoom, -1.6, 1.6)));
        }
        ctx.shape(drawLayer, "polyline", {
          points: ptsTan.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(" "),
          fill: "none",
          stroke: "var(--mv-svg-amber-stroke)",
          "stroke-opacity": "0.55",
          "stroke-width": 1.4,
        });
        ctx.shape(drawLayer, "polyline", {
          points: ptsSurf.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(" "),
          fill: "none",
          stroke: "var(--mv-svg-green)",
          "stroke-width": 2,
        });
      }

      // Base point (x0, y0)
      const [bx, by] = projIso(0, 0, 0);
      ctx.shape(drawLayer, "circle", { cx: bx, cy: by, r: 5.5, fill: "var(--mv-svg-blue)" });

      // Sample point inside patch if within view
      const uSample = clamp(dx / span, -1.1, 1.1);
      const vSample = clamp(dy / span, -1.1, 1.1);
      const fVal = evalF(x0 + dx, y0 + dy);
      const lVal = evalL(x0 + dx, y0 + dy);
      const err = Math.abs(fVal - lVal);
      const [sxPt, syPt] = projIso(uSample, vSample, clamp((fVal - f0) * zoom, -1.6, 1.6));
      const [lxPt, lyPt] = projIso(uSample, vSample, clamp((lVal - f0) * zoom, -1.6, 1.6));

      ctx.shape(drawLayer, "line", { x1: sxPt, y1: syPt, x2: lxPt, y2: lyPt, stroke: "var(--mv-svg-coral)", "stroke-width": 3 });
      ctx.shape(drawLayer, "circle", { cx: sxPt, cy: syPt, r: 5, fill: "var(--mv-svg-green)" });
      ctx.shape(drawLayer, "circle", { cx: lxPt, cy: lyPt, r: 5, fill: "var(--mv-svg-amber-stroke)" });

      placeLabel(ctx, drawLayer, 185, 358, "Green = Curved f · Gold = Tangent Plane L", "var(--mv-svg-muted)", "middle", 11);

      // Right panel: Sample offset pad & O(r^2) error gauge
      drawSidePanel(ctx, drawLayer, 366, 24, 254, 352, "Sample Offset (Δx, Δy)");
      drawGrid(ctx, drawLayer, { ox: boxOx, oy: boxOy, sx: boxSc, sy: boxSc, xMin: -1, xMax: 1, yMin: -1, yMax: 1, showLabels: false });
      const r = Math.hypot(dx, dy);
      ctx.shape(drawLayer, "circle", {
        cx: boxOx,
        cy: boxOy,
        r: Math.min(92, r * boxSc),
        fill: "var(--mv-svg-blue-fill)",
        stroke: "var(--mv-svg-blue)",
        "stroke-dasharray": "4 4",
        "stroke-width": 1.5,
      });
      ctx.shape(drawLayer, "circle", { cx: boxOx, cy: boxOy, r: 5, fill: "var(--mv-svg-blue)" });
      ctx.shape(drawLayer, "line", { x1: boxOx, y1: boxOy, x2: boxOx + dx * boxSc, y2: boxOy - dy * boxSc, stroke: "var(--mv-svg-coral)", "stroke-width": 2.5 });

      // Error bar at bottom of right panel
      const maxErrShow = 0.6;
      const errBarW = clamp((err / maxErrShow) * 190, 2, 190);
      ctx.shape(drawLayer, "rect", { x: 398, y: 314, width: 190, height: 14, rx: 7, fill: "var(--mv-svg-grid)" });
      ctx.shape(drawLayer, "rect", { x: 398, y: 314, width: errBarW, height: 14, rx: 7, fill: err < 0.03 ? "var(--mv-svg-green)" : "var(--mv-svg-coral)" });
      placeLabel(ctx, drawLayer, 493, 350, `|f − L| = ${fmt(err, 4)} (shrinks as r²)`, "var(--mv-svg-ink)", "middle", 11.5);

      moveHandle(sampleHandle, boxOx + dx * boxSc, boxOy - dy * boxSc);

      ctx.status(`Zoom ${zoom}× · Error |f − L| = ${fmt(err, 4)} (r = ${fmt(r, 2)})`, err < 0.02 ? "good" : "");
      addReadout(ctx, [
        ["Curved f(x,y)", fmt(fVal, 3), "var(--mv-svg-green)"],
        ["Plane L(x,y)", fmt(lVal, 3), "var(--mv-svg-amber)"],
        ["Error |f−L|", fmt(err, 4), "var(--mv-svg-coral)"],
        ["Distance r", fmt(r, 2)],
      ]);
    }

    const zoomChips = ctx.chipGroup(
      [
        ["1", "1×"],
        ["2", "2×"],
        ["4", "4×"],
        ["8", "8×"],
      ],
      "1",
      (v) => {
        zoom = Number(v);
        const span = 1.2 / zoom;
        dx = clamp(dx, -span, span);
        dy = clamp(dy, -span, span);
        render();
      },
    );
    ctx.controls.append(zoomChips);
    ctrlRow(ctx, [
      ctx.btn("🔎 Halve Step (r/2)", () => {
        dx *= 0.5;
        dy *= 0.5;
        ctx.sfx.chime();
        render();
      }, { className: "mv-btn-mint" }),
      ctx.btn("↺ Reset", () => {
        dx = 0.65;
        dy = 0.5;
        zoom = 1;
        zoomChips.setValue("1");
        ctx.sfx.pop();
        render();
      }, { className: "mv-btn-sky" }),
    ]);

    render();
  }

  // 8. UG: Double Integral Riemann Towers
  function mountDoubleIntegralTowers(ctx) {
    const svg = ctx.svg("Isometric 3D Riemann tower columns approximating volume under a dome", "0 0 640 400");
    ctx.stage.append(svg);

    let nGrid = 4; // 2, 4, 6, 8
    let domeH = 3.2; // 1.8 .. 4.4

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const ox = 250;
    const oy = 290;
    const baseScale = 44;
    const zScale = 36;
    const iso = (x, y, z) => [ox + (x - y) * baseScale * 0.88, oy - (x + y) * baseScale * 0.44 - z * zScale];

    const hHandle = ctx.handle(handleLayer, iso(0, 0, domeH)[0], iso(0, 0, domeH)[1], {
      color: "var(--mv-svg-coral)",
      r: 13,
      hitR: 26,
      label: "H",
      pulse: true,
      attrs: { "aria-label": "Drag dome peak height H" },
      onDrag: {
        onMove: (_mx, my) => {
          const nextH = clamp((oy - my) / zScale, 1.8, 4.4);
          domeH = Math.round(nextH * 10) / 10;
          render();
        },
      },
    });

    function evalDome(x, y) {
      return Math.max(0.25, domeH - 0.32 * (x * x + y * y));
    }

    // High-accuracy numerical exact reference on [-2, 2] x [-2, 2]
    function exactIntegral() {
      const M = 40;
      const d = 4 / M;
      let sum = 0;
      for (let i = 0; i < M; i++) {
        const xv = -2 + (i + 0.5) * d;
        for (let j = 0; j < M; j++) {
          const yv = -2 + (j + 0.5) * d;
          sum += evalDome(xv, yv) * d * d;
        }
      }
      return sum;
    }

    function polyStr(pts) {
      return pts.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(" ");
    }

    function render() {
      drawLayer.replaceChildren();

      // Base square [-2, 2] x [-2, 2]
      const baseCorners = [
        iso(-2, -2, 0),
        iso(2, -2, 0),
        iso(2, 2, 0),
        iso(-2, 2, 0),
      ];
      ctx.shape(drawLayer, "polygon", {
        points: polyStr(baseCorners),
        fill: "var(--mv-svg-grid)",
        "fill-opacity": "0.35",
        stroke: "var(--mv-svg-axis)",
        "stroke-width": 1.6,
      });

      const step = 4 / nGrid;
      const dA = step * step;
      let riemannSum = 0;

      // Painter's algorithm: farthest back (largest x+y) first
      const cells = [];
      for (let i = 0; i < nGrid; i++) {
        for (let j = 0; j < nGrid; j++) {
          const x0 = -2 + i * step;
          const y0 = -2 + j * step;
          const xm = x0 + step * 0.5;
          const ym = y0 + step * 0.5;
          const h = evalDome(xm, ym);
          riemannSum += h * dA;
          cells.push({ x0, y0, x1: x0 + step, y1: y0 + step, h, depth: xm + ym });
        }
      }
      cells.sort((a, b) => b.depth - a.depth);

      for (const c of cells) {
        const topPts = [
          iso(c.x0, c.y0, c.h),
          iso(c.x1, c.y0, c.h),
          iso(c.x1, c.y1, c.h),
          iso(c.x0, c.y1, c.h),
        ];
        // Front-left face (y = y0) and front-right face (x = x0)
        const leftFace = [
          iso(c.x0, c.y0, 0),
          iso(c.x1, c.y0, 0),
          iso(c.x1, c.y0, c.h),
          iso(c.x0, c.y0, c.h),
        ];
        const rightFace = [
          iso(c.x0, c.y0, 0),
          iso(c.x0, c.y1, 0),
          iso(c.x0, c.y1, c.h),
          iso(c.x0, c.y0, c.h),
        ];
        ctx.shape(drawLayer, "polygon", { points: polyStr(leftFace), fill: "var(--mv-svg-blue)", "fill-opacity": "0.52", stroke: "var(--mv-svg-panel)", "stroke-width": 0.9 });
        ctx.shape(drawLayer, "polygon", { points: polyStr(rightFace), fill: "var(--mv-svg-green)", "fill-opacity": "0.58", stroke: "var(--mv-svg-panel)", "stroke-width": 0.9 });
        ctx.shape(drawLayer, "polygon", { points: polyStr(topPts), fill: "var(--mv-svg-amber-fill)", stroke: "var(--mv-svg-amber-stroke)", "stroke-width": 1 });
      }

      // Volume comparison card on right
      const exactV = exactIntegral();
      const errPct = (Math.abs(riemannSum - exactV) / exactV) * 100;
      drawSidePanel(ctx, drawLayer, 434, 42, 186, 316, "Volume Convergence");
      const barBaseY = 290;
      const barHScale = 2.6;
      const rH = clamp(riemannSum * barHScale, 12, 190);
      const eH = clamp(exactV * barHScale, 12, 190);

      ctx.shape(drawLayer, "rect", { x: 468, y: barBaseY - rH, width: 46, height: rH, rx: 8, fill: "var(--mv-svg-blue)" });
      ctx.shape(drawLayer, "rect", { x: 538, y: barBaseY - eH, width: 46, height: eH, rx: 8, fill: "var(--mv-svg-green)" });
      placeLabel(ctx, drawLayer, 491, barBaseY + 18, "Towers", "var(--mv-svg-blue)", "middle", 11);
      placeLabel(ctx, drawLayer, 561, barBaseY + 18, "Exact ∬", "var(--mv-svg-green)", "middle", 11);
      placeLabel(ctx, drawLayer, 491, barBaseY - rH - 8, fmt(riemannSum, 1), "var(--mv-svg-blue)", "middle", 11.5);
      placeLabel(ctx, drawLayer, 561, barBaseY - eH - 8, fmt(exactV, 1), "var(--mv-svg-green)", "middle", 11.5);
      placeLabel(ctx, drawLayer, 527, 338, `Grid ${nGrid}×${nGrid} · ${nGrid * nGrid} towers`, "var(--mv-svg-muted)", "middle", 11.5);

      const apex = iso(0, 0, domeH);
      moveHandle(hHandle, apex[0], apex[1]);

      ctx.status(`${nGrid}×${nGrid} towers: V ≈ ${fmt(riemannSum, 2)} (Exact ${fmt(exactV, 2)})`, errPct < 2 ? "good" : "");
      addReadout(ctx, [
        ["Grid", `${nGrid} × ${nGrid} (${nGrid * nGrid} cols)`],
        ["Tower Sum Σ", fmt(riemannSum, 2), "var(--mv-svg-blue)"],
        ["Exact ∬ f dA", fmt(exactV, 2), "var(--mv-svg-green)"],
        ["Gap", `${fmt(errPct, 1)}%`],
      ]);
    }

    const resChips = ctx.chipGroup(
      [
        ["2", "2×2"],
        ["4", "4×4"],
        ["6", "6×6"],
        ["8", "8×8"],
      ],
      "4",
      (v) => {
        nGrid = Number(v);
        render();
      },
    );
    ctx.controls.append(resChips);
    ctrlRow(ctx, [
      ctx.btn("⬆️ Higher Dome", () => {
        domeH = clamp(domeH + 0.4, 1.8, 4.4);
        ctx.sfx.chime();
        render();
      }, { className: "mv-btn-amber" }),
      ctx.btn("↺ Reset", () => {
        nGrid = 4;
        domeH = 3.2;
        resChips.setValue("4");
        ctx.sfx.pop();
        render();
      }, { className: "mv-btn-mint" }),
    ]);

    render();
  }

  // 9. MS: Lagrange Multiplier Fence
  function mountLagrangeMultiplierFence(ctx) {
    const svg = ctx.svg("Constraint trail intersecting level curves with ∇f and ∇g arrows", "0 0 640 400");
    ctx.stage.append(svg);

    let mode = "circle"; // "circle" x^2+y^2=4, f=x+2y | "line" x+y=2, f=4-0.3x^2-0.6y^2
    let theta = 0.25; // position parameter on circle
    let tLine = 0.2; // position parameter on line: x = 1 + t, y = 1 - t
    let celebrated = false;

    const ox = 186;
    const cy = 200;
    const sc = 56;
    const px = (v) => ox + v * sc;
    const py = (v) => cy - v * sc;

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    function currentState() {
      if (mode === "circle") {
        const R = 2.0;
        const x = R * Math.cos(theta);
        const y = R * Math.sin(theta);
        const f = x + 2 * y;
        const gf = [1, 2];
        const gg = [2 * x, 2 * y];
        return { x, y, f, gf, gg };
      }
      const x = 1 + tLine;
      const y = 1 - tLine;
      const f = 4 - 0.3 * x * x - 0.6 * y * y;
      const gf = [-0.6 * x, -1.2 * y];
      const gg = [1, 1];
      return { x, y, f, gf, gg };
    }

    const hiker = ctx.handle(handleLayer, px(2), py(0), {
      color: "var(--mv-svg-coral)",
      r: 14,
      hitR: 26,
      label: "🚧",
      pulse: true,
      attrs: { "aria-label": "Drag hiker along constraint fence" },
      onDrag: {
        onMove: (mx, my) => {
          const wx = (mx - ox) / sc;
          const wy = (cy - my) / sc;
          if (mode === "circle") {
            theta = Math.atan2(wy, wx);
          } else {
            // Project onto x+y=2 -> t = (x - y)/2
            tLine = clamp((wx - wy) / 2, -1.6, 1.6);
          }
          render();
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      drawGrid(ctx, drawLayer, { ox, oy: cy, sx: sc, sy: sc, xMin: -2, xMax: 2, yMin: -2, yMax: 2 });

      const { x, y, f, gf, gg } = currentState();

      // Level curves of f
      if (mode === "circle") {
        for (const c of [-4, -2, 0, 2, 4]) {
          // x + 2y = c -> y = (c - x)/2
          ctx.shape(drawLayer, "line", {
            x1: px(-2.6),
            y1: py((c + 2.6) / 2),
            x2: px(2.6),
            y2: py((c - 2.6) / 2),
            stroke: "var(--mv-svg-green)",
            "stroke-opacity": "0.35",
            "stroke-width": 1.5,
          });
        }
        // Highlight active level curve through (x,y)
        ctx.shape(drawLayer, "line", {
          x1: px(-2.6),
          y1: py((f + 2.6) / 2),
          x2: px(2.6),
          y2: py((f - 2.6) / 2),
          stroke: "var(--mv-svg-green)",
          "stroke-width": 3,
        });
        // Constraint circle x^2 + y^2 = 4
        ctx.shape(drawLayer, "circle", {
          cx: ox,
          cy,
          r: 2.0 * sc,
          fill: "none",
          stroke: "var(--mv-svg-violet)",
          "stroke-width": 3.5,
        });
      } else {
        // Ellipses of f = 4 - 0.3x^2 - 0.6y^2
        for (const k of [0.8, 1.6, 2.5, 3.3]) {
          const rx = Math.sqrt(k / 0.3);
          const ry = Math.sqrt(k / 0.6);
          ctx.shape(drawLayer, "ellipse", {
            cx: ox,
            cy,
            rx: rx * sc,
            ry: ry * sc,
            fill: "none",
            stroke: "var(--mv-svg-green)",
            "stroke-opacity": "0.4",
            "stroke-width": 1.5,
          });
        }
        const kAct = Math.max(0.05, 4 - f);
        ctx.shape(drawLayer, "ellipse", {
          cx: ox,
          cy,
          rx: Math.sqrt(kAct / 0.3) * sc,
          ry: Math.sqrt(kAct / 0.6) * sc,
          fill: "none",
          stroke: "var(--mv-svg-green)",
          "stroke-width": 3,
        });
        // Constraint line x + y = 2
        ctx.shape(drawLayer, "line", {
          x1: px(-0.6),
          y1: py(2.6),
          x2: px(2.6),
          y2: py(-0.6),
          stroke: "var(--mv-svg-violet)",
          "stroke-width": 3.5,
        });
      }

      // Draw ∇f (amber) and ∇g (violet) normalized to clear arrow lengths
      const mF = Math.hypot(gf[0], gf[1]) || 1;
      const mG = Math.hypot(gg[0], gg[1]) || 1;
      const cross = Math.abs((gf[0] * gg[1] - gf[1] * gg[0]) / (mF * mG)); // |sin angle|
      const aligned = cross < 0.08;
      const dot = gf[0] * gg[0] + gf[1] * gg[1];
      const lambda = dot / (gg[0] * gg[0] + gg[1] * gg[1]);

      drawArrow(ctx, drawLayer, px(x), py(y), px(x + (gf[0] / mF) * 0.9), py(y + (gf[1] / mF) * 0.9), "var(--mv-svg-amber-stroke)", { width: 4.5 });
      drawArrow(ctx, drawLayer, px(x), py(y), px(x + (gg[0] / mG) * 0.75), py(y + (gg[1] / mG) * 0.75), "var(--mv-svg-violet)", { width: 4 });

      // Right tangency gauge panel
      drawSidePanel(ctx, drawLayer, 368, 42, 248, 316, "Tangency Test: ∇f = λ ∇g");
      const meterPct = Math.round((1 - cross) * 100);
      ctx.shape(drawLayer, "rect", { x: 398, y: 120, width: 188, height: 18, rx: 9, fill: "var(--mv-svg-grid)" });
      ctx.shape(drawLayer, "rect", {
        x: 398,
        y: 120,
        width: (meterPct / 100) * 188,
        height: 18,
        rx: 9,
        fill: aligned ? "var(--mv-svg-green)" : "var(--mv-svg-amber-stroke)",
      });
      placeLabel(ctx, drawLayer, 492, 106, `Parallel Alignment: ${meterPct}%`, aligned ? "var(--mv-svg-green)" : "var(--mv-svg-ink)", "middle", 12.5);
      placeLabel(ctx, drawLayer, 492, 178, aligned ? "✨ Tangency Extremum!" : "Slide fence until arrows align", aligned ? "var(--mv-svg-green)" : "var(--mv-svg-muted)", "middle", 12);
      placeLabel(ctx, drawLayer, 492, 224, `Gold = ∇f · Violet = ∇g`, "var(--mv-svg-muted)", "middle", 11.5);
      placeLabel(ctx, drawLayer, 492, 260, `f(x, y) = ${fmt(f, 2)}`, "var(--mv-svg-ink)", "middle", 14);
      placeLabel(ctx, drawLayer, 492, 294, `Best λ ≈ ${fmt(lambda, 2)}`, "var(--mv-svg-violet)", "middle", 12.5);

      moveHandle(hiker, px(x), py(y));

      if (aligned && !celebrated) {
        celebrated = true;
        ctx.sfx.win();
      } else if (!aligned) {
        celebrated = false;
      }

      ctx.status(
        aligned ? `Tangency! ∇f ∥ ∇g · f = ${fmt(f, 2)} (λ=${fmt(lambda, 2)})` : `Along fence: f = ${fmt(f, 2)} · Align ∇f & ∇g`,
        aligned ? "good" : "",
      );
      addReadout(ctx, [
        ["Trail (x, y)", `(${fmt(x, 2)}, ${fmt(y, 2)})`],
        ["Objective f", fmt(f, 2), "var(--mv-svg-green)"],
        ["Alignment", `${meterPct}%`, aligned ? "var(--mv-svg-green)" : "var(--mv-svg-amber)"],
        ["Multiplier λ", fmt(lambda, 2), "var(--mv-svg-violet)"],
      ]);
    }

    const trailChips = ctx.chipGroup(
      [
        ["circle", "⭕ Circle x²+y²=4"],
        ["line", "📏 Line x+y=2"],
      ],
      mode,
      (v) => {
        mode = v;
        celebrated = false;
        render();
      },
    );
    ctx.controls.append(trailChips);
    ctrlRow(ctx, [
      ctx.btn("🎯 Snap to Max", () => {
        if (mode === "circle") theta = Math.atan2(2, 1);
        else tLine = 1 / 3; // 0.6x = 1.2y -> 1+t = 2(1-t) -> 3t=1 -> t=1/3
        render();
      }, { className: "mv-btn-mint" }),
      ctx.btn("↺ Reset", () => {
        mode = "circle";
        theta = 0.25;
        tLine = 0.2;
        trailChips.setValue("circle");
        celebrated = false;
        ctx.sfx.pop();
        render();
      }, { className: "mv-btn-sky" }),
    ]);

    render();
  }

  // 10. MS: Hessian Eigen-Classifier
  function mountHessianEigenClassifier(ctx) {
    const svg = ctx.svg("Hessian eigenvalue classifier with live contour geometry", "0 0 640 400");
    ctx.stage.append(svg);

    let l1 = 1.6;
    let l2 = 1.0;

    const ox = 166;
    const cy = 200;
    const sc = 46;
    const px = (v) => ox + v * sc;
    const py = (v) => cy - v * sc;

    // Right eigenvalue plane (l1, l2) in [-3, 3]
    const eOx = 486;
    const eOy = 200;
    const eSc = 36;

    const defs = ctx.shape(svg, "defs", {});
    const clip = ctx.shape(defs, "clipPath", { id: "mv-hessian-clip" });
    ctx.shape(clip, "rect", { x: px(-2.4), y: py(2.4), width: 4.8 * sc, height: 4.8 * sc, rx: 6 });

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const eigHandle = ctx.handle(handleLayer, eOx + l1 * eSc, eOy - l2 * eSc, {
      color: "var(--mv-svg-coral)",
      r: 14,
      hitR: 26,
      label: "λ",
      pulse: true,
      attrs: { "aria-label": "Drag eigenvalues lambda 1 and lambda 2" },
      onDrag: {
        onMove: (mx, my) => {
          l1 = Math.round(clamp((mx - eOx) / eSc, -2.8, 2.8) * 10) / 10;
          l2 = Math.round(clamp((eOy - my) / eSc, -2.8, 2.8) * 10) / 10;
          render();
        },
      },
    });

    function classify() {
      const det = l1 * l2;
      if (Math.abs(l1) < 0.05 || Math.abs(l2) < 0.05) return { kind: "Degenerate Trough / Flat", col: "var(--mv-svg-violet)", tone: "warn" };
      if (det > 0 && l1 > 0) return { kind: "Local Minimum (Bowl)", col: "var(--mv-svg-green)", tone: "good" };
      if (det > 0 && l1 < 0) return { kind: "Local Maximum (Peak)", col: "var(--mv-sky-ink)", tone: "good" };
      return { kind: "Saddle Point", col: "var(--mv-svg-coral)", tone: "" };
    }

    function render() {
      drawLayer.replaceChildren();
      drawGrid(ctx, drawLayer, { ox, oy: cy, sx: sc, sy: sc, xMin: -2, xMax: 2, yMin: -2, yMax: 2 });

      const cls = classify();
      const det = l1 * l2;
      const tr = l1 + l2;

      const contourGroup = ctx.shape(drawLayer, "g", { "clip-path": "url(#mv-hessian-clip)" });

      // Render contours of z = 0.5*(l1*x^2 + l2*y^2)
      if (Math.abs(l1) >= 0.05 && Math.abs(l2) >= 0.05) {
        if (det > 0) {
          // Adaptive contour levels so even eccentric (0.1, 1.0) shows crisp ellipses
          const cMax = 0.5 * 2.2 * 2.2 * Math.min(Math.abs(l1), Math.abs(l2));
          const cBase = Math.max(0.08, Math.min(0.6, cMax * 0.45));
          const levels = [cBase * 0.35, cBase, cBase * 2.0, cBase * 3.4];
          for (const c of levels) {
            const rx = Math.sqrt((2 * c) / Math.abs(l1));
            const ry = Math.sqrt((2 * c) / Math.abs(l2));
            ctx.shape(contourGroup, "ellipse", {
              cx: ox,
              cy,
              rx: rx * sc,
              ry: ry * sc,
              fill: "none",
              stroke: cls.col,
              "stroke-width": 2,
            });
          }
        } else {
          // Hyperbolas: l1*x^2 - |l2|*y^2 = +-2c
          const a1 = Math.abs(l1);
          const a2 = Math.abs(l2);
          // Asymptotes
          const slope = Math.sqrt(a1 / a2);
          const m = Math.min(2.4, 2.4 / Math.max(1, slope));
          ctx.shape(contourGroup, "line", { x1: px(-m), y1: py(-m * slope), x2: px(m), y2: py(m * slope), stroke: "var(--mv-svg-muted)", "stroke-dasharray": "4 4", "stroke-width": 1.4 });
          ctx.shape(contourGroup, "line", { x1: px(-m), y1: py(m * slope), x2: px(m), y2: py(-m * slope), stroke: "var(--mv-svg-muted)", "stroke-dasharray": "4 4", "stroke-width": 1.4 });

          for (const c of [0.4, 1.2, 2.2]) {
            for (const branch of [-1, 1]) {
              const ptsA = [];
              const ptsB = [];
              for (let i = -20; i <= 20; i++) {
                const t = (i / 20) * 2.3;
                const xv = branch * Math.sqrt((2 * c + a2 * t * t) / a1);
                if (Math.abs(xv) <= 2.4 && Math.abs(t) <= 2.4) ptsA.push([px(xv), py(t)]);
                const yv = branch * Math.sqrt((2 * c + a1 * t * t) / a2);
                if (Math.abs(t) <= 2.4 && Math.abs(yv) <= 2.4) ptsB.push([px(t), py(yv)]);
              }
              if (ptsA.length > 1) ctx.shape(contourGroup, "polyline", { points: ptsA.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(" "), fill: "none", stroke: "var(--mv-svg-green)", "stroke-width": 2 });
              if (ptsB.length > 1) ctx.shape(contourGroup, "polyline", { points: ptsB.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(" "), fill: "none", stroke: "var(--mv-sky-ink)", "stroke-width": 2 });
            }
          }
        }
      } else {
        // Degenerate parallel lines
        for (const offset of [-1.6, -1.0, -0.5, 0.5, 1.0, 1.6]) {
          if (Math.abs(l1) >= 0.05) {
            ctx.shape(contourGroup, "line", { x1: px(offset), y1: py(-2.3), x2: px(offset), y2: py(2.3), stroke: "var(--mv-svg-violet)", "stroke-width": 2 });
          } else {
            ctx.shape(contourGroup, "line", { x1: px(-2.3), y1: py(offset), x2: px(2.3), y2: py(offset), stroke: "var(--mv-svg-violet)", "stroke-width": 2 });
          }
        }
      }

      placeLabel(ctx, drawLayer, ox, 34, cls.kind, cls.col, "middle", 13);

      // Right eigenvalue plane (λ₁, λ₂)
      drawSidePanel(ctx, drawLayer, 356, 36, 260, 328, "Eigenvalue Plane (λ₁, λ₂)");
      // Quadrant tint boxes
      ctx.shape(drawLayer, "rect", { x: eOx, y: eOy - 3 * eSc, width: 3 * eSc, height: 3 * eSc, fill: "var(--mv-svg-green-fill)" });
      ctx.shape(drawLayer, "rect", { x: eOx - 3 * eSc, y: eOy, width: 3 * eSc, height: 3 * eSc, fill: "var(--mv-svg-blue-fill)" });
      ctx.shape(drawLayer, "rect", { x: eOx - 3 * eSc, y: eOy - 3 * eSc, width: 3 * eSc, height: 3 * eSc, fill: "var(--mv-svg-coral-fill)" });
      ctx.shape(drawLayer, "rect", { x: eOx, y: eOy, width: 3 * eSc, height: 3 * eSc, fill: "var(--mv-svg-coral-fill)" });

      ctx.shape(drawLayer, "line", { x1: eOx - 3 * eSc, y1: eOy, x2: eOx + 3 * eSc, y2: eOy, stroke: "var(--mv-svg-axis)", "stroke-width": 2 });
      ctx.shape(drawLayer, "line", { x1: eOx, y1: eOy - 3 * eSc, x2: eOx, y2: eOy + 3 * eSc, stroke: "var(--mv-svg-axis)", "stroke-width": 2 });
      placeLabel(ctx, drawLayer, eOx + 54, eOy - 74, "Min", "var(--mv-mint-ink)", "middle", 11.5);
      placeLabel(ctx, drawLayer, eOx - 54, eOy + 82, "Max", "var(--mv-sky-ink)", "middle", 11.5);
      placeLabel(ctx, drawLayer, eOx - 54, eOy - 74, "Saddle", "var(--mv-coral-ink)", "middle", 11.5);
      placeLabel(ctx, drawLayer, eOx + 54, eOy + 82, "Saddle", "var(--mv-coral-ink)", "middle", 11.5);
      placeLabel(ctx, drawLayer, eOx, 344, `D = λ₁λ₂ = ${fmt(det, 2)} · tr = ${fmt(tr, 2)}`, "var(--mv-svg-ink)", "middle", 12);

      moveHandle(eigHandle, eOx + l1 * eSc, eOy - l2 * eSc);

      ctx.status(`${cls.kind} · det(H) = ${fmt(det, 2)}`, cls.tone);
      addReadout(ctx, [
        ["Eigenvalues", `(${fmt(l1, 1)}, ${fmt(l2, 1)})`],
        ["det(H) = λ₁λ₂", fmt(det, 2), cls.col],
        ["tr(H) = λ₁+λ₂", fmt(tr, 2)],
        ["Type", cls.kind.split(" ")[0]],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("🥣 Bowl (Min)", () => {
        l1 = 1.6;
        l2 = 1.0;
        ctx.sfx.chime();
        render();
      }, { className: "mv-btn-mint" }),
      ctx.btn("⛰️ Peak (Max)", () => {
        l1 = -1.6;
        l2 = -1.0;
        ctx.sfx.pop();
        render();
      }, { className: "mv-btn-sky" }),
      ctx.btn("🐴 Saddle", () => {
        l1 = 1.8;
        l2 = -1.4;
        ctx.sfx.whoosh();
        render();
      }, { className: "mv-btn-coral" }),
      ctx.btn("〰️ Trough", () => {
        l1 = 1.8;
        l2 = 0;
        ctx.sfx.pop();
        render();
      }, { className: "mv-btn-violet" }),
    ]);

    render();
  }

  // 11. PhD: Divergence & Curl Paddlewheel
  function mountDivergenceCurlFields(ctx) {
    const svg = ctx.svg("2D vector field with draggable paddlewheel and flux ring probe", "0 0 640 400");
    ctx.stage.append(svg);

    let fieldId = "vortex"; // source, vortex, shear, saddle, spiral
    let pxW = 0.8;
    let pyW = 0.6;
    let spinAngle = 0;
    let animId = null;

    const ox = 196;
    const cy = 200;
    const sc = 56;
    const toPx = (v) => ox + v * sc;
    const toPy = (v) => cy - v * sc;

    function evalField(x, y) {
      if (fieldId === "source") return [0.7 * x, 0.7 * y];
      if (fieldId === "vortex") return [-0.7 * y, 0.7 * x];
      if (fieldId === "shear") return [0.8 * y, 0];
      if (fieldId === "saddle") return [0.7 * x, -0.7 * y];
      return [0.45 * x - 0.65 * y, 0.65 * x + 0.45 * y];
    }

    function divCurl() {
      if (fieldId === "source") return [1.4, 0];
      if (fieldId === "vortex") return [0, 1.4];
      if (fieldId === "shear") return [0, -0.8];
      if (fieldId === "saddle") return [0, 0];
      return [0.9, 1.3];
    }

    const fieldLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const probeLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});
    let paddleEl = null;

    const probeHandle = ctx.handle(handleLayer, toPx(pxW), toPy(pyW), {
      color: "var(--mv-svg-coral)",
      r: 14,
      hitR: 26,
      label: "🌀",
      pulse: true,
      attrs: { "aria-label": "Drag divergence and curl probe" },
      onDrag: {
        onMove: (mx, my) => {
          pxW = clamp((mx - ox) / sc, -2.2, 2.2);
          pyW = clamp((cy - my) / sc, -2.2, 2.2);
          renderProbe();
        },
      },
    });

    function drawField() {
      fieldLayer.replaceChildren();
      drawGrid(ctx, fieldLayer, { ox, oy: cy, sx: sc, sy: sc, xMin: -2, xMax: 2, yMin: -2, yMax: 2 });

      for (let ix = -2; ix <= 2; ix += 0.8) {
        for (let iy = -2; iy <= 2; iy += 0.8) {
          const [vx, vy] = evalField(ix, iy);
          const mag = Math.hypot(vx, vy);
          if (mag < 0.03) continue;
          const len = Math.min(0.62, mag * 0.45);
          drawArrow(
            ctx,
            fieldLayer,
            toPx(ix),
            toPy(iy),
            toPx(ix + (vx / mag) * len),
            toPy(iy + (vy / mag) * len),
            "var(--mv-svg-blue)",
            { width: 2.1, headSize: 7, opacity: 0.72 },
          );
        }
      }

      drawSidePanel(ctx, fieldLayer, 392, 42, 224, 316, "Local Probe Meters");
    }

    function updatePaddleTransform() {
      if (!paddleEl) return;
      const cxP = toPx(pxW);
      const cyP = toPy(pyW);
      const deg = (-spinAngle * 180) / Math.PI;
      paddleEl.setAttribute("transform", `translate(${cxP.toFixed(1)},${cyP.toFixed(1)}) rotate(${deg.toFixed(1)})`);
    }

    function renderProbe() {
      probeLayer.replaceChildren();
      const [div, curl] = divCurl();
      const [fx, fy] = evalField(pxW, pyW);

      const cxP = toPx(pxW);
      const cyP = toPy(pyW);

      // Flux ring around probe
      ctx.shape(probeLayer, "circle", {
        cx: cxP,
        cy: cyP,
        r: 32,
        fill: div > 0.1 ? "var(--mv-svg-green-fill)" : "var(--mv-svg-blue-fill)",
        stroke: div !== 0 ? "var(--mv-svg-green)" : "var(--mv-svg-muted)",
        "stroke-width": 2,
        "stroke-dasharray": "4 3",
      });

      // Radial flux arrows if div != 0
      if (Math.abs(div) > 0.05) {
        const dir = div > 0 ? 1 : -1;
        for (let k = 0; k < 4; k++) {
          const a = (k * Math.PI) / 2 + Math.PI / 4;
          const r1 = dir > 0 ? 22 : 42;
          const r2 = dir > 0 ? 44 : 20;
          drawArrow(
            ctx,
            probeLayer,
            cxP + r1 * Math.cos(a),
            cyP - r1 * Math.sin(a),
            cxP + r2 * Math.cos(a),
            cyP - r2 * Math.sin(a),
            "var(--mv-svg-green)",
            { width: 2.5, headSize: 7 },
          );
        }
      }

      // Rotating 4-blade paddlewheel group (animated via SVG transform only!)
      paddleEl = ctx.shape(probeLayer, "g", { class: "mv-paddlewheel" });
      for (let b = 0; b < 4; b++) {
        const a = (b * Math.PI) / 2;
        ctx.shape(paddleEl, "line", {
          x1: 0,
          y1: 0,
          x2: 21 * Math.cos(a),
          y2: -21 * Math.sin(a),
          stroke: "var(--mv-svg-amber-stroke)",
          "stroke-width": 3,
          "stroke-linecap": "round",
        });
      }
      updatePaddleTransform();

      // Right meter gauges
      const midX = 504;
      const divW = clamp((div / 2) * 86, -86, 86);
      ctx.shape(probeLayer, "rect", { x: midX - 86, y: 124, width: 172, height: 14, rx: 7, fill: "var(--mv-svg-grid)" });
      ctx.shape(probeLayer, "rect", {
        x: divW >= 0 ? midX : midX + divW,
        y: 124,
        width: Math.abs(divW),
        height: 14,
        rx: 7,
        fill: "var(--mv-svg-green)",
      });
      placeLabel(ctx, probeLayer, midX, 112, `Divergence ∇·F = ${fmt(div, 2)}`, "var(--mv-svg-green)", "middle", 12.5);

      const curlW = clamp((curl / 2) * 86, -86, 86);
      ctx.shape(probeLayer, "rect", { x: midX - 86, y: 214, width: 172, height: 14, rx: 7, fill: "var(--mv-svg-grid)" });
      ctx.shape(probeLayer, "rect", {
        x: curlW >= 0 ? midX : midX + curlW,
        y: 214,
        width: Math.abs(curlW),
        height: 14,
        rx: 7,
        fill: "var(--mv-svg-amber-stroke)",
      });
      placeLabel(ctx, probeLayer, midX, 202, `Curl (∇×F)_z = ${fmt(curl, 2)}`, "var(--mv-svg-amber)", "middle", 12.5);
      placeLabel(ctx, probeLayer, midX, 286, curl === 0 ? "Paddlewheel: Still" : curl > 0 ? "Spin: Counter-Clockwise" : "Spin: Clockwise", "var(--mv-svg-ink)", "middle", 12);
      placeLabel(ctx, probeLayer, midX, 326, `F = (${fmt(fx, 2)}, ${fmt(fy, 2)})`, "var(--mv-svg-muted)", "middle", 11.5);

      moveHandle(probeHandle, cxP, cyP);

      ctx.status(`∇·F = ${fmt(div, 2)} · Curl = ${fmt(curl, 2)}`);
      addReadout(ctx, [
        ["Probe (x, y)", `(${fmt(pxW, 2)}, ${fmt(pyW, 2)})`],
        ["Vector F", `(${fmt(fx, 2)}, ${fmt(fy, 2)})`, "var(--mv-svg-blue)"],
        ["Div ∇·F", fmt(div, 2), "var(--mv-svg-green)"],
        ["Curl (∇×F)z", fmt(curl, 2), "var(--mv-svg-amber)"],
      ]);
    }

    function loop() {
      const [, curl] = divCurl();
      if (Math.abs(curl) < 1e-4) {
        animId = null;
        return;
      }
      spinAngle += curl * 0.045;
      updatePaddleTransform();
      animId = requestAnimationFrame(loop);
    }

    function ensureLoop() {
      const [, curl] = divCurl();
      if (Math.abs(curl) < 1e-4) {
        if (animId) {
          cancelAnimationFrame(animId);
          animId = null;
        }
        return;
      }
      if (!animId) animId = requestAnimationFrame(loop);
    }

    ctx.onCleanup(() => {
      if (animId) cancelAnimationFrame(animId);
      animId = null;
    });

    const fieldChips = ctx.chipGroup(
      [
        ["vortex", "🌀 Vortex"],
        ["source", "💥 Source"],
        ["shear", "🌬️ Shear"],
        ["saddle", "🐴 Saddle"],
        ["spiral", "🐚 Spiral"],
      ],
      fieldId,
      (v) => {
        fieldId = v;
        drawField();
        renderProbe();
        ensureLoop();
      },
    );
    ctx.controls.append(fieldChips);

    drawField();
    renderProbe();
    ensureLoop();
  }

  // 12. PhD: Green's Theorem Circulation
  function mountGreensStokesLoop(ctx) {
    const svg = ctx.svg("Boundary loop C across curl field comparing line circulation and area curl integral", "0 0 640 400");
    ctx.stage.append(svg);

    let fieldMode = "uniform"; // "uniform": (-y, x) curl=2 | "nonuniform": (-0.3y^3, 0.8x + 0.25x^2) curl=0.8+0.5x+0.9y^2
    let cxLoop = 0.3;
    let cyLoop = 0.2;
    let hw = 1.1;
    let hh = 0.9;

    const ox = 186;
    const cy = 200;
    const sc = 56;
    const toPx = (v) => ox + v * sc;
    const toPy = (v) => cy - v * sc;

    function evalPQ(x, y) {
      if (fieldMode === "uniform") return [-y, x];
      return [-0.3 * y * y * y, 0.8 * x + 0.25 * x * x];
    }

    function evalCurl(x, y) {
      if (fieldMode === "uniform") return 2.0;
      return 0.8 + 0.5 * x + 0.9 * y * y;
    }

    // 4-point Gauss-Legendre on [-1, 1] (exact up to degree 7 polynomials!)
    const GL_NODES = [-0.8611363116, -0.3399810436, 0.3399810436, 0.8611363116];
    const GL_WTS = [0.3478548451, 0.6521451549, 0.6521451549, 0.3478548451];

    function integrateBoundary(x1, x2, y1, y2) {
      let circ = 0;
      const hx = (x2 - x1) / 2;
      const mx = (x1 + x2) / 2;
      const hy = (y2 - y1) / 2;
      const my = (y1 + y2) / 2;

      for (let i = 0; i < 4; i++) {
        const xv = mx + hx * GL_NODES[i];
        const yv = my + hy * GL_NODES[i];
        // Bottom edge (y = y1, dx > 0) + Top edge (y = y2, dx < 0)
        circ += evalPQ(xv, y1)[0] * hx * GL_WTS[i];
        circ -= evalPQ(xv, y2)[0] * hx * GL_WTS[i];
        // Right edge (x = x2, dy > 0) + Left edge (x = x1, dy < 0)
        circ += evalPQ(x2, yv)[1] * hy * GL_WTS[i];
        circ -= evalPQ(x1, yv)[1] * hy * GL_WTS[i];
      }
      return circ;
    }

    function integrateArea(x1, x2, y1, y2) {
      let sum = 0;
      const hx = (x2 - x1) / 2;
      const mx = (x1 + x2) / 2;
      const hy = (y2 - y1) / 2;
      const my = (y1 + y2) / 2;
      for (let i = 0; i < 4; i++) {
        const xv = mx + hx * GL_NODES[i];
        for (let j = 0; j < 4; j++) {
          const yv = my + hy * GL_NODES[j];
          sum += evalCurl(xv, yv) * GL_WTS[i] * GL_WTS[j] * hx * hy;
        }
      }
      return sum;
    }

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const centerHandle = ctx.handle(handleLayer, toPx(cxLoop), toPy(cyLoop), {
      color: "var(--mv-svg-blue)",
      r: 13,
      hitR: 26,
      label: "C",
      pulse: true,
      attrs: { "aria-label": "Move boundary loop center" },
      onDrag: {
        onMove: (mx, my) => {
          cxLoop = clamp((mx - ox) / sc, -2.0 + hw, 2.0 - hw);
          cyLoop = clamp((cy - my) / sc, -2.0 + hh, 2.0 - hh);
          render();
        },
      },
    });

    const cornerHandle = ctx.handle(handleLayer, toPx(cxLoop + hw), toPy(cyLoop + hh), {
      color: "var(--mv-svg-coral)",
      r: 13,
      hitR: 26,
      label: "⤢",
      attrs: { "aria-label": "Resize boundary loop corner" },
      onDrag: {
        onMove: (mx, my) => {
          hw = clamp((mx - ox) / sc - cxLoop, 0.35, 1.8);
          hh = clamp((cy - my) / sc - cyLoop, 0.35, 1.8);
          cxLoop = clamp(cxLoop, -2.2 + hw, 2.2 - hw);
          cyLoop = clamp(cyLoop, -2.2 + hh, 2.2 - hh);
          render();
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      drawGrid(ctx, drawLayer, { ox, oy: cy, sx: sc, sy: sc, xMin: -2, xMax: 2, yMin: -2, yMax: 2 });

      // Vector field arrows
      for (let ix = -2; ix <= 2; ix += 0.8) {
        for (let iy = -2; iy <= 2; iy += 0.8) {
          const [vx, vy] = evalPQ(ix, iy);
          const mag = Math.hypot(vx, vy);
          if (mag < 0.04) continue;
          const len = Math.min(0.55, mag * 0.3);
          drawArrow(
            ctx,
            drawLayer,
            toPx(ix),
            toPy(iy),
            toPx(ix + (vx / mag) * len),
            toPy(iy + (vy / mag) * len),
            "var(--mv-svg-blue)",
            { width: 1.8, headSize: 6.5, opacity: 0.55 },
          );
        }
      }

      const x1 = cxLoop - hw;
      const x2 = cxLoop + hw;
      const y1 = cyLoop - hh;
      const y2 = cyLoop + hh;

      // Shaded region D
      ctx.shape(drawLayer, "rect", {
        x: toPx(x1),
        y: toPy(y2),
        width: (x2 - x1) * sc,
        height: (y2 - y1) * sc,
        rx: 4,
        fill: "var(--mv-svg-green-fill)",
        stroke: "var(--mv-svg-green)",
        "stroke-width": 2.8,
      });

      // Counter-clockwise boundary orientation arrows
      drawArrow(ctx, drawLayer, toPx(x1 + 0.1), toPy(y1), toPx(x2 - 0.1), toPy(y1), "var(--mv-svg-coral)", { width: 3, headSize: 9 });
      drawArrow(ctx, drawLayer, toPx(x2), toPy(y1 + 0.1), toPx(x2), toPy(y2 - 0.1), "var(--mv-svg-coral)", { width: 3, headSize: 9 });
      drawArrow(ctx, drawLayer, toPx(x2 - 0.1), toPy(y2), toPx(x1 + 0.1), toPy(y2), "var(--mv-svg-coral)", { width: 3, headSize: 9 });
      drawArrow(ctx, drawLayer, toPx(x1), toPy(y2 - 0.1), toPx(x1), toPy(y1 + 0.1), "var(--mv-svg-coral)", { width: 3, headSize: 9 });

      const circ = integrateBoundary(x1, x2, y1, y2);
      const areaInt = integrateArea(x1, x2, y1, y2);
      const area = (x2 - x1) * (y2 - y1);

      // Right comparison panel
      drawSidePanel(ctx, drawLayer, 376, 42, 240, 316, "Green's Theorem Balance");
      const maxBar = Math.max(12, Math.abs(circ), Math.abs(areaInt));
      const h1 = clamp((Math.abs(circ) / maxBar) * 160, 12, 160);
      const h2 = clamp((Math.abs(areaInt) / maxBar) * 160, 12, 160);
      const baseBarY = 280;

      ctx.shape(drawLayer, "rect", { x: 422, y: baseBarY - h1, width: 54, height: h1, rx: 8, fill: "var(--mv-svg-coral)" });
      ctx.shape(drawLayer, "rect", { x: 514, y: baseBarY - h2, width: 54, height: h2, rx: 8, fill: "var(--mv-svg-green)" });
      placeLabel(ctx, drawLayer, 449, baseBarY + 20, "∮ F·dr", "var(--mv-svg-coral)", "middle", 12);
      placeLabel(ctx, drawLayer, 541, baseBarY + 20, "∬ curl dA", "var(--mv-svg-green)", "middle", 12);
      placeLabel(ctx, drawLayer, 449, baseBarY - h1 - 8, fmt(circ, 2), "var(--mv-svg-coral)", "middle", 12.5);
      placeLabel(ctx, drawLayer, 541, baseBarY - h2 - 8, fmt(areaInt, 2), "var(--mv-svg-green)", "middle", 12.5);
      placeLabel(ctx, drawLayer, 496, 332, `Exact match! Area = ${fmt(area, 2)}`, "var(--mv-svg-ink)", "middle", 12);

      moveHandle(centerHandle, toPx(cxLoop), toPy(cyLoop));
      moveHandle(cornerHandle, toPx(x2), toPy(y2));

      ctx.status(`∮ F·dr = ${fmt(circ, 2)} = ∬ curl dA (${fmt(areaInt, 2)})`, "good");
      addReadout(ctx, [
        ["Center (x, y)", `(${fmt(cxLoop, 2)}, ${fmt(cyLoop, 2)})`],
        ["Loop Area", fmt(area, 2)],
        ["Boundary ∮ F·dr", fmt(circ, 3), "var(--mv-svg-coral)"],
        ["Interior ∬ curl", fmt(areaInt, 3), "var(--mv-svg-green)"],
      ]);
    }

    const fieldChips = ctx.chipGroup(
      [
        ["uniform", "🌀 (−y, x)"],
        ["nonuniform", "🌊 (−0.3y³, 0.8x+0.25x²)"],
      ],
      fieldMode,
      (v) => {
        fieldMode = v;
        render();
      },
    );
    ctx.controls.append(fieldChips);
    ctrlRow(ctx, [
      ctx.btn("↺ Reset Loop", () => {
        cxLoop = 0.3;
        cyLoop = 0.2;
        hw = 1.1;
        hh = 0.9;
        ctx.sfx.pop();
        render();
      }, { className: "mv-btn-mint" }),
    ]);

    render();
  }

  const CHAPTERS = [
    {
      id: "contour-hill-ladybug",
      tier: "3-6",
      icon: "🐞",
      title: "Contour Hill Ladybug",
      prompt: "Help the little ladybug climb the mossy green hill! Follow the gold arrow to reach the summit.",
      speech: {
        en: "Help the ladybug climb the green rings all the way to the hilltop!",
        fr: "Aide la coccinelle à grimper les anneaux verts jusqu'au sommet !",
        zh: "帮小瓢虫沿着绿色等高线一路爬到山顶吧！",
        yue: "幫小瓢蟲沿住綠色等高線一路爬上山頂啦！",
      },
      biggerIdea: {
        summary: "Each green ring joins places that are the exact same height—just like steps around a giant mossy cake! When the rings sit close together, the hill is steep; at the very center peak, every direction goes down.",
        formula: "z(x, y) = max(0, 9 − x² − y²)\n∇z = (−2x, −2y) inside x² + y² < 9",
        note: "Contour circles have constant z. The gradient ∇z points radially inward toward steepest ascent, vanishes at (0, 0), and is non-differentiable along the clipped meadow rim x² + y² = 9.",
      },
      mount: (ctx) => mountContourHillLadybug(wrapCtx(ctx)),
    },
    {
      id: "cross-section-slicer",
      tier: "3-6",
      icon: "🔪",
      title: "Slice the Hill",
      prompt: "Slide the big bread knife across the map to peek at the 2D hill shape hiding inside!",
      speech: {
        en: "Slide the knife across the map to see the hill slice change shape!",
        fr: "Fais glisser le couteau sur la carte pour voir la tranche de colline changer !",
        zh: "在地图上拖动小刀，看看切出来的山坡横截面怎么变！",
        yue: "喺地圖上面拖動小刀，睇下切出嚟嘅山坡側面點樣變！",
      },
      biggerIdea: {
        summary: "A 3D mountain can be hard to see all at once. If you freeze one direction like y = c and slice straight across, a 3D surface turns into an ordinary friendly 2D curve!",
        formula: "Slice y = c: z_c(x) = 9 − x² − c² (downward parabola)\nSlice x = c: z_c(y) = 9 − c² − y²",
        note: "Fixing one coordinate reduces a function of two variables z = f(x, y) to a single-variable cross-section curve whose peak or floor shifts with c.",
      },
      mount: (ctx) => mountCrossSectionSlicer(wrapCtx(ctx)),
    },
    {
      id: "gradient-raindrop-flow",
      tier: "7-12",
      icon: "💧",
      title: "Gradient Raindrop Flow",
      prompt: "Tap anywhere on the twin hills to drop a raindrop and watch it race straight downhill!",
      speech: {
        en: "Drop a raindrop anywhere on the hills and watch it race perpendicular to the rings!",
        fr: "Dépose une goutte sur les collines et regarde-la filer droit vers le bas !",
        zh: "在两座小山上点一点放下雨滴，看看它怎样垂直穿过等高线流下去！",
        yue: "喺兩座小山上面點一下放落雨滴，睇下佢點樣垂直穿過等高線流落去！",
      },
      biggerIdea: {
        summary: "Water never takes the scenic route around a hill—it always tumbles straight down the steepest drop! Notice how every raindrop crosses each contour ring at a crisp right angle.",
        formula: "x'(t) = −∇f(x, y)  (steepest descent)\nx'(t) = +∇f(x, y)  (steepest ascent)",
        note: "Because f is constant along any level curve, the tangent to a level curve is orthogonal to ∇f. Integral curves of ±∇f therefore intersect level curves at 90°.",
      },
      mount: (ctx) => mountGradientRaindropFlow(wrapCtx(ctx)),
    },
    {
      id: "saddle-pass-explorer",
      tier: "7-12",
      icon: "🐴",
      title: "Saddle Mountain Pass",
      prompt: "Ride the pony across a mountain saddle—go up toward the peaks East-West, or down the valleys North-South!",
      speech: {
        en: "Explore the mountain saddle! One slice bends up like a valley, the other bends down like an arch.",
        fr: "Explore le col de montagne ! Une coupe monte en U, l'autre descend en arche.",
        zh: "来探索马鞍山口！东西方向像山谷一样往上弯，南北方向像拱桥一样往下弯。",
        yue: "嚟探索馬鞍山口啦！東西方向似山谷向上彎，南北方向似拱橋向下彎。",
      },
      biggerIdea: {
        summary: "At the center of a horse's saddle, you sit at the bottom between the front horn and back cantle, yet at the top between the left and right stirrups! Neither a pure peak nor a pure pit.",
        formula: "z = x² − y²\n∂²z/∂x² = +2 > 0 (U-shape),  ∂²z/∂y² = −2 < 0 (arch)",
        note: "At (0, 0), ∇z = (0, 0) is a critical point, yet f(x, 0) = x² > 0 while f(0, y) = −y² < 0. Opposite-sign curvatures create a hyperbolic saddle point.",
      },
      mount: (ctx) => mountSaddlePassExplorer(wrapCtx(ctx)),
    },
    {
      id: "partial-slopes-x-y",
      tier: "hs",
      icon: "🧭",
      title: "Partial Slopes ∂f/∂x & ∂f/∂y",
      prompt: "Hold North still to measure the East slope, then hold East still to measure the North slope!",
      speech: {
        en: "Compare the East slope and North slope by freezing one direction at a time!",
        fr: "Compare la pente Est et la pente Nord en bloquant une direction à la fois !",
        zh: "每次只固定一个方向，分别量一量向东和向北的偏导数斜率！",
        yue: "每次固定一個方向，分別度一度向東同向北嘅偏導數斜率！",
      },
      biggerIdea: {
        summary: "Partial derivatives are like walking with blinders on: first you only look East–West to measure how steep the path is, then you turn 90° and only look North–South.",
        formula: "∂f/∂x = lim_{h→0} [f(x+h, y) − f(x, y)] / h\n∂f/∂y = lim_{h→0} [f(x, y+h) − f(x, y)] / h",
        note: "For differentiable surfaces, the two coordinate slopes ∂f/∂x and ∂f/∂y combine into the gradient vector ∇f = (∂f/∂x, ∂f/∂y).",
      },
      mount: (ctx) => mountPartialSlopesXY(wrapCtx(ctx)),
    },
    {
      id: "directional-derivative-compass",
      tier: "hs",
      icon: "🏹",
      title: "Directional Derivative Compass",
      prompt: "Spin the arrow compass around the hiker to hunt for the steepest climb, the flat walk, and the steepest drop!",
      speech: {
        en: "Spin the direction arrow! Watch the slope peak along the gradient and drop to zero along the contour.",
        fr: "Fais tourner la boussole ! La pente est maximale le long du gradient et nulle le long du contour.",
        zh: "转动方向罗盘！沿着梯度方向斜率最大，沿着等高线切线方向斜率为零。",
        yue: "轉動方向羅盤！沿住梯度方向斜率最大，沿住等高線切線方向斜率係零。",
      },
      biggerIdea: {
        summary: "You don't have to walk strictly East or North! Point your boots in any direction u: straight uphill gives the biggest climb, walking sideways along a contour keeps your height steady, and turning around sends you straight down.",
        formula: "D_u f = ∇f · u = |∇f| cos α,  ‖u‖ = 1",
        note: "Maximal ascent occurs when α = 0 (u ∥ +∇f), zero rate occurs when α = ±90° (u tangent to level curve), and maximal descent occurs when α = 180°.",
      },
      mount: (ctx) => mountDirectionalDerivativeCompass(wrapCtx(ctx)),
    },
    {
      id: "tangent-plane-zoom",
      tier: "ug",
      icon: "🔎",
      title: "Tangent Plane Linearization",
      prompt: "Zoom the magnifying glass closer and closer until the curved hill looks just like a flat wooden ramp!",
      speech: {
        en: "Zoom in closer to watch the curved surface flatten right onto its tangent plane!",
        fr: "Zoome de plus en plus près pour voir la surface courbe épouser son plan tangent !",
        zh: "不断放大局部曲面，看看弯曲的山坡怎样紧贴着平坦的切平面！",
        yue: "不斷放大局部曲面，睇下彎曲嘅山坡點樣緊貼平坦嘅切平面！",
      },
      biggerIdea: {
        summary: "Even a round planet feels flat beneath your sneakers! When you zoom in on any smooth surface—or shrink your step size r in half—the gap between the curved surface and its flat tangent plane shrinks four times smaller.",
        formula: "L(x, y) = f(x₀, y₀) + f_x(x₀, y₀)(x − x₀) + f_y(x₀, y₀)(y − y₀)\n|f(x, y) − L(x, y)| = O(r²)",
        note: "Differentiability means the linear approximation L matches f up to an error that vanishes faster than distance r = √((Δx)² + (Δy)²).",
      },
      mount: (ctx) => mountTangentPlaneZoom(wrapCtx(ctx)),
    },
    {
      id: "double-integral-towers",
      tier: "ug",
      icon: "🏙️",
      title: "Double Integral Riemann Towers",
      prompt: "Pack more and more tiny city skyscrapers under the dome to trap the exact 3D volume!",
      speech: {
        en: "Step up the tower grid from 2 by 2 to 8 by 8 to see the block volume match the exact dome integral!",
        fr: "Passe de 2×2 à 8×8 tours pour voir le volume des blocs rejoindre l'intégrale exacte !",
        zh: "把网格从2乘2加密到8乘8，看看小柱子总体积怎样逼近精确二重积分！",
        yue: "將網格由2乘2加密到8乘8，睇下小柱體總體積點樣逼近精確二重積分！",
      },
      biggerIdea: {
        summary: "How do you measure the volume of a smooth rounded dome? Fill it with skinny square Lego towers! Using thinner and thinner towers smooths out the stair-steps until their sum equals the exact double integral.",
        formula: "∬_D f(x, y) dA = lim_{N→∞} Σ_{i,j} f(x_i*, y_j*) Δx Δy",
        note: "Midpoint Riemann sampling reduces error to O(h²) for smooth surfaces on a square domain D = [−2, 2]².",
      },
      mount: (ctx) => mountDoubleIntegralTowers(wrapCtx(ctx)),
    },
    {
      id: "lagrange-multiplier-fence",
      tier: "ms",
      icon: "🚧",
      title: "Lagrange Multiplier Fence",
      prompt: "Walk along the purple fence trail until the gold and purple arrows line up in parallel!",
      speech: {
        en: "Slide along the constraint fence until the objective gradient and fence gradient point in parallel!",
        fr: "Glisse le long de la clôture jusqu'à ce que les gradients deviennent parallèles !",
        zh: "沿着紫色约束围栏移动，直到目标梯度和约束梯度平行共线！",
        yue: "沿住紫色約束圍欄移動，直到目標梯度同約束梯度平行共線！",
      },
      biggerIdea: {
        summary: "Suppose you must stay on a painted hiking fence, and you want the highest view possible. If the uphill arrow still pushes sideways along the fence, you can climb higher—so the peak happens only where the contour line kisses the fence tangentially!",
        formula: "∇f(x*, y*) = λ ∇g(x*, y*)  subject to  g(x*, y*) = c",
        note: "At a constrained extremum (assuming ∇g ≠ 0), the directional derivative of f tangent to the constraint curve vanishes, forcing ∇f ⊥ tangent, hence ∇f ∥ ∇g.",
      },
      mount: (ctx) => mountLagrangeMultiplierFence(wrapCtx(ctx)),
    },
    {
      id: "hessian-eigen-classifier",
      tier: "ms",
      icon: "🧬",
      title: "Hessian Eigen-Classifier",
      prompt: "Drag the eigenvalue dot across the four quadrants to morph the surface between bowls, peaks, and saddles!",
      speech: {
        en: "Drag the eigenvalues across the plane to flip contours between ellipses and hyperbolas!",
        fr: "Déplace les valeurs propres pour basculer entre ellipses et hyperboles !",
        zh: "拖动特征值点，看看等高线怎样在椭圆（极值）与双曲线（鞍点）之间切换！",
        yue: "拖動特徵值點，睇下等高線點樣喺橢圓（極值）同雙曲線（鞍點）之間切換！",
      },
      biggerIdea: {
        summary: "Two magic numbers—the eigenvalues λ₁ and λ₂—tell you how a surface curves along its two principal axes. Both positive makes a soup bowl, both negative makes a hilltop, and opposite signs twist into a saddle!",
        formula: "z = ½(λ₁ x² + λ₂ y²),   H = diag(λ₁, λ₂)\nD = det(H) = λ₁λ₂,   tr(H) = λ₁ + λ₂",
        note: "Second Derivative Test: D > 0 and tr(H) > 0 ⇒ local minimum; D > 0 and tr(H) < 0 ⇒ local maximum; D < 0 ⇒ saddle point; D = 0 ⇒ degenerate test inconclusive.",
      },
      mount: (ctx) => mountHessianEigenClassifier(wrapCtx(ctx)),
    },
    {
      id: "divergence-curl-fields",
      tier: "phd",
      icon: "🌀",
      title: "Divergence & Curl Paddlewheel",
      prompt: "Drop the tiny paddlewheel into different wind fields to measure outward burst (divergence) and spin (curl)!",
      speech: {
        en: "Move the paddlewheel across each vector field to measure divergence and curl!",
        fr: "Déplace la roue à aubes dans chaque champ pour mesurer divergence et rotationnel !",
        zh: "把小水车放进不同向量场里，测量散度（向外涌出）和旋度（旋转快慢）！",
        yue: "將小水車放進唔同向量場，測量散度（向外湧出）同旋度（旋轉快慢）！",
      },
      biggerIdea: {
        summary: "Imagine a tiny pinwheel floating in a stream. Divergence checks whether water is bubbling up out of a spring or draining down a sink; curl checks whether the current twists the pinwheel into a spin!",
        formula: "∇ · F = ∂P/∂x + ∂Q/∂y  (net outward flux density)\n(∇ × F)_z = ∂Q/∂x − ∂P/∂y  (2D vorticity / spin)",
        note: "A shear flow F = (y, 0) has straight parallel streamlines yet nonzero curl (−1), proving curl measures local rotation rather than curved paths.",
      },
      mount: (ctx) => mountDivergenceCurlFields(wrapCtx(ctx)),
    },
    {
      id: "greens-stokes-loop",
      tier: "phd",
      icon: "➰",
      title: "Green's Theorem Circulation",
      prompt: "Stretch and move the green fence loop! Notice how the boundary walk always equals all the tiny interior spins added up!",
      speech: {
        en: "Move and resize the loop to verify that boundary circulation equals the interior curl integral!",
        fr: "Déplace et redimensionne la boucle pour vérifier le théorème de Green !",
        zh: "拖动和缩放边界回路，验证边界环量永远等于内部旋度的二重积分！",
        yue: "拖動同縮放邊界迴路，驗證邊界環量永遠等於內部旋度嘅二重積分！",
      },
      biggerIdea: {
        summary: "If neighboring squares inside a town block spin tiny paddlewheels in the same direction, their inner edges cancel out! Only the outer sidewalk around the edge survives—so adding every interior spin equals walking once around the boundary.",
        formula: "∮_C (P dx + Q dy) = ∬_D (∂Q/∂x − ∂P/∂y) dA",
        note: "4-point Gauss-Legendre quadrature integrates polynomials up to degree 7 exactly, matching boundary line circulation and interior curl integral to full floating-point precision.",
      },
      mount: (ctx) => mountGreensStokesLoop(wrapCtx(ctx)),
    },
  ];

  S.create({
    id: "multivariable",
    title: "Multivariable Calc · Hill Explorer",
    icon: "🏔️",
    subtitle: "Climb hills, slice saddles, spin directional compasses & sum curl loops — Ages 3 to PhD.",
    help: "Pick any chapter along the top bar or open All Chapters. Drag handles directly on the map, toggle views in the side panel, and tap 💡 Open the bigger idea whenever you want the math formulas.",
    chapters: CHAPTERS,
  });
})();
