/* Multivariable Calc · Hill Explorer — 66 interactive chapters across 8 units from Ages 3–6 to PhD + Extra Material. */
(() => {
  const S = window.StemStudio;
  const EC = window.StemEngines?.common;

  const clamp = (v, lo, hi) => (EC ? EC.clamp(v, lo, hi) : Math.max(lo, Math.min(hi, v)));
  const lerp = (a, b, t) => (EC ? EC.lerp(a, b, t) : a + (b - a) * t);
  const safeDiv = (n, d, fb = 0) =>
    EC ? EC.safeDiv(n, d, fb) : !Number.isFinite(n) || !Number.isFinite(d) || d === 0 ? fb : n / d;
  const fmt = (v, d = 2, fb = "0") =>
    EC ? EC.fmt(v, d, fb) : Number.isFinite(v) ? (Math.abs(v) < 1e-9 ? 0 : v).toFixed(d) : fb;
  const fmtInt = (v) => {
    if (!Number.isFinite(v)) return "0";
    const r = Math.round(v * 10) / 10;
    return Math.abs(r - Math.round(r)) < 1e-6 ? String(Math.round(r)) : r.toFixed(1);
  };

  function wrapCtx(ctx) {
    if (ctx._mvWrapped) return ctx;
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
      origStatus(s.length > 68 ? s.slice(0, 67) + "…" : s, tone);
    };
    ctx._mvWrapped = true;
    return ctx;
  }

  function moveHandle(g, x, y, color = null) {
    if (!g) return;
    const fx = fmt(x, 1);
    const fy = fmt(y, 1);
    for (const c of g.querySelectorAll("circle")) {
      c.setAttribute("cx", fx);
      c.setAttribute("cy", fy);
      if (color) {
        if (c.classList.contains("stem-handle-halo")) c.setAttribute("fill", color);
        if (c.classList.contains("stem-handle-core")) c.setAttribute("stroke", color);
      }
    }
    const t = g.querySelector("text");
    if (t) {
      t.setAttribute("x", fx);
      t.setAttribute("y", fmt(Number(y) + 5, 1));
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
    const row = ctx.E("div", { class: "mv-ctrl-row" }, nodes);
    ctx.controls.append(row);
    return row;
  }

  function makeClip(ctx, svg, id, x = 16, y = 16, width = 608, height = 368, rx = 14) {
    const defs = ctx.shape(svg, "defs", {});
    const clip = ctx.shape(defs, "clipPath", { id });
    ctx.shape(clip, "rect", { x, y, width, height, rx });
    return `url(#${id})`;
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
        x1: fmt(ox + i * sx, 1),
        y1: fmt(top, 1),
        x2: fmt(ox + i * sx, 1),
        y2: fmt(bottom, 1),
        stroke: "var(--mv-svg-grid)",
        "stroke-width": i === 0 ? 1.6 : 1,
      });
      if (showLabels && i !== 0 && Math.abs(i) <= Math.max(Math.abs(xMin), Math.abs(xMax))) {
        ctx.shape(
          parent,
          "text",
          {
            x: fmt(ox + i * sx, 1),
            y: fmt(clamp(bottom + 14, 18, 392), 1),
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
        x1: fmt(left, 1),
        y1: fmt(oy - j * sy, 1),
        x2: fmt(right, 1),
        y2: fmt(oy - j * sy, 1),
        stroke: "var(--mv-svg-grid)",
        "stroke-width": j === 0 ? 1.6 : 1,
      });
      if (showLabels && j !== 0 && Math.abs(j) <= Math.max(Math.abs(yMin), Math.abs(yMax))) {
        ctx.shape(
          parent,
          "text",
          {
            x: fmt(clamp(left - 6, 16, 620), 1),
            y: fmt(oy - j * sy + 3.5, 1),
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
      x1: fmt(left, 1),
      y1: fmt(oy, 1),
      x2: fmt(right, 1),
      y2: fmt(oy, 1),
      stroke: "var(--mv-svg-axis)",
      "stroke-width": 1.8,
    });
    ctx.shape(parent, "line", {
      x1: fmt(ox, 1),
      y1: fmt(top, 1),
      x2: fmt(ox, 1),
      y2: fmt(bottom, 1),
      stroke: "var(--mv-svg-axis)",
      "stroke-width": 1.8,
    });
  }

  function drawArrow(ctx, parent, x1, y1, x2, y2, color, opts = {}) {
    if (![x1, y1, x2, y2].every(Number.isFinite)) return;
    const { width = 4, dash = "", headSize = 11, opacity = 1 } = opts;
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len = Math.hypot(dx, dy);
    if (len < 2) {
      ctx.shape(parent, "circle", { cx: fmt(x1, 1), cy: fmt(y1, 1), r: 4, fill: color, opacity });
      return;
    }
    const ux = dx / len;
    const uy = dy / len;
    const hs = Math.min(headSize, len * 0.6);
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
    ctx.shape(parent, "polygon", { points: `${p1} ${p2} ${p3}`, fill: color, opacity });
  }

  function placeLabel(ctx, parent, x, y, text, color, anchor = "middle", size = 12) {
    ctx.shape(
      parent,
      "text",
      {
        x: fmt(clamp(x, 28, 612), 1),
        y: fmt(clamp(y, 18, 384), 1),
        "text-anchor": anchor,
        "font-size": size,
        "font-weight": 800,
        fill: color || "var(--mv-svg-ink)",
      },
      String(text),
    );
  }

  function callout(ctx, parent, x, y, text, opts = {}) {
    if (EC?.callout) {
      return EC.callout(ctx, parent, x, y, text, {
        bg: "var(--mv-svg-panel)",
        stroke: "var(--mv-svg-panel-stroke)",
        color: "var(--mv-svg-ink)",
        fontSize: 11.5,
        ...opts,
      });
    }
    placeLabel(ctx, parent, x, y, text, opts.color || "var(--mv-svg-ink)", "middle", opts.fontSize || 11.5);
    return null;
  }

  function drawSidePanel(ctx, parent, x, y, w, h, title) {
    ctx.shape(parent, "rect", {
      x: fmt(x, 1),
      y: fmt(y, 1),
      width: fmt(w, 1),
      height: fmt(h, 1),
      rx: 18,
      class: "mv-svg-panel",
      "stroke-width": 2,
    });
    if (title) {
      ctx.shape(
        parent,
        "text",
        {
          x: fmt(x + w / 2, 1),
          y: fmt(y + 24, 1),
          "text-anchor": "middle",
          "font-size": 12,
          "font-weight": 800,
          fill: "var(--mv-svg-muted)",
        },
        title,
      );
    }
  }

  function isoProj(x, y, z, ox = 186, oy = 248, sXY = 48, sZ = 34) {
    return [ox + (x - y) * sXY * 0.88, oy + (x + y) * sXY * 0.42 - z * sZ];
  }

  function marchingContours(ctx, parent, fn, opts = {}) {
    const {
      ox = 180,
      oy = 200,
      sx = 48,
      sy = 48,
      xMin = -3,
      xMax = 3,
      yMin = -3,
      yMax = 3,
      levels = [0.6, 1.2, 1.8, 2.4, 3.0],
      colors = null,
      N = 34,
      strokeWidth = 1.6,
    } = opts;
    const px = (v) => ox + v * sx;
    const py = (v) => oy - v * sy;
    const dx = (xMax - xMin) / N;
    const dy = (yMax - yMin) / N;
    const grid = Array.from({ length: N + 1 }, (_, i) => {
      const xv = xMin + i * dx;
      return Array.from({ length: N + 1 }, (_, j) => {
        const val = fn(xv, yMin + j * dy);
        return Number.isFinite(val) ? val : 0;
      });
    });
    const interp = (a, b, va, vb, L) => {
      const d = vb - va;
      if (Math.abs(d) < 1e-9) return (a + b) * 0.5;
      return a + ((L - va) / d) * (b - a);
    };
    levels.forEach((L, li) => {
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
          const code = (v00 >= L ? 1 : 0) | (v10 >= L ? 2 : 0) | (v11 >= L ? 4 : 0) | (v01 >= L ? 8 : 0);
          if (code === 0 || code === 15) continue;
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
            const vc = fn(x0 + dx * 0.5, y0 + dy * 0.5);
            pairs = vc >= L ? [[3, 2], [0, 1]] : [[3, 0], [1, 2]];
          } else if (code === 10) {
            const vc = fn(x0 + dx * 0.5, y0 + dy * 0.5);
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
        const stroke = colors ? colors[li % colors.length] : li % 2 === 0 ? "var(--mv-svg-green)" : "var(--mv-svg-blue)";
        ctx.shape(parent, "path", {
          d: dPath,
          fill: "none",
          stroke,
          "stroke-opacity": String(0.48 + (li / Math.max(1, levels.length)) * 0.35),
          "stroke-width": strokeWidth,
          "stroke-linecap": "round",
        });
      }
    });
  }

  const GL_NODES = [-0.8611363116, -0.3399810436, 0.3399810436, 0.8611363116];
  const GL_WTS = [0.3478548451, 0.6521451549, 0.6521451549, 0.3478548451];

  function gl4(fn, a, b) {
    const mid = 0.5 * (a + b);
    const half = 0.5 * (b - a);
    let sum = 0;
    for (let i = 0; i < 4; i++) {
      const val = fn(mid + half * GL_NODES[i]);
      if (Number.isFinite(val)) sum += val * GL_WTS[i];
    }
    return sum * half;
  }

  function gl4_2d(fn, x1, x2, y1, y2) {
    const hx = 0.5 * (x2 - x1);
    const mx = 0.5 * (x1 + x2);
    const hy = 0.5 * (y2 - y1);
    const my = 0.5 * (y1 + y2);
    let sum = 0;
    for (let i = 0; i < 4; i++) {
      const xv = mx + hx * GL_NODES[i];
      for (let j = 0; j < 4; j++) {
        const yv = my + hy * GL_NODES[j];
        const val = fn(xv, yv);
        if (Number.isFinite(val)) sum += val * GL_WTS[i] * GL_WTS[j];
      }
    }
    return sum * hx * hy;
  }

  window.BabyMvKit = {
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
    drawSidePanel,
    isoProj,
    marchingContours,
    gl4,
    gl4_2d,
  };

  // =========================================================================
  // UNIT 1 (Ages 3–6): Hiking Hills, Contours & First Surfaces (8 Chapters)
  // =========================================================================

  // 1.1 (Preserved Ch.0): Contour Hill Ladybug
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
        ctx.shape(drawLayer, "text", { x: cx, y: cy + 7, "text-anchor": "middle", "font-size": 19 }, "🏁");
      } else {
        ctx.shape(drawLayer, "text", { x: cx, y: cy - 28, "text-anchor": "middle", "font-size": 18 }, "🌟");
      }

      placeLabel(ctx, drawLayer, cx, cy + 3 * scale + 18, "Contour map: z = 9 − x² − y²", "var(--mv-svg-muted)", "middle", 11.5);
      placeLabel(ctx, drawLayer, cx, cy - 3 * scale - 10, "Hilltop = 9.0", "var(--mv-svg-green)", "middle", 11.5);

      const z = Math.max(0, 9 - x * x - y * y);
      const gx = dist < 3 ? -2 * x : 0;
      const gy = dist < 3 ? -2 * y : 0;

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
      ctx.shape(drawLayer, "line", { x1: sx(-3), y1: sy(0), x2: sx(3), y2: sy(0), stroke: "var(--mv-svg-axis)", "stroke-width": 2 });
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
      ctx.btn("🏁 Jump to Top", () => { x = 0; y = 0; render(); }, { className: "mv-btn-mint" }),
      ctx.btn("🎲 New Spot", () => {
        const ang = (Math.atan2(y, x) + 2.1) % (Math.PI * 2);
        x = 2.1 * Math.cos(ang);
        y = 2.1 * Math.sin(ang);
        ctx.sfx.whoosh();
        render();
      }, { className: "mv-btn-sky" }),
      ctx.btn("↺ Reset", () => { x = 1.9; y = 1.1; celebrated = false; ctx.sfx.pop(); render(); }, { className: "mv-btn-amber" }),
    ]);

    render();
  }

  // 1.2 (3-6): Steepest Uphill Compass Arrow
  function mountUphillCompassArrow(ctx) {
    const svg = ctx.svg("Mountain goat with draggable compass pointer aiming straight uphill", "0 0 640 400");
    ctx.stage.append(svg);

    let gx = -1.3;
    let gy = -0.7;
    let aimAng = 0.2;
    let hillId = "peak";
    let locked = false;

    const ox = 186;
    const cy = 200;
    const sc = 48;
    const px = (v) => ox + v * sc;
    const py = (v) => cy - v * sc;

    const hillZ = (x, y) => {
      if (hillId === "peak") return 5 * Math.exp(-(x * x + y * y) / 3.4);
      return 4.5 * Math.exp(-((x - 0.8) ** 2 + (y - 0.5) ** 2) / 2.6) + 2.2 * Math.exp(-((x + 1.2) ** 2 + (y + 0.8) ** 2) / 2.0);
    };
    const hillGrad = (x, y) => {
      const h = 1e-3;
      return [(hillZ(x + h, y) - hillZ(x - h, y)) / (2 * h), (hillZ(x, y + h) - hillZ(x, y - h)) / (2 * h)];
    };

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const goat = ctx.handle(handleLayer, px(gx), py(gy), {
      color: "var(--mv-svg-coral)",
      r: 15,
      hitR: 26,
      label: "🐐",
      pulse: true,
      attrs: { "aria-label": "Drag mountain goat on the hill" },
      onDrag: {
        onMove: (mx, my) => {
          gx = clamp((mx - ox) / sc, -2.5, 2.5);
          gy = clamp((cy - my) / sc, -2.5, 2.5);
          render();
        },
      },
    });

    const aimHandle = ctx.handle(handleLayer, px(gx + 1.1 * Math.cos(aimAng)), py(gy + 1.1 * Math.sin(aimAng)), {
      color: "var(--mv-svg-amber-stroke)",
      r: 13,
      hitR: 26,
      label: "🧭",
      attrs: { "aria-label": "Spin compass needle uphill" },
      onDrag: {
        onMove: (mx, my) => {
          const dx = (mx - px(gx)) / sc;
          const dy = (py(gy) - my) / sc;
          if (Math.hypot(dx, dy) > 0.08) {
            aimAng = Math.atan2(dy, dx);
            render();
          }
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      marchingContours(ctx, drawLayer, hillZ, {
        ox, oy: cy, sx: sc, sy: sc, xMin: -2.8, xMax: 2.8, yMin: -2.8, yMax: 2.8,
        levels: [0.8, 1.6, 2.4, 3.2, 4.0],
      });
      drawGrid(ctx, drawLayer, { ox, oy: cy, sx: sc, sy: sc, xMin: -2, xMax: 2, yMin: -2, yMax: 2 });

      const [ux, uy] = hillGrad(gx, gy);
      const uMag = Math.hypot(ux, uy);
      const trueAng = Math.atan2(uy, ux);
      const aimX = Math.cos(aimAng);
      const aimY = Math.sin(aimAng);
      const align = uMag > 0.05 ? (ux * aimX + uy * aimY) / uMag : 1;
      const isUp = align > 0.94;

      if (uMag > 0.05) {
        drawArrow(ctx, drawLayer, px(gx), py(gy), px(gx + (ux / uMag) * 1.1), py(gy + (uy / uMag) * 1.1), "var(--mv-svg-green)", { width: 5, opacity: 0.45 });
      }
      drawArrow(ctx, drawLayer, px(gx), py(gy), px(gx + 1.1 * aimX), py(gy + 1.1 * aimY), isUp ? "var(--mv-svg-green)" : "var(--mv-svg-coral)", { width: 4 });

      drawSidePanel(ctx, drawLayer, 368, 42, 248, 316, "Uphill Compass Meter");
      const zNow = hillZ(gx, gy);
      const barPct = clamp((align + 1) * 0.5, 0, 1);
      ctx.shape(drawLayer, "rect", { x: 398, y: 122, width: 188, height: 18, rx: 9, fill: "var(--mv-svg-grid)" });
      ctx.shape(drawLayer, "rect", {
        x: 398,
        y: 122,
        width: fmt(barPct * 188, 1),
        height: 18,
        rx: 9,
        fill: isUp ? "var(--mv-svg-green)" : align > 0 ? "var(--mv-svg-amber-stroke)" : "var(--mv-svg-coral)",
      });
      placeLabel(ctx, drawLayer, 492, 106, `Uphill Match: ${Math.round(barPct * 100)}%`, isUp ? "var(--mv-svg-green)" : "var(--mv-svg-ink)", "middle", 12.5);
      placeLabel(ctx, drawLayer, 492, 184, isUp ? "🐐 Straight Uphill!" : align > 0 ? "Almost! Turn toward green" : "Uh-oh, pointing downhill!", isUp ? "var(--mv-svg-green)" : "var(--mv-svg-amber)", "middle", 12);

      // Visual height pillar
      const hBar = clamp((zNow / 5) * 110, 8, 110);
      ctx.shape(drawLayer, "rect", { x: 468, y: 318 - hBar, width: 48, height: hBar, rx: 10, fill: "var(--mv-svg-green)" });
      placeLabel(ctx, drawLayer, 492, 340, `Hill Height: ${fmt(zNow, 2)}`, "var(--mv-svg-ink)", "middle", 12);

      moveHandle(goat, px(gx), py(gy));
      moveHandle(aimHandle, px(gx + 1.1 * aimX), py(gy + 1.1 * aimY));

      if (isUp && !locked) {
        locked = true;
        ctx.sfx.win();
      } else if (!isUp) {
        locked = false;
      }

      ctx.status(isUp ? "🌟 Compass locked straight uphill!" : "Spin 🧭 until it matches the green uphill path!", isUp ? "good" : "");
      addReadout(ctx, [
        ["Goat Spot", `(${fmt(gx, 1)}, ${fmt(gy, 1)})`],
        ["Height", fmt(zNow, 2), "var(--mv-svg-green)"],
        ["Steepness", fmt(uMag, 2), "var(--mv-svg-amber)"],
      ]);
    }

    const chips = ctx.chipGroup([["peak", "⛰️ One Big Hill"], ["twin", "⛰️ Twin Hills"]], hillId, (v) => {
      hillId = v;
      render();
    });
    ctx.controls.append(chips);
    ctrlRow(ctx, [
      ctx.btn("🧭 Snap Uphill", () => {
        const [ux, uy] = hillGrad(gx, gy);
        aimAng = Math.atan2(uy, ux);
        ctx.sfx.win();
        render();
      }, { className: "mv-btn-mint" }),
      ctx.btn("↺ Reset", () => {
        gx = -1.3; gy = -0.7; aimAng = 0.2; hillId = "peak"; chips.setValue("peak"); locked = false;
        ctx.sfx.pop(); render();
      }, { className: "mv-btn-sky" }),
    ]);

    render();
  }

  // 1.3 (3-6): Flat Lake vs Ridge
  function mountFlatLakeVsRidge(ctx) {
    const svg = ctx.svg("Marble rolling on flat lake versus tilted ridge surface", "0 0 640 400");
    ctx.stage.append(svg);

    let mode = "lake-ridge"; // "lake-ridge", "flat-pond", "bowl"
    let mx = -1.2;
    let my = 0.4;
    let vx = 0;
    let vy = 0;
    let animId = null;

    const ox = 186;
    const cy = 200;
    const sc = 48;
    const px = (v) => ox + v * sc;
    const py = (v) => cy - v * sc;

    function heightFn(x, y) {
      if (mode === "flat-pond") return 1.0;
      if (mode === "bowl") return 0.45 * (x * x + y * y);
      // Left half x < 0.1 is a flat blue lake (z = 1.0); right half rises as a mossy ridge!
      return x <= 0.1 ? 1.0 : 1.0 + 1.15 * (x - 0.1) + 0.15 * y * y;
    }

    function slopeFn(x, y) {
      if (mode === "flat-pond") return [0, 0];
      if (mode === "bowl") return [0.9 * x, 0.9 * y];
      if (x <= 0.1) return [0, 0];
      return [1.15, 0.3 * y];
    }

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const ball = ctx.handle(handleLayer, px(mx), py(my), {
      color: "var(--mv-svg-coral)",
      r: 14,
      hitR: 26,
      label: "⚽",
      pulse: true,
      attrs: { "aria-label": "Drop marble on lake or ridge" },
      onDrag: {
        onStart: () => {
          vx = 0; vy = 0;
        },
        onMove: (sx, sy) => {
          mx = clamp((sx - ox) / sc, -2.5, 2.5);
          my = clamp((cy - sy) / sc, -2.5, 2.5);
          vx = 0; vy = 0;
          render();
        },
        onEnd: () => startRoll(),
      },
    });

    function startRoll() {
      if (animId) return;
      const tick = () => {
        const [gx, gy] = slopeFn(mx, my);
        vx = (vx - gx * 0.045) * 0.94;
        vy = (vy - gy * 0.045) * 0.94;
        mx = clamp(mx + vx, -2.5, 2.5);
        my = clamp(my + vy, -2.5, 2.5);
        render();
        if (Math.hypot(vx, vy) > 0.008 || Math.hypot(gx, gy) > 0.05) {
          if (Math.abs(mx) >= 2.49 && Math.hypot(vx, vy) < 0.02) {
            animId = null;
            return;
          }
          if (Math.hypot(gx, gy) < 0.01 && Math.hypot(vx, vy) < 0.01) {
            animId = null;
            return;
          }
          animId = requestAnimationFrame(tick);
        } else {
          animId = null;
        }
      };
      animId = requestAnimationFrame(tick);
    }

    ctx.onCleanup(() => { if (animId) cancelAnimationFrame(animId); });

    function render() {
      drawLayer.replaceChildren();

      if (mode === "lake-ridge") {
        ctx.shape(drawLayer, "rect", {
          x: px(-2.6), y: py(2.6), width: (0.1 + 2.6) * sc, height: 5.2 * sc, rx: 10,
          fill: "var(--mv-svg-blue-fill)", stroke: "var(--mv-svg-blue)", "stroke-width": 1.5,
        });
        ctx.shape(drawLayer, "rect", {
          x: px(0.1), y: py(2.6), width: 2.5 * sc, height: 5.2 * sc, rx: 10,
          fill: "var(--mv-svg-green-fill)", stroke: "var(--mv-svg-green)", "stroke-width": 1.5,
        });
        callout(ctx, drawLayer, px(-1.25), py(2.15), "Flat Lake", { stroke: "var(--mv-svg-blue)", fontSize: 11.5 });
        callout(ctx, drawLayer, px(1.35), py(2.15), "Steep Ridge", { stroke: "var(--mv-svg-green)", fontSize: 11.5 });
      } else if (mode === "flat-pond") {
        ctx.shape(drawLayer, "rect", {
          x: px(-2.6), y: py(2.6), width: 5.2 * sc, height: 5.2 * sc, rx: 14,
          fill: "var(--mv-svg-blue-fill)", stroke: "var(--mv-svg-blue)", "stroke-width": 2,
        });
        callout(ctx, drawLayer, ox, py(2.15), "Calm Flat Pond (slope = 0)", { stroke: "var(--mv-svg-blue)", fontSize: 11.5 });
      } else {
        marchingContours(ctx, drawLayer, heightFn, {
          ox, oy: cy, sx: sc, sy: sc, xMin: -2.6, xMax: 2.6, yMin: -2.6, yMax: 2.6,
          levels: [0.5, 1.2, 2.0, 3.0, 4.0],
        });
      }

      drawGrid(ctx, drawLayer, { ox, oy: cy, sx: sc, sy: sc, xMin: -2, xMax: 2, yMin: -2, yMax: 2 });

      const [gx, gy] = slopeFn(mx, my);
      const slope = Math.hypot(gx, gy);
      const z = heightFn(mx, my);

      if (slope > 0.05) {
        drawArrow(ctx, drawLayer, px(mx), py(my), px(mx - gx * 0.6), py(my - gy * 0.6), "var(--mv-svg-amber-stroke)", { width: 4.5 });
      }

      drawSidePanel(ctx, drawLayer, 368, 42, 248, 316, "Side Slice Profile");
      const sx = (v) => 492 + v * 38;
      const sy = (zv) => 300 - zv * 36;
      const pts = [];
      for (let i = -24; i <= 24; i++) {
        const xv = (i / 24) * 2.5;
        pts.push([sx(xv), sy(clamp(heightFn(xv, my), 0, 5))]);
      }
      ctx.shape(drawLayer, "line", { x1: sx(-2.5), y1: sy(0), x2: sx(2.5), y2: sy(0), stroke: "var(--mv-svg-axis)", "stroke-width": 1.8 });
      ctx.shape(drawLayer, "polyline", { points: pts.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(" "), fill: "none", stroke: "var(--mv-svg-green)", "stroke-width": 3.5 });
      ctx.shape(drawLayer, "circle", { cx: sx(mx), cy: sy(clamp(z, 0, 5)), r: 7, fill: "var(--mv-svg-coral)" });
      placeLabel(ctx, drawLayer, 492, 336, slope < 0.04 ? "Flat! Marble sits still" : `Tilted! Slope = ${fmt(slope, 2)}`, slope < 0.04 ? "var(--mv-svg-blue)" : "var(--mv-svg-amber)", "middle", 12);

      moveHandle(ball, px(mx), py(my));

      ctx.status(slope < 0.04 ? "Calm flat lake! Zero slope keeps the ball still." : `Rolling down the ridge! Slope = ${fmt(slope, 2)}`, slope < 0.04 ? "good" : "");
      addReadout(ctx, [
        ["Zone", slope < 0.04 ? "Flat Lake" : "Tilted Slope"],
        ["Height z", fmt(z, 2), "var(--mv-svg-green)"],
        ["Slope |∇z|", fmt(slope, 2), "var(--mv-svg-amber)"],
      ]);
    }

    const chips = ctx.chipGroup([["lake-ridge", "🏞️ Lake & Ridge"], ["flat-pond", "💧 Flat Pond"], ["bowl", "🥣 Bowl"]], mode, (v) => {
      mode = v; vx = 0; vy = 0; render();
    });
    ctx.controls.append(chips);
    ctrlRow(ctx, [
      ctx.btn("⛰️ Place on Ridge", () => { mx = 1.9; my = 0.7; vx = 0; vy = 0; ctx.sfx.whoosh(); render(); startRoll(); }, { className: "mv-btn-amber" }),
      ctx.btn("💧 Place on Lake", () => { mx = -1.4; my = 0.0; vx = 0; vy = 0; ctx.sfx.chime(); render(); }, { className: "mv-btn-sky" }),
    ]);

    render();
  }

  // 1.4 (3-6): Two-Knob Etch-A-Sketch Surface
  function mountTwoKnobEtchSurface(ctx) {
    const svg = ctx.svg("Two-knob Etch-A-Sketch board tracing a path over a height surface", "0 0 640 400");
    ctx.stage.append(svg);

    let x = -0.8;
    let y = 0.6;
    const trail = [[x, y]];

    const ox = 186;
    const cy = 175;
    const sc = 42;
    const px = (v) => ox + v * sc;
    const py = (v) => cy - v * sc;

    const surfaceZ = (xv, yv) => 3.5 + 1.8 * Math.sin(xv * 1.1) * Math.cos(yv * 1.1) + 0.35 * xv;

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    function pushPoint(nx, ny) {
      x = clamp(nx, -2.5, 2.5);
      y = clamp(ny, -2.5, 2.5);
      const last = trail[trail.length - 1];
      if (!last || Math.hypot(x - last[0], y - last[1]) > 0.06) {
        trail.push([x, y]);
        if (trail.length > 90) trail.shift();
      }
      render();
    }

    // Two rotary-style drag handles: X knob at bottom-left, Y knob at bottom-right of board
    const xKnobOx = 98;
    const knobY = 342;
    const yKnobOx = 274;
    const knobR = 32;

    const xKnob = ctx.handle(handleLayer, xKnobOx + (x / 2.5) * 20, knobY, {
      color: "var(--mv-svg-blue)",
      r: 14,
      hitR: 26,
      label: "X",
      attrs: { "aria-label": "Turn East-West X knob" },
      onDrag: {
        onMove: (mx) => {
          const nx = clamp(((mx - xKnobOx) / 20) * 2.5, -2.5, 2.5);
          pushPoint(nx, y);
        },
      },
    });

    const yKnob = ctx.handle(handleLayer, yKnobOx, knobY - (y / 2.5) * 20, {
      color: "var(--mv-svg-coral)",
      r: 14,
      hitR: 26,
      label: "Y",
      attrs: { "aria-label": "Turn North-South Y knob" },
      onDrag: {
        onMove: (_mx, my) => {
          const ny = clamp(((knobY - my) / 20) * 2.5, -2.5, 2.5);
          pushPoint(x, ny);
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();

      // Etch-a-sketch frame
      ctx.shape(drawLayer, "rect", {
        x: 34, y: 22, width: 304, height: 356, rx: 24,
        fill: "var(--mv-svg-coral-fill)", stroke: "var(--mv-svg-coral)", "stroke-width": 2.5,
      });
      ctx.shape(drawLayer, "rect", {
        x: 56, y: 42, width: 260, height: 264, rx: 14,
        class: "mv-svg-panel", "stroke-width": 2,
      });

      marchingContours(ctx, drawLayer, surfaceZ, {
        ox, oy: cy, sx: sc, sy: sc, xMin: -2.6, xMax: 2.6, yMin: -2.6, yMax: 2.6,
        levels: [1.5, 2.5, 3.5, 4.5, 5.5], N: 28,
      });
      drawGrid(ctx, drawLayer, { ox, oy: cy, sx: sc, sy: sc, xMin: -2, xMax: 2, yMin: -2, yMax: 2, showLabels: false });

      if (trail.length > 1) {
        ctx.shape(drawLayer, "polyline", {
          points: trail.map(([tx, ty]) => `${px(tx).toFixed(1)},${py(ty).toFixed(1)}`).join(" "),
          fill: "none",
          stroke: "var(--mv-svg-ink)",
          "stroke-width": 3,
          "stroke-linecap": "round",
          "stroke-linejoin": "round",
        });
      }
      ctx.shape(drawLayer, "circle", { cx: px(x), cy: py(y), r: 6.5, fill: "var(--mv-svg-amber-stroke)", stroke: "var(--mv-svg-panel)", "stroke-width": 2 });

      // Knob rings
      ctx.shape(drawLayer, "circle", { cx: xKnobOx, cy: knobY, r: knobR, fill: "var(--mv-svg-panel)", stroke: "var(--mv-svg-blue)", "stroke-width": 2 });
      ctx.shape(drawLayer, "circle", { cx: yKnobOx, cy: knobY, r: knobR, fill: "var(--mv-svg-panel)", stroke: "var(--mv-svg-coral)", "stroke-width": 2 });
      placeLabel(ctx, drawLayer, 186, 346, "Two Knobs = (x, y)", "var(--mv-svg-ink)", "middle", 11);

      // Right panel: height tower
      drawSidePanel(ctx, drawLayer, 366, 32, 248, 336, "Live Mountain Height");
      const z = surfaceZ(x, y);
      const maxZ = 6.2;
      const barH = clamp((z / maxZ) * 200, 12, 200);
      ctx.shape(drawLayer, "rect", { x: 454, y: 298 - 200, width: 72, height: 200, rx: 14, fill: "var(--mv-svg-grid)" });
      ctx.shape(drawLayer, "rect", { x: 454, y: 298 - barH, width: 72, height: barH, rx: 14, fill: "var(--mv-svg-green)" });
      placeLabel(ctx, drawLayer, 490, 298 - barH - 10, `z = ${fmt(z, 2)}`, "var(--mv-svg-green)", "middle", 13);
      placeLabel(ctx, drawLayer, 490, 334, `x = ${fmt(x, 1)} · y = ${fmt(y, 1)}`, "var(--mv-svg-ink)", "middle", 12);

      moveHandle(xKnob, xKnobOx + (x / 2.5) * 20, knobY);
      moveHandle(yKnob, yKnobOx, knobY - (y / 2.5) * 20);

      ctx.status(`Knobs at (${fmt(x, 1)}, ${fmt(y, 1)}) → Height z = ${fmt(z, 2)}`);
      addReadout(ctx, [
        ["East–West x", fmt(x, 1), "var(--mv-svg-blue)"],
        ["North–South y", fmt(y, 1), "var(--mv-svg-coral)"],
        ["Height z(x,y)", fmt(z, 2), "var(--mv-svg-green)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("◀ X", () => { ctx.sfx.pop(); pushPoint(x - 0.5, y); }, { className: "mv-btn-sky" }),
      ctx.btn("X ▶", () => { ctx.sfx.pop(); pushPoint(x + 0.5, y); }, { className: "mv-btn-sky" }),
      ctx.btn("▼ Y", () => { ctx.sfx.pop(); pushPoint(x, y - 0.5); }, { className: "mv-btn-coral" }),
      ctx.btn("▲ Y", () => { ctx.sfx.pop(); pushPoint(x, y + 0.5); }, { className: "mv-btn-coral" }),
    ]);
    ctrlRow(ctx, [
      ctx.btn("🧹 Shake Clear", () => { trail.length = 0; trail.push([x, y]); ctx.sfx.whoosh(); render(); }, { className: "mv-btn-amber" }),
      ctx.btn("↺ Center", () => { x = 0; y = 0; trail.length = 0; trail.push([0, 0]); ctx.sfx.pop(); render(); }, { className: "mv-btn-mint" }),
    ]);

    render();
  }

  // 1.5 (3-6): Rain Runoff Paths
  function mountRainRunoffPaths(ctx) {
    const svg = ctx.svg("Raincloud dropping water droplets onto hills into valley puddles", "0 0 640 400");
    ctx.stage.append(svg);

    let cloudX = -0.8;
    let cloudY = 0.85;
    let mapKind = "valley"; // "valley" (two hills + middle pond) or "cone"
    let drops = [];
    let animId = null;

    const ox = 186;
    const cy = 200;
    const sc = 48;
    const px = (v) => ox + v * sc;
    const py = (v) => cy - v * sc;

    const terrain = (x, y) => {
      if (mapKind === "cone") return Math.max(0, 4.5 - 0.65 * (x * x + y * y));
      const h1 = 3.8 * Math.exp(-((x + 1.4) ** 2 + (y - 0.7) ** 2) / 1.4);
      const h2 = 3.4 * Math.exp(-((x - 1.3) ** 2 + (y + 0.8) ** 2) / 1.4);
      const bowl = 0.28 * (x * x + y * y);
      return h1 + h2 + bowl;
    };

    const grad = (x, y) => {
      const h = 1e-3;
      return [(terrain(x + h, y) - terrain(x - h, y)) / (2 * h), (terrain(x, y + h) - terrain(x, y - h)) / (2 * h)];
    };

    const bgLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const dropLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const cloud = ctx.handle(handleLayer, px(cloudX), py(cloudY), {
      color: "var(--mv-svg-blue)",
      r: 17,
      hitR: 26,
      label: "☁️",
      pulse: true,
      attrs: { "aria-label": "Drag raincloud to pour droplets" },
      onDrag: {
        onMove: (mx, my) => {
          cloudX = clamp((mx - ox) / sc, -2.4, 2.4);
          cloudY = clamp((cy - my) / sc, -2.4, 2.4);
          renderDrops();
        },
        onEnd: () => spawnRain(cloudX, cloudY),
      },
    });

    function spawnRain(x0, y0) {
      for (let k = 0; k < 4; k++) {
        const jx = x0 + (Math.random() - 0.5) * 0.4;
        const jy = y0 + (Math.random() - 0.5) * 0.4;
        drops.push({ pts: [[jx, jy]], vx: 0, vy: 0, settled: false });
      }
      if (drops.length > 20) drops = drops.slice(-20);
      ctx.sfx.tone(420, 0.08);
      startAnim();
    }

    function startAnim() {
      if (animId) return;
      const tick = () => {
        let active = false;
        for (const d of drops) {
          if (d.settled) continue;
          const p = d.pts[d.pts.length - 1];
          const [gx, gy] = grad(p[0], p[1]);
          const mag = Math.hypot(gx, gy);
          if (mag < 0.08 || d.pts.length > 55) {
            d.settled = true;
            continue;
          }
          const nx = clamp(p[0] - (gx / mag) * 0.1, -2.6, 2.6);
          const ny = clamp(p[1] - (gy / mag) * 0.1, -2.6, 2.6);
          d.pts.push([nx, ny]);
          active = true;
        }
        renderDrops();
        if (active) animId = requestAnimationFrame(tick);
        else animId = null;
      };
      animId = requestAnimationFrame(tick);
    }

    ctx.onCleanup(() => { if (animId) cancelAnimationFrame(animId); });

    function drawBg() {
      bgLayer.replaceChildren();
      marchingContours(ctx, bgLayer, terrain, {
        ox, oy: cy, sx: sc, sy: sc, xMin: -2.6, xMax: 2.6, yMin: -2.6, yMax: 2.6,
        levels: [0.8, 1.5, 2.2, 3.0, 3.8], N: 30,
      });
      drawGrid(ctx, bgLayer, { ox, oy: cy, sx: sc, sy: sc, xMin: -2, xMax: 2, yMin: -2, yMax: 2 });
      drawSidePanel(ctx, bgLayer, 368, 42, 248, 316, "Valley Puddle Catcher");
    }

    function renderDrops() {
      dropLayer.replaceChildren();
      let settledCount = 0;
      for (const d of drops) {
        if (d.settled) settledCount++;
        if (d.pts.length > 1) {
          ctx.shape(dropLayer, "polyline", {
            points: d.pts.map((p) => `${px(p[0]).toFixed(1)},${py(p[1]).toFixed(1)}`).join(" "),
            fill: "none",
            stroke: "var(--mv-svg-blue)",
            "stroke-width": 2.6,
            "stroke-linecap": "round",
            "stroke-opacity": "0.75",
          });
        }
        const tip = d.pts[d.pts.length - 1];
        ctx.shape(dropLayer, "circle", { cx: px(tip[0]), cy: py(tip[1]), r: 5, fill: "var(--mv-svg-blue)" });
      }

      const zHere = terrain(cloudX, cloudY);
      const puddleLevel = Math.min(180, settledCount * 14 + 16);
      ctx.shape(dropLayer, "rect", { x: 422, y: 310 - puddleLevel, width: 140, height: puddleLevel, rx: 14, fill: "var(--mv-svg-blue-fill)", stroke: "var(--mv-svg-blue)", "stroke-width": 2 });
      placeLabel(ctx, dropLayer, 492, 108, `Cloud Height: ${fmt(zHere, 2)}`, "var(--mv-svg-ink)", "middle", 12);
      placeLabel(ctx, dropLayer, 492, 336, `${settledCount} drops in valley`, "var(--mv-svg-blue)", "middle", 12);

      moveHandle(cloud, px(cloudX), py(cloudY));
      ctx.status(`Poured ${drops.length} raindrops · ${settledCount} reached low valley!`);
      addReadout(ctx, [
        ["Cloud (x, y)", `(${fmt(cloudX, 1)}, ${fmt(cloudY, 1)})`],
        ["Ground Height", fmt(zHere, 2), "var(--mv-svg-green)"],
        ["Puddle Drops", String(settledCount), "var(--mv-svg-blue)"],
      ]);
    }

    const chips = ctx.chipGroup([["valley", "🏞️ Valley & Hills"], ["cone", "🌋 Big Dome"]], mapKind, (v) => {
      mapKind = v; drops = []; drawBg(); spawnRain(cloudX, cloudY);
    });
    ctx.controls.append(chips);
    ctrlRow(ctx, [
      ctx.btn("🌧️ Pour Rain", () => spawnRain(cloudX, cloudY), { className: "mv-btn-sky" }),
      ctx.btn("🧹 Dry Puddle", () => { drops = []; ctx.sfx.pop(); renderDrops(); }, { className: "mv-btn-mint" }),
    ]);

    drawBg();
    spawnRain(cloudX, cloudY);
  }

  // 1.6 (3-6): Sandbox Volume Blocks
  function mountSandboxVolumeBlocks(ctx) {
    const svg = ctx.svg("Isometric 4x4 sandbox of stacked blocks showing total volume", "0 0 640 400");
    ctx.stage.append(svg);

    let heights = [
      [1, 1, 2, 2],
      [1, 2, 3, 2],
      [2, 3, 4, 3],
      [1, 2, 3, 2],
    ];
    let selR = 2;
    let selC = 2;

    const ox = 220;
    const oy = 290;
    const bSc = 42;
    const zSc = 28;
    const iso = (x, y, z) => [ox + (x - y) * bSc * 0.88, oy - (x + y) * bSc * 0.44 - z * zSc];
    const polyStr = (pts) => pts.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(" ");

    const drawLayer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});

    const scoopHandle = ctx.handle(handleLayer, iso(selR + 0.5, selC + 0.5, heights[selR][selC])[0], iso(selR + 0.5, selC + 0.5, heights[selR][selC])[1], {
      color: "var(--mv-svg-coral)",
      r: 13,
      hitR: 26,
      label: "⛏️",
      pulse: true,
      attrs: { "aria-label": "Drag height shovel on selected sand tower" },
      onDrag: {
        onMove: (_mx, my) => {
          const basePos = iso(selR + 0.5, selC + 0.5, 0);
          const nextH = clamp(Math.round((basePos[1] - my) / zSc), 1, 5);
          if (nextH !== heights[selR][selC]) {
            heights[selR][selC] = nextH;
            ctx.sfx.tone(240 + nextH * 55, 0.06);
            render();
          }
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      let totalBlocks = 0;

      const cells = [];
      for (let r = 0; r < 4; r++) {
        for (let c = 0; c < 4; c++) {
          const h = heights[r][c];
          totalBlocks += h;
          cells.push({ r, c, h, depth: r + c });
        }
      }
      cells.sort((a, b) => b.depth - a.depth);

      for (const cell of cells) {
        const { r, c, h } = cell;
        const isSel = r === selR && c === selC;
        const topPts = [iso(r, c, h), iso(r + 1, c, h), iso(r + 1, c + 1, h), iso(r, c + 1, h)];
        const f1 = [iso(r, c, 0), iso(r + 1, c, 0), iso(r + 1, c, h), iso(r, c, h)];
        const f2 = [iso(r, c, 0), iso(r, c + 1, 0), iso(r, c + 1, h), iso(r, c, h)];
        ctx.shape(drawLayer, "polygon", { points: polyStr(f1), fill: "var(--mv-svg-amber-fill)", stroke: "var(--mv-svg-amber-stroke)", "stroke-width": 1.2 });
        ctx.shape(drawLayer, "polygon", { points: polyStr(f2), fill: "var(--mv-svg-green-fill)", stroke: "var(--mv-svg-green)", "stroke-width": 1.2 });
        const topPoly = ctx.shape(drawLayer, "polygon", {
          points: polyStr(topPts),
          fill: isSel ? "var(--mv-svg-coral-fill)" : "var(--mv-svg-amber)",
          "fill-opacity": isSel ? "0.95" : "0.28",
          stroke: isSel ? "var(--mv-svg-coral)" : "var(--mv-svg-amber-stroke)",
          "stroke-width": isSel ? 2.6 : 1.3,
          style: "cursor:pointer",
        });
        topPoly.addEventListener("pointerdown", () => {
          selR = r;
          selC = c;
          ctx.sfx.pop();
          render();
        });
      }

      drawSidePanel(ctx, drawLayer, 434, 42, 186, 316, "Sandbox Block Count");
      const barH = clamp((totalBlocks / 80) * 180, 14, 180);
      ctx.shape(drawLayer, "rect", { x: 488, y: 292 - 180, width: 78, height: 180, rx: 12, fill: "var(--mv-svg-grid)" });
      ctx.shape(drawLayer, "rect", { x: 488, y: 292 - barH, width: 78, height: barH, rx: 12, fill: "var(--mv-svg-amber-stroke)" });
      callout(ctx, drawLayer, 527, 292 - barH - 12, `${totalBlocks} blocks`, { stroke: "var(--mv-svg-amber-stroke)", fontSize: 12 });
      placeLabel(ctx, drawLayer, 527, 330, `Tile (${selR + 1},${selC + 1}): h = ${heights[selR][selC]}`, "var(--mv-svg-ink)", "middle", 12);

      const topCenter = iso(selR + 0.5, selC + 0.5, heights[selR][selC]);
      moveHandle(scoopHandle, topCenter[0], topCenter[1]);

      ctx.status(`Total Sandbox Volume = ${totalBlocks} blocks (Tile (${selR + 1},${selC + 1}) = ${heights[selR][selC]})`);
      addReadout(ctx, [
        ["Selected Tile", `(${selR + 1}, ${selC + 1})`],
        ["Tile Height", String(heights[selR][selC]), "var(--mv-svg-coral)"],
        ["Total Blocks", String(totalBlocks), "var(--mv-svg-amber)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("➕ Stack +1", () => { heights[selR][selC] = clamp(heights[selR][selC] + 1, 1, 5); ctx.sfx.tone(360, 0.06); render(); }, { className: "mv-btn-amber" }),
      ctx.btn("➖ Scoop −1", () => { heights[selR][selC] = clamp(heights[selR][selC] - 1, 1, 5); ctx.sfx.tone(240, 0.06); render(); }, { className: "mv-btn-sky" }),
    ]);
    ctrlRow(ctx, [
      ctx.btn("🏰 Sand Castle", () => {
        heights = [[1, 2, 2, 1], [2, 4, 4, 2], [2, 4, 4, 2], [1, 2, 2, 1]];
        ctx.sfx.chime(); render();
      }, { className: "mv-btn-mint" }),
      ctx.btn("📐 Flat Ramp", () => {
        heights = [[1, 1, 1, 1], [2, 2, 2, 2], [3, 3, 3, 3], [4, 4, 4, 4]];
        ctx.sfx.whoosh(); render();
      }, { className: "mv-btn-violet" }),
    ]);

    render();
  }

  // 1.7 (Preserved 3-6): Cross-Section Slicer & Tent Pole Surface
  function mountCrossSectionSlicer(ctx) {
    const svg = ctx.svg("Slice plane across contour map with live 2D parabolic or tent profile", "0 0 640 400");
    ctx.stage.append(svg);

    let axis = "y";
    let shapeMode = "dome"; // "dome", "tent", "bowl"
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
      if (shapeMode === "tent") return Math.max(0, 9 - 3 * Math.hypot(x, y));
      return Math.min(9, x * x + y * y);
    }

    function render() {
      drawLayer.replaceChildren();

      const radii = [2.8, 2.3, 1.8, 1.3, 0.8];
      for (let i = 0; i < radii.length; i++) {
        const r = radii[i];
        const col = shapeMode === "bowl" ? "var(--mv-svg-blue)" : shapeMode === "tent" ? "var(--mv-svg-amber-stroke)" : "var(--mv-svg-green)";
        const fill = shapeMode === "bowl" ? "var(--mv-svg-blue-fill)" : shapeMode === "tent" ? "var(--mv-svg-amber-fill)" : "var(--mv-svg-green-fill)";
        ctx.shape(drawLayer, "circle", {
          cx,
          cy,
          r: r * scale,
          fill,
          "fill-opacity": shapeMode === "bowl" ? String(0.45 - i * 0.07) : String(0.18 + i * 0.08),
          stroke: col,
          "stroke-opacity": "0.55",
          "stroke-width": 1.5,
        });
      }

      drawGrid(ctx, drawLayer, { ox: cx, oy: cy, sx: scale, sy: scale, xMin: -3, xMax: 3, yMin: -3, yMax: 3 });

      if (axis === "y") {
        ctx.shape(drawLayer, "line", { x1: cx - 3 * scale, y1: py(cVal), x2: cx + 3 * scale, y2: py(cVal), stroke: "var(--mv-svg-coral)", "stroke-width": 3.5 });
        moveHandle(knifeHandle, px(-2.2), py(cVal));
      } else {
        ctx.shape(drawLayer, "line", { x1: px(cVal), y1: cy - 3 * scale, x2: px(cVal), y2: cy + 3 * scale, stroke: "var(--mv-svg-coral)", "stroke-width": 3.5 });
        moveHandle(knifeHandle, px(cVal), py(2.2));
      }

      const panelX = 344;
      const panelY = 44;
      const panelW = 272;
      const panelH = 312;
      drawSidePanel(ctx, drawLayer, panelX, panelY, panelW, panelH, `Slice: ${axis} = ${fmt(cVal, 1)}`);

      const sx = (v) => panelX + panelW / 2 + v * 37;
      const sy = (zv) => panelY + panelH - 54 - zv * 21;

      const pts = [];
      for (let i = 0; i <= 50; i++) {
        const t = -3 + (i * 6) / 50;
        const z = axis === "y" ? evalZ(t, cVal) : evalZ(cVal, t);
        pts.push([sx(t), sy(z)]);
      }

      ctx.shape(drawLayer, "polygon", {
        points: `${sx(-3).toFixed(1)},${sy(0).toFixed(1)} ${pts.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(" ")} ${sx(3).toFixed(1)},${sy(0).toFixed(1)}`,
        fill: shapeMode === "bowl" ? "var(--mv-svg-blue-fill)" : shapeMode === "tent" ? "var(--mv-svg-amber-fill)" : "var(--mv-svg-green-fill)",
      });
      ctx.shape(drawLayer, "line", { x1: sx(-3), y1: sy(0), x2: sx(3), y2: sy(0), stroke: "var(--mv-svg-axis)", "stroke-width": 2 });
      ctx.shape(drawLayer, "polyline", {
        points: pts.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(" "),
        fill: "none",
        stroke: "var(--mv-svg-coral)",
        "stroke-width": 3.5,
        "stroke-linecap": "round",
      });

      const extremumVal = shapeMode === "dome" ? Math.max(0, 9 - cVal * cVal) : shapeMode === "tent" ? Math.max(0, 9 - 3 * Math.abs(cVal)) : Math.min(9, cVal * cVal);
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
        `${shapeMode === "bowl" ? "Floor" : "Peak"} along ${varLabel}: z = ${fmt(extremumVal, 2)}`,
        "var(--mv-svg-ink)",
        "middle",
        13,
      );

      ctx.status(`Slice ${axis} = ${fmt(cVal, 1)} · ${shapeMode === "bowl" ? "Floor" : "Peak"} z = ${fmt(extremumVal, 2)}`);
      addReadout(ctx, [
        ["Slice Plane", `${axis} = ${fmt(cVal, 1)}`, "var(--mv-svg-coral)"],
        ["Surface", shapeMode === "dome" ? "9 − x² − y²" : shapeMode === "tent" ? "9 − 3√(x²+y²)" : "x² + y²"],
        [shapeMode === "bowl" ? "Slice Floor" : "Slice Peak", fmt(extremumVal, 2), "var(--mv-svg-green)"],
      ]);
    }

    const axisChips = ctx.chipGroup([["y", "🔪 Slice y = c"], ["x", "🔪 Slice x = c"]], axis, (v) => { axis = v; render(); });
    const shapeChips = ctx.chipGroup([["dome", "⛰️ Hill Dome"], ["tent", "⛺ Tent Pole"], ["bowl", "🥣 Bowl"]], shapeMode, (v) => { shapeMode = v; render(); });
    ctx.controls.append(axisChips, shapeChips);
    ctrlRow(ctx, [
      ctx.btn("🎯 Center c = 0", () => { cVal = 0; ctx.sfx.chime(); render(); }, { className: "mv-btn-mint" }),
      ctx.btn("↺ Reset", () => { axis = "y"; shapeMode = "dome"; cVal = 1.2; axisChips.setValue("y"); shapeChips.setValue("dome"); ctx.sfx.pop(); render(); }, { className: "mv-btn-sky" }),
    ]);

    render();
  }

  // 1.8 (3-6): Windmill Spin Swirls
  function mountWindmillSpinSwirls(ctx) {
    const svg = ctx.svg("Windmill pinwheel spinning inside breeze, swirl, and fountain arrow fields", "0 0 640 400");
    ctx.stage.append(svg);

    let fieldId = "swirl"; // "swirl", "breeze", "fountain"
    let wx = 0.7;
    let wy = 0.5;
    let angle = 0;
    let animId = null;

    const ox = 186;
    const cy = 200;
    const sc = 50;
    const px = (v) => ox + v * sc;
    const py = (v) => cy - v * sc;

    const windVec = (x, y) => {
      if (fieldId === "swirl") return [-0.8 * y, 0.8 * x];
      if (fieldId === "breeze") return [1.1, 0.25];
      return [0.75 * x, 0.75 * y];
    };
    const spinRate = () => (fieldId === "swirl" ? 1.6 : 0);
    const pushRate = () => (fieldId === "fountain" ? 1.5 : 0);

    const fieldLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const wheelLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});
    let rotorGroup = null;

    const wheelHandle = ctx.handle(handleLayer, px(wx), py(wy), {
      color: "var(--mv-svg-coral)",
      r: 13,
      hitR: 26,
      label: "🌀",
      pulse: true,
      attrs: { "aria-label": "Drag windmill pinwheel around the breeze" },
      onDrag: {
        onMove: (mx, my) => {
          wx = clamp((mx - ox) / sc, -2.3, 2.3);
          wy = clamp((cy - my) / sc, -2.3, 2.3);
          renderWheel();
        },
      },
    });

    function drawField() {
      fieldLayer.replaceChildren();
      drawGrid(ctx, fieldLayer, { ox, oy: cy, sx: sc, sy: sc, xMin: -2, xMax: 2, yMin: -2, yMax: 2 });
      for (let ix = -2; ix <= 2; ix += 0.8) {
        for (let iy = -2; iy <= 2; iy += 0.8) {
          const [vx, vy] = windVec(ix, iy);
          const mag = Math.hypot(vx, vy);
          if (mag < 0.05) continue;
          const len = Math.min(0.62, mag * 0.42);
          drawArrow(ctx, fieldLayer, px(ix), py(iy), px(ix + (vx / mag) * len), py(iy + (vy / mag) * len), "var(--mv-svg-blue)", { width: 2.2, headSize: 7, opacity: 0.72 });
        }
      }
      drawSidePanel(ctx, fieldLayer, 368, 42, 248, 316, "Pinwheel Meter");
    }

    function updateRotor() {
      if (!rotorGroup) return;
      const deg = (-angle * 180) / Math.PI;
      rotorGroup.setAttribute("transform", `translate(${px(wx).toFixed(1)},${py(wy).toFixed(1)}) rotate(${deg.toFixed(1)})`);
    }

    function renderWheel() {
      wheelLayer.replaceChildren();
      const [vx, vy] = windVec(wx, wy);
      const spin = spinRate();
      const burst = pushRate();

      ctx.shape(wheelLayer, "circle", {
        cx: px(wx), cy: py(wy), r: 30,
        fill: burst > 0 ? "var(--mv-svg-green-fill)" : "var(--mv-svg-amber-fill)",
        stroke: burst > 0 ? "var(--mv-svg-green)" : "var(--mv-svg-amber-stroke)",
        "stroke-width": 2, "stroke-dasharray": "4 3",
      });

      rotorGroup = ctx.shape(wheelLayer, "g", {});
      const bladeColors = ["var(--mv-svg-coral)", "var(--mv-svg-amber-stroke)", "var(--mv-svg-green)", "var(--mv-svg-blue)"];
      for (let b = 0; b < 4; b++) {
        const a = (b * Math.PI) / 2;
        ctx.shape(rotorGroup, "line", {
          x1: 0, y1: 0, x2: (22 * Math.cos(a)).toFixed(1), y2: (-22 * Math.sin(a)).toFixed(1),
          stroke: bladeColors[b], "stroke-width": 4, "stroke-linecap": "round",
        });
      }
      updateRotor();

      placeLabel(ctx, wheelLayer, 492, 128, spin > 0 ? "🌀 Spinning Fast!" : burst > 0 ? "💥 Pushing Outward!" : "🍃 Straight Breeze (No Spin)", spin > 0 ? "var(--mv-svg-amber)" : burst > 0 ? "var(--mv-svg-green)" : "var(--mv-svg-blue)", "middle", 12.5);
      placeLabel(ctx, wheelLayer, 492, 188, `Swirl Spin = ${fmt(spin, 1)}`, "var(--mv-svg-ink)", "middle", 13);
      placeLabel(ctx, wheelLayer, 492, 228, `Outward Push = ${fmt(burst, 1)}`, "var(--mv-svg-ink)", "middle", 13);
      placeLabel(ctx, wheelLayer, 492, 286, `Wind = (${fmt(vx, 1)}, ${fmt(vy, 1)})`, "var(--mv-svg-muted)", "middle", 12);

      moveHandle(wheelHandle, px(wx), py(wy));
      ctx.status(spin > 0 ? "Swirling wind twists the pinwheel round and round!" : burst > 0 ? "Fountain wind pushes outward in every direction!" : "Steady breeze blows straight without spinning!");
      addReadout(ctx, [
        ["Wind Mode", fieldId],
        ["Wind Here", `(${fmt(vx, 1)}, ${fmt(vy, 1)})`, "var(--mv-svg-blue)"],
        ["Pinwheel Spin", spin > 0 ? "Spinning!" : "Still", "var(--mv-svg-amber)"],
      ]);
    }

    function tick() {
      const s = spinRate();
      if (Math.abs(s) < 1e-4) {
        animId = null;
        return;
      }
      angle += s * 0.045;
      updateRotor();
      animId = requestAnimationFrame(tick);
    }

    function ensureAnim() {
      if (Math.abs(spinRate()) < 1e-4) {
        if (animId) { cancelAnimationFrame(animId); animId = null; }
        return;
      }
      if (!animId) animId = requestAnimationFrame(tick);
    }

    ctx.onCleanup(() => { if (animId) cancelAnimationFrame(animId); });

    const chips = ctx.chipGroup([["swirl", "🌀 Swirl"], ["breeze", "🍃 Breeze"], ["fountain", "💥 Fountain"]], fieldId, (v) => {
      fieldId = v;
      ctx.sfx.whoosh();
      drawField();
      renderWheel();
      ensureAnim();
    });
    ctx.controls.append(chips);

    drawField();
    renderWheel();
    ensureAnim();
  }

  const unit1Chapters = [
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
      id: "uphill-compass-arrow",
      tier: "3-6",
      icon: "🐐",
      title: "Uphill Compass Arrow",
      prompt: "Move the mountain goat and spin the compass arrow until it points straight up the steepest hill!",
      speech: {
        en: "Spin the compass arrow so the mountain goat climbs straight uphill!",
        fr: "Fais tourner la boussole pour que la chèvre grimpe droit vers le sommet !",
        zh: "转动指南针箭头，让小山羊沿着最陡的上坡路直直往上爬！",
        yue: "轉動指南針箭嘴，等小山羊沿住最斜嘅上山路直上山頂！",
      },
      biggerIdea: {
        summary: "A mountain goat always looks for the fastest path up! The steepest uphill direction crosses the height rings straight across like spokes on a bicycle wheel.",
        formula: "∇f(x, y) = (∂f/∂x, ∂f/∂y) points steepest uphill",
        note: "Normalized gradient ∇f / ‖∇f‖ gives the unique unit direction maximizing directional ascent rate.",
      },
      mount: (ctx) => mountUphillCompassArrow(wrapCtx(ctx)),
    },
    {
      id: "flat-lake-vs-ridge",
      tier: "3-6",
      icon: "🏞️",
      title: "Flat Lake vs Ridge",
      prompt: "Drop the soccer ball on the calm blue lake or the mossy ridge—watch when it sits still and when it rolls!",
      speech: {
        en: "Drop the ball on the flat lake or tilted ridge to see where slope makes it roll!",
        fr: "Pose le ballon sur le lac plat ou sur la crête penchée pour voir où il roule !",
        zh: "把小球放到平静的湖面或倾斜的山脊上，看看哪里静止、哪里滚动！",
        yue: "將個波擺喺平靜嘅湖面或者斜坡山脊上，睇下邊度唔郁、邊度碌落去！",
      },
      biggerIdea: {
        summary: "On a flat pond, every direction is the same height so a ball sits cozy and still. On a tilted ridge, one side is higher than the other, so gravity rolls the ball right down!",
        formula: "Flat lake: ∇z = (0, 0) · Tilted ridge: ∇z ≠ (0, 0)",
        note: "Zero gradient everywhere on an open region corresponds to a constant height plateau; nonzero gradient drives steepest descent.",
      },
      mount: (ctx) => mountFlatLakeVsRidge(wrapCtx(ctx)),
    },
    {
      id: "two-knob-etch-surface",
      tier: "3-6",
      icon: "🎛️",
      title: "Two-Knob Etch-A-Sketch",
      prompt: "Twist the blue East–West knob and coral North–South knob to draw over the hidden mountain!",
      speech: {
        en: "Turn the X and Y knobs together to steer across the surface and watch height change!",
        fr: "Tourne les deux boutons X et Y pour te promener sur la carte et voir la hauteur changer !",
        zh: "同时转动左右和上下两个旋钮，在山坡地图上画线，看看高度怎样变化！",
        yue: "同時轉動左右同上下兩個旋鈕，喺地圖上面畫線，睇下高度點樣變！",
      },
      biggerIdea: {
        summary: "Just like an Etch-A-Sketch toy has one knob for sideways and one knob for up-and-down, a 3D hill uses two numbers (x, y) to pick your spot and give you one height z!",
        formula: "(x, y) ↦ z = f(x, y)",
        note: "A scalar field in two variables assigns a single real elevation z to every ordered coordinate pair (x, y).",
      },
      mount: (ctx) => mountTwoKnobEtchSurface(wrapCtx(ctx)),
    },
    {
      id: "rain-runoff-paths",
      tier: "3-6",
      icon: "☁️",
      title: "Rain Runoff Paths",
      prompt: "Drag the fluffy raincloud over the hills and pour raindrops to see where the cozy valley puddle forms!",
      speech: {
        en: "Move the raincloud and pour droplets to watch them trickle down into the valley puddle!",
        fr: "Déplace le nuage et fais tomber la pluie pour voir les gouttes remplir la flaque dans la vallée !",
        zh: "拖动小雨云下起小雨，看看雨滴怎样顺着山坡汇成山谷里的小水洼！",
        yue: "拖動小雨雲落起細雨，睇下啲雨點點樣順住山坡流到山谷水氹！",
      },
      biggerIdea: {
        summary: "Raindrops never climb uphill! Every drop slides down the steepest path it can find until it reaches a quiet low hollow where water collects.",
        formula: "x'(t) = −∇z(x, y) / ‖∇z‖",
        note: "Gradient descent paths terminate at local minima (puddles) where ∇z = 0 and the Hessian is positive definite.",
      },
      mount: (ctx) => mountRainRunoffPaths(wrapCtx(ctx)),
    },
    {
      id: "sandbox-volume-blocks",
      tier: "3-6",
      icon: "🏰",
      title: "Sandbox Volume Blocks",
      prompt: "Tap any square in the sandbox and drag the shovel up or down to stack blocks and count total volume!",
      speech: {
        en: "Stack sand blocks on each square and count how many cubes fill the whole sandbox!",
        fr: "Empile des cubes sur chaque case du bac à sable et compte le volume total !",
        zh: "点一点沙盘格子并堆高方块，数一数一共有多少块积木体积！",
        yue: "撳一下沙盤格仔再疊高積木，數下總共有幾多嚿積木體積！",
      },
      biggerIdea: {
        summary: "If you know how tall each stack of blocks is on every tile of a checkerboard, adding all the heights together tells you the total 3D volume of the whole sand castle!",
        formula: "Volume = Σ_{r,c} h(r, c) · (1 × 1)",
        note: "Summing discrete column heights over grid squares is the childhood intuition behind the double Riemann integral.",
      },
      mount: (ctx) => mountSandboxVolumeBlocks(wrapCtx(ctx)),
    },
    {
      id: "cross-section-slicer",
      tier: "3-6",
      icon: "🔪",
      title: "Slice the Hill & Tent",
      prompt: "Slide the big bread knife across the map to peek at the 2D hill or tent pole shape hiding inside!",
      speech: {
        en: "Slide the knife across the map to see the hill or tent slice change shape!",
        fr: "Fais glisser le couteau sur la carte pour voir la tranche de colline ou de tente changer !",
        zh: "在地图上拖动小刀，看看切出来的山坡或帐篷横截面怎么变！",
        yue: "喺地圖上面拖動小刀，睇下切出嚟嘅山坡或者帳篷側面點樣變！",
      },
      biggerIdea: {
        summary: "A 3D mountain or circus tent can be hard to see all at once. If you freeze one direction like y = c and slice straight across, a 3D surface turns into an ordinary friendly 2D curve!",
        formula: "Hill: z = 9 − x² − y² · Tent cone: z = 9 − 3√(x² + y²)",
        note: "Fixing one coordinate reduces z = f(x, y) to a single-variable cross-section curve; the cone has a sharp vertex at (0, 0).",
      },
      mount: (ctx) => mountCrossSectionSlicer(wrapCtx(ctx)),
    },
    {
      id: "windmill-spin-swirls",
      tier: "3-6",
      icon: "🌀",
      title: "Windmill Spin Swirls",
      prompt: "Move the bright pinwheel across swirling tornadoes, steady breezes, and bursting fountains!",
      speech: {
        en: "Hold the pinwheel in different winds to see which ones make it spin or push out!",
        fr: "Place le moulinet dans chaque vent pour voir lequel le fait tourner !",
        zh: "把小风车放进不同的风里，看看哪种风会让风车转起来！",
        yue: "將小風車擺入唔同嘅風入面，睇下邊種風會吹轉個風車！",
      },
      biggerIdea: {
        summary: "Some winds blow straight like a gentle river, some burst outward like a lawn sprinkler, and swirling winds twist a tiny pinwheel round and round!",
        formula: "Swirl (−y, x): curl = +2 · Breeze (1, 0): curl = 0 · Fountain (x, y): div = +2",
        note: "Pinwheel spin visualizes vorticity (curl), while radial spreading visualizes outward flux (divergence).",
      },
      mount: (ctx) => mountWindmillSpinSwirls(wrapCtx(ctx)),
    },
  ];

  window.BabyMvUnit1Chapters = unit1Chapters;

  // =========================================================================
  // 8 Units · 66 Chapters across Levels 3–6 → PhD + Extra Material
  // =========================================================================
  const units = [
    {
      id: "u1-hill-contours",
      level: "3-6",
      course: "Early Surface Play",
      title: "Unit 1 · Hills, Slices & Swirls",
      shortTitle: "Unit 1 · Hills",
      icon: "🐞",
      script: "units/u1-hill-contours.js",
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
      id: "u2-slices-flows",
      level: "7-12",
      course: "Contours, Saddles & Flows",
      title: "Unit 2 · Topographic Slices & Flows",
      shortTitle: "Unit 2 · Flows",
      icon: "💧",
      script: "units/u2-slices-flows.js",
      chapters: [
        { id: "topo-elevation-slices", tier: "7-12", title: "Topographic Elevation Slices", icon: "🗺️", prompt: "Drag the slice beam across the island contours and watch elevation rise and fall!", formula: "z_slice(t) = f(x₀ + t cos α, y₀ + t sin α)" },
        { id: "north-east-partial-slopes", tier: "7-12", title: "North vs East Partial Slopes", icon: "🧭", prompt: "Walk the hiker across the hill to compare East step slope with North step slope!", formula: "Δz/Δx vs Δz/Δy" },
        { id: "saddle-pass-explorer", tier: "7-12", title: "Saddle Mountain Pass", icon: "🐴", prompt: "Ride the pony across a mountain saddle—go up toward the peaks East-West, or down the valleys North-South!", formula: "z = x² − y²" },
        { id: "two-var-volume-grids", tier: "7-12", title: "Two-Variable Volume Grids", icon: "🧱", prompt: "Step the grid resolution and tilt the surface height to measure total volume!", formula: "V ≈ Σ f(x_i, y_j) Δx Δy" },
        { id: "whirlpool-fountain-arrows", tier: "7-12", title: "Whirlpool vs Fountain Arrows", icon: "🌊", prompt: "Mix swirl and fountain strength and drop paper boats to trace stream swirls!", formula: "v(x,y) = α(x,y) + β(−y,x)" },
        { id: "gradient-raindrop-flow", tier: "7-12", title: "Gradient Raindrop Flow", icon: "💧", prompt: "Tap anywhere on the twin hills to drop a raindrop and watch it race straight downhill!", formula: "x'(t) = −∇f(x, y)" },
        { id: "shadow-jacobian-tiles", tier: "7-12", title: "Shadow Area Jacobian Tiles", icon: "🔲", prompt: "Stretch and shear the 2D tile corners to see how area multiplies by det(J)!", formula: "Area' = |det J| · Area" },
        { id: "tilted-roof-plane", tier: "7-12", title: "Tilted Roof Plane", icon: "🏠", prompt: "Drag the roof ridge slopes (a, b) and walk the cursor to check z = z₀ + ax + by!", formula: "z = z₀ + a x + b y" },
      ],
    },
    {
      id: "u3-partials-integrals",
      level: "hs",
      course: "Partial Derivatives & Double Integrals",
      title: "Unit 3 · Partials, Gradients & Integrals",
      shortTitle: "Unit 3 · Partials",
      icon: "🧭",
      script: "units/u3-partials-integrals.js",
      chapters: [
        { id: "surfaces-3d-cross-sections", tier: "hs", title: "3D Surfaces & Cross-Sections", icon: "🏔️", prompt: "Switch paraboloid, hyperbolic saddle, and ripple wave while slicing live 3D curves!", formula: "z = f(x, y),  x = c or y = c" },
        { id: "partial-slopes-x-y", tier: "hs", title: "Partial Slopes ∂f/∂x & ∂f/∂y", icon: "🧭", prompt: "Hold North still to measure the East slope, then hold East still to measure the North slope!", formula: "∇f = (∂f/∂x, ∂f/∂y)" },
        { id: "gradient-perp-contours", tier: "hs", title: "Gradient ∇f ⊥ Contours", icon: "📐", prompt: "Drag the probe along any contour curve and verify ∇f always meets the tangent at 90°!", formula: "∇f · T_contour = 0" },
        { id: "tangent-plane-zoom", tier: "hs", title: "Tangent Plane Linearization", icon: "🔎", prompt: "Zoom the magnifying glass closer and closer until the curved hill looks just like a flat wooden ramp!", formula: "L = f₀ + f_x Δx + f_y Δy" },
        { id: "directional-derivative-compass", tier: "hs", title: "Directional Derivative Compass", icon: "🏹", prompt: "Spin the arrow compass around the hiker to hunt for the steepest climb, the flat walk, and the steepest drop!", formula: "D_u f = ∇f · u = |∇f| cos α" },
        { id: "double-integral-towers", tier: "hs", title: "Double Integral Riemann Towers", icon: "🏙️", prompt: "Pack more and more tiny city skyscrapers under the dome to trap the exact 3D volume!", formula: "∬_D f(x,y) dA = lim Σ f ΔA" },
        { id: "polar-area-wedge", tier: "hs", title: "Polar Area Wedge r dr dθ", icon: "🍕", prompt: "Drag radius r and angle θ to see why outer polar wedges grow wider by factor r!", formula: "dA = r dr dθ" },
        { id: "constrained-ridge-opt", tier: "hs", title: "Constrained Ridge Optimization", icon: "⛰️", prompt: "Slide along a straight mountain road to find the highest elevation point on the path!", formula: "d/dt f(r(t)) = ∇f · r'(t) = 0" },
      ],
    },
    {
      id: "u4-vector-calculus",
      level: "ug",
      course: "Multivariable & Vector Calculus",
      title: "Unit 4 · Hessians, Jacobians & Integral Theorems",
      shortTitle: "Unit 4 · Theorems",
      icon: "🌀",
      script: "units/u4-vector-calculus.js",
      chapters: [
        { id: "hessian-eigen-classifier", tier: "ug", title: "Hessian Eigen-Classifier", icon: "🧬", prompt: "Drag the eigenvalue dot across the four quadrants to morph the surface between bowls, peaks, and saddles!", formula: "D = det(H) = λ₁λ₂, tr(H) = λ₁+λ₂" },
        { id: "multivar-chain-rule-jacobian", tier: "ug", title: "Chain Rule & Jacobian Matrix", icon: "⛓️", prompt: "Drag input velocity (u', v') and watch the Jacobian push it through a polar warp!", formula: "dz/dt = ∇f · Dr(t),  J = ∂(x,y)/∂(u,v)" },
        { id: "cylindrical-spherical-elements", tier: "ug", title: "Cylindrical & Spherical dV", icon: "🌐", prompt: "Drag (r, θ, φ) to compare cylindrical r dz dr dθ and spherical ρ² sin φ dρ dφ dθ blocks!", formula: "dV = ρ² sin φ dρ dφ dθ" },
        { id: "lagrange-multiplier-fence", tier: "ug", title: "Lagrange Multiplier Fence", icon: "🚧", prompt: "Walk along the purple fence trail until the gold and purple arrows line up in parallel!", formula: "∇f = λ ∇g,  g(x,y) = c" },
        { id: "line-integrals-potentials", tier: "ug", title: "Line Integrals & Potentials", icon: "🗺️", prompt: "Bend the path waypoint M between A and B to test path-independence in conservative vs curl fields!", formula: "∫_C ∇φ·dr = φ(B) − φ(A)" },
        { id: "greens-stokes-loop", tier: "ug", title: "Green's Theorem Circulation", icon: "➰", prompt: "Stretch and move the green fence loop! Notice how the boundary walk always equals all the tiny interior spins added up!", formula: "∮_C (P dx + Q dy) = ∬_D (Q_x − P_y) dA" },
        { id: "surface-flux-integrals", tier: "ug", title: "Surface Flux ∬ F·dS", icon: "⛵", prompt: "Tilt the 3D surface patch normal n̂ inside a wind stream to maximize or zero out flux!", formula: "Φ = ∬_S F · n̂ dS" },
        { id: "divergence-curl-fields", tier: "ug", title: "Gauss Divergence & Paddlewheel", icon: "🌀", prompt: "Drop the tiny paddlewheel and flux box into vector fields to measure divergence and curl!", formula: "∭_V (∇·F) dV = ∯_{∂V} F·dS" },
        { id: "stokes-curl-boundary", tier: "ug", title: "3D Stokes' Curl-Boundary", icon: "🎩", prompt: "Tilt the 3D dome cap over a circular rim and watch surface curl match rim circulation!", formula: "∬_S (∇×F)·dS = ∮_{∂S} F·dr" },
      ],
    },
    {
      id: "u5-analysis-forms",
      level: "ms",
      course: "Analysis on R^n & Differential Forms",
      title: "Unit 5 · Inverse Maps, Morse & k-Forms",
      shortTitle: "Unit 5 · Analysis",
      icon: "⚖️",
      script: "units/u5-analysis-forms.js",
      chapters: [
        { id: "implicit-inverse-function-thms", tier: "ms", title: "Implicit & Inverse Function Thms", icon: "🔍", prompt: "Drag the fold point toward det(DF) = 0 to watch local invertibility and implicit branches split!", formula: "det DF(x₀) ≠ 0 ⇒ local inverse exists" },
        { id: "morse-theory-index-handles", tier: "ms", title: "Morse Index & Handlebodies", icon: "🍩", prompt: "Raise the water-level height c up a tilted torus to watch Betti handles attach at index 0, 1, 2!", formula: "χ(M) = Σ (−1)^λ c_λ" },
        { id: "harmonic-mean-value-property", tier: "ms", title: "Harmonic Mean-Value Property", icon: "⭕", prompt: "Drag the averaging ring across a harmonic surface and verify the center equals its ring average!", formula: "Δu = 0 ⇒ u(x) = ⨍_{∂B_r(x)} u dS" },
        { id: "helmholtz-decomposition", tier: "ms", title: "Helmholtz Decomposition", icon: "🔀", prompt: "Toggle Total, Curl-Free (−∇φ), and Div-Free (∇×A) layers to split any 2D field orthogonally!", formula: "F = −∇φ + ∇×A" },
        { id: "fubini-tonelli-counterexample", tier: "ms", title: "Fubini-Tonelli Counterexample", icon: "⚠️", prompt: "Compare dx dy vs dy dx on (x²−y²)/(x²+y²)²—watch non-L¹ integrals yield +π/4 vs −π/4!", formula: "∬ |f| < ∞ ⇒ ∫∫ f dx dy = ∫∫ f dy dx" },
        { id: "multivar-taylor-saddle-point", tier: "ms", title: "Taylor & Laplace Saddle-Point", icon: "🎯", prompt: "Dial large parameter λ in ∫ exp(−λ f(x,y)) to watch mass concentrate at the Hessian peak!", formula: "I(λ) ~ (2π/λ) e^{−λf(x₀)} / √det H" },
        { id: "differential-forms-k-flux", tier: "ms", title: "Differential Forms k-Flux", icon: "📐", prompt: "Stretch the parallelogram 2-chain and flip orientation to measure ω = f dx ∧ dy!", formula: "∫_σ (dx ∧ dy) = det[u v]" },
        { id: "kkt-complementary-slackness", tier: "ms", title: "KKT Inequality & Slackness", icon: "🚧", prompt: "Move the unconstrained target outside the polygon box to trigger active boundary multipliers μ_i > 0!", formula: "∇f + Σ μ_i ∇g_i = 0,  μ_i g_i = 0" },
      ],
    },
    {
      id: "u6-riemannian-pde",
      level: "phd",
      course: "Riemannian Geometry & Geometric PDEs",
      title: "Unit 6 · Metrics, Hodge & Variational PDEs",
      shortTitle: "Unit 6 · Metrics",
      icon: "🕸️",
      script: "units/u6-riemannian-pde.js",
      chapters: [
        { id: "riemannian-metric-tensor", tier: "ms", title: "Riemannian Metric ds² = g_ij dx^i dx^j", icon: "📏", prompt: "Drag points on Euclidean, Sphere, and Poincaré hyperbolic charts to measure true geodesic length!", formula: "ds² = g₁₁dx² + 2g₁₂dxdy + g₂₂dy²" },
        { id: "laplace-beltrami-surfaces", tier: "ms", title: "Laplace-Beltrami on Surfaces", icon: "🔔", prompt: "Mix spherical harmonics Y_l^m on a curved shell and watch nodal lines vibrate!", formula: "Δ_g u = (1/√g) ∂_i(√g g^{ij} ∂_j u)" },
        { id: "hodge-decomposition-forms", tier: "ms", title: "Hodge Decomposition on Torus", icon: "🍩", prompt: "Separate a 1-form on the flat torus into exact dα, coexact δβ, and harmonic h components!", formula: "Ω^k = dΩ^{k−1} ⊕ δΩ^{k+1} ⊕ ℋ^k" },
        { id: "sards-theorem-regular-values", tier: "ms", title: "Sard's Theorem & Regular Values", icon: "✂️", prompt: "Slide the level height c across critical ridges to see singular tangencies vs smooth regular curves!", formula: "meas(f(Crit(f))) = 0" },
        { id: "degree-brouwer-winding", tier: "phd", title: "Degree Theory & Brouwer Winding", icon: "🧭", prompt: "Drag a test loop around zeros and verify nonzero winding guarantees an interior fixed point!", formula: "deg(f, Ω, 0) = (1/2π) ∮ d(arg f)" },
        { id: "coarea-formula-level-sets", tier: "phd", title: "Coarea Formula Level Sets", icon: "🧅", prompt: "Compare direct 2D integration with slicing along contour lengths divided by |∇u|!", formula: "∫_Ω g|∇u| dx = ∫_ℝ (∫_{u=t} g dH¹) dt" },
        { id: "monge-ampere-hessian-pde", tier: "phd", title: "Monge-Ampère det(D²u) = f", icon: "🔮", prompt: "Deform the convex potential u to match prescribed Gaussian curvature density f(x, y)!", formula: "det(D²u) = f(x, y) > 0" },
        { id: "minimal-surface-plateau-soap", tier: "phd", title: "Plateau Soap Film Minimal Surface", icon: "🧼", prompt: "Twist the 3D saddle wire frame and relax the soap mesh toward zero mean curvature H = 0!", formula: "H = ½(κ₁ + κ₂) = 0" },
      ],
    },
    {
      id: "u7-geometry-transport",
      level: "phd",
      course: "Topology, Flows & Optimal Transport",
      title: "Unit 7 · Chern-Gauss-Bonnet & Transport",
      shortTitle: "Unit 7 · Topology",
      icon: "🔬",
      script: "units/u7-geometry-transport.js",
      chapters: [
        { id: "chern-gauss-bonnet-integral", tier: "phd", title: "Chern-Gauss-Bonnet Integral", icon: "🌍", prompt: "Stretch a surface from sphere (g=0) to torus (g=1) to double-torus (g=2) and check ∫ K dA = 2πχ!", formula: "∫_M K dA = 2π χ(M) = 2π(2 − 2g)" },
        { id: "symplectic-liouville-volume", tier: "phd", title: "Symplectic Liouville Volume", icon: "⏳", prompt: "Evolve a cloud of phase states under a Hamiltonian flow and watch area stay strictly invariant!", formula: "ℒ_{X_H} ω^n = 0 ⇒ Vol(Φ_t(A)) = Vol(A)" },
        { id: "de-rham-cohomology-torus-sphere", tier: "phd", title: "De Rham Cohomology H¹", icon: "🥯", prompt: "Drag non-contractible loops around a punctured plane or torus to test closed vs exact forms!", formula: "H¹_{dR}(T²) ≅ ℝ²,  H¹_{dR}(S²) = 0" },
        { id: "sobolev-trace-boundary", tier: "phd", title: "Sobolev Trace & Boundary Map", icon: "🌊", prompt: "Dial oscillation frequency k to compare interior H¹ energy against L² boundary trace norms!", formula: "‖Tu‖_{L²(∂Ω)} ≤ C ‖u‖_{H¹(Ω)}" },
        { id: "mean-curvature-flow-shrinking", tier: "phd", title: "Mean Curvature Flow Shrinking", icon: "⭕", prompt: "Evolve a pinched star curve by V_n = −κ and watch corners smooth into a round vanishing circle!", formula: "∂_t X = H n̂ = −κ n̂" },
        { id: "calibrated-geometries-cones", tier: "phd", title: "Calibrated Minimal Cones", icon: "💎", prompt: "Tilt a comparison surface against the calibrated special-Lagrangian plane to test α ≤ vol!", formula: "Vol(Σ) = ∫_Σ φ ≤ Vol(Σ')" },
        { id: "kahler-forms-wirtinger", tier: "phd", title: "Kähler Forms & Wirtinger ∂, ∂̄", icon: "🌀", prompt: "Compare holomorphic vs non-holomorphic maps on ℂ and watch Cauchy-Riemann ∂̄f = 0 preserve angles!", formula: "ω = (i/2) ∂∂̄ φ,  ∂̄f = 0" },
        { id: "optimal-transport-brenier-maps", tier: "phd", title: "Optimal Transport Brenier Maps", icon: "🚚", prompt: "Drag source sand piles toward target piles and see the convex potential gradient T = ∇φ minimize W₂²!", formula: "T = ∇φ,  det(D²φ) ρ₁(∇φ) = ρ₀" },
      ],
    },
    {
      id: "u8-multivar-frontiers",
      level: "phd",
      course: "Extra Material · Case Studies & Challenge Labs",
      title: "Unit 8 · Extra Material: Frontiers & Challenges",
      shortTitle: "Unit 8 · Extra",
      icon: "🌟",
      isExtra: true,
      script: "units/u8-multivar-frontiers.js",
      chapters: [
        { id: "robot-potential-field-nav", tier: "3-6", isExtra: true, title: "Robot Potential-Field Path", icon: "🤖", prompt: "Move the obstacle cones and watch the little robot glide downhill toward the goal star!", formula: "U = U_goal − Σ U_obstacle" },
        { id: "weather-map-isobars-wind", tier: "7-12", isExtra: true, title: "Weather Isobars & Wind", icon: "🌬️", prompt: "Drag High and Low pressure centers to steer geostrophic winds along smooth isobar rings!", formula: "v_geo ∝ k̂ × ∇P" },
        { id: "optics-eikonal-wavefronts", tier: "hs", isExtra: true, title: "Optics Eikonal Wavefronts", icon: "🔦", prompt: "Move the lens bump to bend wavefront rays perpendicular to constant-phase eikonal rings!", formula: "|∇φ(x, y)| = n(x, y)" },
        { id: "neural-grad-descent-saddles", tier: "ug", isExtra: true, title: "Neural GD & Saddle Traps", icon: "🧠", prompt: "Drop weights near a loss saddle and boost momentum to escape flat plateaus into deep minima!", formula: "θ_{t+1} = θ_t − η∇L + βv_t" },
        { id: "maxwell-curl-div-fields", tier: "ug", isExtra: true, title: "Maxwell's ∇×E & ∇·B Fields", icon: "⚡", prompt: "Pulse the changing magnetic flux dB/dt to induce swirling electric loops ∮ E·dr!", formula: "∇×E = −∂B/∂t,  ∇·B = 0" },
        { id: "navier-stokes-vorticity", tier: "ms", isExtra: true, title: "Navier-Stokes Vorticity", icon: "🌪️", prompt: "Drag twin vortex cores closer and step advection to watch vortex stretching spin faster!", formula: "Dω/Dt = (ω·∇)u + ν Δω" },
        { id: "tomography-radon-slices", tier: "ms", isExtra: true, title: "Tomography Radon Slices", icon: "🏥", prompt: "Rotate the X-ray scanner angle θ to collect line integrals Rf(θ, s) and reconstruct the hidden shape!", formula: "Rf(θ, s) = ∫ f(s θ̂ + t θ̂^⊥) dt" },
        { id: "fem-2d-mesh-stiffness", tier: "phd", isExtra: true, title: "FEM 2D Mesh Stiffness", icon: "🕸️", prompt: "Drag the interior mesh node and load force to solve K u = f on piecewise-linear triangles!", formula: "K_{ij} = ∫_Ω ∇φ_i · ∇φ_j dA" },
        { id: "challenge-punctured-plane-curl", tier: "phd", isExtra: true, title: "Challenge: Zero-Curl Nonzero Loop!", icon: "🏆", prompt: "Craft a path around the origin singularity in F = (−y, x)/(x²+y²) to get ∮ F·dr = 2π!", formula: "curl F = 0 on ℝ²\\{0},  ∮_C F·dr = 2π·wind(C)" },
      ],
    },
  ];

  const hadChapterParam = new URLSearchParams(location.search).has("chapter");
  const initialUrl = location.pathname + location.search + location.hash;

  S.create({
    id: "multivariable",
    title: "Multivariable Calc · Hill Explorer",
    icon: "🏔️",
    subtitle: "66 interactive labs from hiking contour hills to Chern-Gauss-Bonnet and optimal transport",
    help: "Pick any unit or chapter along the top bar or open All Chapters. Drag handles directly on the map, toggle views in the side panel, and tap 💡 Open the bigger idea whenever you want the math formulas.",
    units,
    initialChapters: unit1Chapters,
  });

  if (!hadChapterParam) {
    try {
      history.replaceState(history.state, "", initialUrl);
    } catch {}
  }
})();
