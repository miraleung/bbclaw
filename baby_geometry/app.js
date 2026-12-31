/* Shape Studio · Geometry Lab — 70 interactive chapters across 8 units from Ages 3–6 to PhD + Extra Material. */
(() => {
  const S = window.StemStudio;
  const C = window.StemEngines?.common;
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const safeDiv = (n, d, fb = 0) => (!Number.isFinite(n) || !Number.isFinite(d) || Math.abs(d) < 1e-12 ? fb : n / d);
  const fmt = (v, d = 2, fb = "0") => (C ? C.fmt(v, d, fb) : Number.isFinite(v) ? v.toFixed(d) : fb);

  function wrapCtx(ctx) {
    if (ctx._geoWrapped) return ctx;
    const origShape = ctx.shape;
    ctx.shape = (parent, tag, attrs, text) =>
      origShape(
        parent,
        tag,
        tag === "text" ? { fill: "var(--ink)", ...(attrs || {}) } : attrs,
        text,
      );
    ctx._geoWrapped = true;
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
    if (C) {
      C.readout(ctx, rows);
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
    const row = ctx.E("div", { class: "geo-ctrl-row" }, nodes);
    ctx.controls.append(row);
    return row;
  }

  const polyStr = (pts) => pts.map(([x, y]) => `${Number(x).toFixed(1)},${Number(y).toFixed(1)}`).join(" ");
  const lerpPt = (p, q, u) => [p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u];

  window.GeoLab = {
    clamp,
    lerp,
    safeDiv,
    fmt,
    wrapCtx,
    moveHandle,
    addReadout,
    ctrlRow,
    polyStr,
    lerpPt,
    makeClip: (ctx, svg, id, shapeTag, attrs) => {
      const defs = ctx.shape(svg, "defs", {});
      const clip = ctx.shape(defs, "clipPath", { id });
      ctx.shape(clip, shapeTag, attrs);
      return `url(#${id})`;
    },
  };

  // =========================================================================
  // UNIT 1 (Synchronous Initial Chapters · Ages 3–6)
  // =========================================================================

  // 1.1 Shape Builder & Turner (Ch. 0 — preserved exact interaction & selectors)
  function mountShapeBuilder(ctx) {
    const names = ["", "", "", "triangle", "quadrilateral", "pentagon", "hexagon", "heptagon", "octagon"];
    const countWords = [
      null,
      { en: "one", fr: "un", zh: "一", yue: "一" },
      { en: "two", fr: "deux", zh: "二", yue: "二" },
      { en: "three", fr: "trois", zh: "三", yue: "三" },
      { en: "four", fr: "quatre", zh: "四", yue: "四" },
      { en: "five", fr: "cinq", zh: "五", yue: "五" },
      { en: "six", fr: "six", zh: "六", yue: "六" },
      { en: "seven", fr: "sept", zh: "七", yue: "七" },
      { en: "eight", fr: "huit", zh: "八", yue: "八" },
    ];

    const regular = (n) =>
      Array.from({ length: n }, (_, i) => {
        const angle = (i / n - 0.375) * 2 * Math.PI;
        return [310 + 108 * Math.cos(angle), 196 + 108 * Math.sin(angle)].map(Math.round);
      });

    let points = regular(4);
    let target = 3;
    let count = 0;
    let rotationDeg = 0;
    let celebratedTarget = false;
    let gesture = null;
    let rotStart = null;

    const svg = ctx.svg("Move a corner, tap an edge, or drag the turn knob to rotate", "0 0 640 400");
    svg.classList.add("shape-workbench");
    svg.setAttribute("role", "group");
    ctx.stage.append(svg);

    const shapeLayer = ctx.shape(svg, "g", {});
    const rotateGuidesLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const rotateHandleLayer = ctx.shape(svg, "g", {});

    const cross = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
    const polyArea = (vertices) =>
      vertices.reduce((sum, a, i) => {
        const b = vertices[(i + 1) % vertices.length];
        return sum + (a[0] * b[1] - a[1] * b[0]) / 2;
      }, 0);

    function centroid(vertices) {
      const n = vertices.length || 1;
      return [
        vertices.reduce((s, p) => s + p[0], 0) / n,
        vertices.reduce((s, p) => s + p[1], 0) / n,
      ];
    }

    function intersects(a, b, c, d) {
      const straddles = (p, q, r, s) => cross(p, q, r) * cross(p, q, s) <= 0;
      const overlap = [0, 1].every(
        (i) =>
          Math.max(Math.min(a[i], b[i]), Math.min(c[i], d[i])) <=
          Math.min(Math.max(a[i], b[i]), Math.max(c[i], d[i])),
      );
      return overlap && straddles(a, b, c, d) && straddles(c, d, a, b);
    }

    function valid(vertices) {
      if (Math.abs(polyArea(vertices)) < 180) return false;
      const n = vertices.length;
      for (let i = 0; i < n; i++) {
        const a = vertices[i];
        const b = vertices[(i + 1) % n];
        if (Math.hypot(a[0] - b[0], a[1] - b[1]) < 12) return false;
        for (let j = i + 2; j < n; j++) {
          if (i === 0 && j === n - 1) continue;
          if (intersects(a, b, vertices[j], vertices[(j + 1) % n])) return false;
        }
      }
      return true;
    }

    function speakCount(n) {
      const entry = countWords[n] || window.BabyVocabulary?.lookup(String(n))?.[0];
      ctx.B.stop();
      if (entry) ctx.B.speakMultilingual(entry, "en");
      else ctx.B.speak(String(n), "en-CA");
    }

    function updatePromptText() {
      const n = points.length;
      const promptEl = document.querySelector(".stem-prompt-text");
      if (promptEl) {
        promptEl.textContent =
          "Your " + names[n] + " has " + n + " sides and " + n + " corners! Pull a dot or spin ↻.";
      }
    }

    function update(vertices) {
      if (!valid(vertices)) return;
      points = vertices;
      count = 0;
      render();
    }

    function moveCorner(i, x, y) {
      const clone = points.slice();
      clone[i] = [clamp(Math.round(x), 36, 604), clamp(Math.round(y), 36, 364)];
      update(clone);
    }

    function removeCorner(i) {
      if (points.length > 3) {
        ctx.sfx.pop();
        update(points.filter((_, j) => j !== i));
      }
    }

    function insertCorner(i) {
      if (points.length >= 8) return;
      const a = points[i];
      const b = points[(i + 1) % points.length];
      const dx = b[0] - a[0];
      const dy = b[1] - a[1];
      const length = Math.hypot(dx, dy) || 1;
      const bump = Math.min(34, length / 3) * (Math.sign(polyArea(points)) || 1);
      const center = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      for (const dir of [1, -1]) {
        const next = [
          clamp(Math.round(center[0] + ((dir * dy) / length) * bump), 36, 604),
          clamp(Math.round(center[1] - ((dir * dx) / length) * bump), 36, 364),
        ];
        const clone = points.slice();
        clone.splice(i + 1, 0, next);
        if (valid(clone)) {
          ctx.sfx.pop();
          update(clone);
          return;
        }
      }
    }

    function tapCorner(i) {
      count = i + 1;
      ctx.sfx.pop();
      render();
      speakCount(count);
    }

    function rotateBy(deg, basePoints = points) {
      const rad = (deg * Math.PI) / 180;
      const [cx, cy] = centroid(basePoints);
      const cos = Math.cos(rad);
      const sin = Math.sin(rad);
      let rotated = basePoints.map(([px, py]) => [
        cx + (px - cx) * cos - (py - cy) * sin,
        cy + (px - cx) * sin + (py - cy) * cos,
      ]);
      const minX = Math.min(...rotated.map((p) => p[0]));
      const maxX = Math.max(...rotated.map((p) => p[0]));
      const minY = Math.min(...rotated.map((p) => p[1]));
      const maxY = Math.max(...rotated.map((p) => p[1]));
      const shiftX = minX < 36 ? 36 - minX : maxX > 604 ? 604 - maxX : 0;
      const shiftY = minY < 36 ? 36 - minY : maxY > 364 ? 364 - maxY : 0;
      rotated = rotated.map(([rx, ry]) => [
        clamp(Math.round(rx + shiftX), 36, 604),
        clamp(Math.round(ry + shiftY), 36, 364),
      ]);
      if (valid(rotated)) {
        points = rotated;
        count = 0;
        render();
      }
    }

    const rotHandle = ctx.handle(rotateHandleLayer, 310, 52, {
      color: "#d97706",
      r: 15,
      label: "↻",
      pulse: true,
      className: "geo-rotate-handle",
      attrs: { "aria-label": "Turn shape around" },
      onDrag: {
        onStart: (px, py) => {
          const [ccx, ccy] = centroid(points);
          rotStart = {
            angle0: Math.atan2(py - ccy, px - ccx),
            rot0: rotationDeg,
            pts0: points.map((p) => p.slice()),
            cx: ccx,
            cy: ccy,
          };
        },
        onMove: (px, py) => {
          if (!rotStart) return;
          const ang = Math.atan2(py - rotStart.cy, px - rotStart.cx);
          const delta = ((ang - rotStart.angle0) * 180) / Math.PI;
          rotationDeg = Math.round(((rotStart.rot0 + delta) % 360 + 360) % 360);
          rotateBy(delta, rotStart.pts0);
        },
        onEnd: () => {
          if (rotStart) ctx.sfx.whoosh();
          rotStart = null;
        },
      },
    });

    function render() {
      shapeLayer.replaceChildren();
      rotateGuidesLayer.replaceChildren();

      ctx.shape(shapeLayer, "polygon", {
        points: points.map((p) => p.join(",")).join(" "),
        class: "shape-body",
        fill: "#8ed4bc",
        "fill-opacity": 0.78,
        stroke: "#0f6e56",
        "stroke-width": 4.5,
        "stroke-linejoin": "round",
      });

      const [cx, cy] = centroid(points);
      const maxR = Math.max(68, ...points.map(([px, py]) => Math.hypot(px - cx, py - cy)));
      const orbitR = Math.min(maxR + 36, 152);
      const rad = ((rotationDeg - 90) * Math.PI) / 180;
      const hx = clamp(cx + orbitR * Math.cos(rad), 42, 598);
      const hy = clamp(cy + orbitR * Math.sin(rad), 42, 358);

      ctx.shape(rotateGuidesLayer, "circle", {
        cx,
        cy,
        r: Math.min(orbitR, 152),
        fill: "none",
        stroke: "#d97706",
        "stroke-width": 2,
        "stroke-dasharray": "6 5",
        opacity: 0.45,
      });
      ctx.shape(rotateGuidesLayer, "line", {
        x1: cx,
        y1: cy,
        x2: hx,
        y2: hy,
        stroke: "#d97706",
        "stroke-width": 2,
        "stroke-dasharray": "4 4",
        opacity: 0.65,
      });
      ctx.shape(rotateGuidesLayer, "circle", { cx, cy, r: 5, fill: "#d97706" });
      moveHandle(rotHandle, hx, hy);

      points.forEach(([x, y], i) => {
        const [nx, ny] = points[(i + 1) % points.length];
        const mx = (x + nx) / 2;
        const my = (y + ny) / 2;
        ctx.shape(shapeLayer, "line", {
          x1: x,
          y1: y,
          x2: nx,
          y2: ny,
          stroke: "transparent",
          "stroke-width": 32,
          "data-edge": i,
          class: "shape-edge",
        });
        if (points.length < 8) {
          ctx.shape(shapeLayer, "circle", {
            cx: mx,
            cy: my,
            r: 13,
            fill: "#fff8eb",
            stroke: "#0f6e56",
            "stroke-width": 2,
            "data-edge": i,
            class: "shape-edge",
          });
          ctx.shape(
            shapeLayer,
            "text",
            {
              x: mx,
              y: my + 5.5,
              "text-anchor": "middle",
              "font-size": 18,
              "font-weight": 800,
              fill: "#0f6e56",
              "pointer-events": "none",
            },
            "+",
          );
        }
      });

      points.forEach(([x, y], i) => {
        ctx.shape(shapeLayer, "circle", {
          cx: x,
          cy: y,
          r: 25,
          fill: "transparent",
          "data-corner-hit": i,
          class: "shape-corner-hit",
        });
        const dot = ctx.shape(shapeLayer, "circle", {
          cx: x,
          cy: y,
          r: 16,
          "data-corner": i,
          fill: i < count ? "#fbbf24" : "#ffffff",
          stroke: "#0f6e56",
          "stroke-width": 3,
          tabindex: 0,
          role: "button",
          "aria-label": "Corner " + (i + 1),
        });
        ctx.shape(
          shapeLayer,
          "text",
          {
            x,
            y: y + 5,
            "text-anchor": "middle",
            "font-size": 13.5,
            "font-weight": 800,
            fill: "#0f172a",
            "pointer-events": "none",
          },
          i + 1,
        );
        dot.onkeydown = (e) => {
          if (["Backspace", "Delete"].includes(e.key)) {
            e.preventDefault();
            removeCorner(i);
          } else if (["Enter", " "].includes(e.key)) {
            e.preventDefault();
            tapCorner(i);
          } else {
            const offset = {
              ArrowLeft: [-8, 0],
              ArrowRight: [8, 0],
              ArrowUp: [0, -8],
              ArrowDown: [0, 8],
            }[e.key];
            if (!offset) return;
            e.preventDefault();
            moveCorner(i, x + offset[0], y + offset[1]);
          }
          svg.querySelectorAll("circle[role='button'][data-corner]")[Math.min(i, points.length - 1)]?.focus();
        };
      });

      const n = points.length;
      const areaVal = Math.round(Math.abs(polyArea(points)));
      const matched = n === target;
      updatePromptText();

      if (matched && !celebratedTarget) {
        celebratedTarget = true;
        ctx.sfx.win();
      } else if (!matched) {
        celebratedTarget = false;
      }

      ctx.status(
        matched
          ? "🌟 You built a " + names[target] + "!"
          : "Puzzle: Can you make a " + names[target] + " (" + target + " sides)?",
        matched ? "good" : "",
      );

      addReadout(ctx, [
        ["Shape", names[n][0].toUpperCase() + names[n].slice(1)],
        ["Sides & Corners", `${n} / ${n}`],
        ["Angle Sum", `${(n - 2) * 180}°`],
        ["Turn Angle", `${rotationDeg}°`],
        ["Area", `${areaVal} sq u`],
      ]);
    }

    ctx.drag(shapeLayer, {
      onStart: (x, y, event) => {
        gesture = null;
        const corner = event.target.dataset.corner ?? event.target.dataset.cornerHit;
        const edge = event.target.dataset.edge;
        if (corner === undefined && edge === undefined && !event.target.classList.contains("shape-body")) return;
        gesture = { x, y, corner, edge, original: points.map((p) => p.slice()), moved: false };
      },
      onMove: (x, y) => {
        if (!gesture) return;
        const dx = x - gesture.x;
        const dy = y - gesture.y;
        gesture.moved ||= Math.hypot(dx, dy) > 6;
        if (!gesture.moved) return;
        if (gesture.corner !== undefined) {
          const i = Number(gesture.corner);
          moveCorner(i, gesture.original[i][0] + dx, gesture.original[i][1] + dy);
        } else {
          const xs = gesture.original.map((p) => p[0]);
          const ys = gesture.original.map((p) => p[1]);
          const mx = clamp(dx, 36 - Math.min(...xs), 604 - Math.max(...xs));
          const my = clamp(dy, 36 - Math.min(...ys), 364 - Math.max(...ys));
          update(gesture.original.map(([px, py]) => [Math.round(px + mx), Math.round(py + my)]));
        }
      },
      onEnd: () => {
        if (gesture && !gesture.moved) {
          if (gesture.corner !== undefined) tapCorner(Number(gesture.corner));
          else if (gesture.edge !== undefined) insertCorner(Number(gesture.edge));
        }
        gesture = null;
      },
    });

    const changeN = (n) => {
      points = regular(clamp(n, 3, 8));
      count = 0;
      rotationDeg = 0;
      ctx.sfx.pop();
      render();
    };

    ctrlRow(ctx, [
      ctx.btn("− Corner", () => changeN(points.length - 1), { className: "geo-btn-amber" }),
      ctx.btn("+ Corner", () => changeN(points.length + 1), { className: "geo-btn-mint" }),
    ]);
    ctrlRow(ctx, [
      ctx.btn("👆 Count corners", () => {
        count = (count % points.length) + 1;
        ctx.sfx.pop();
        render();
        speakCount(count);
      }),
      ctx.btn("↻ Turn 45°", () => {
        rotationDeg = (rotationDeg + 45) % 360;
        ctx.sfx.whoosh();
        rotateBy(45);
      }, { className: "geo-btn-sky" }),
    ]);
    ctrlRow(ctx, [
      ctx.btn("🎲 New puzzle", () => {
        target = target === 8 ? 3 : target + 1;
        celebratedTarget = false;
        ctx.sfx.pop();
        render();
      }, { className: "geo-btn-violet" }),
    ]);

    render();
  }

  // 1.2 Rolling Wheel C = πd
  function mountPiRollingWheel(ctx) {
    const svg = ctx.svg("Roll a wheel along a ruler to unroll its circumference C = πd", "0 0 640 400");
    ctx.stage.append(svg);

    const drawLayer = ctx.shape(svg, "g", {});
    const wheelLayer = ctx.shape(svg, "g", {});
    const handlesLayer = ctx.shape(svg, "g", {});

    const xStart = 84;
    const yRuler = 276;
    const pxPerUnit = 46;

    let d = 2;
    let turns = 0;
    let animId = 0;
    let wonOnce = false;
    let grabOffsetPx = 0;
    let lastTickStep = 0;

    function stopAnim() {
      if (animId) cancelAnimationFrame(animId);
      animId = 0;
    }
    ctx.onCleanup(stopAnim);

    const maxTurns = () => (d === 3 ? 1.07 : 1.15);

    function playRollTick() {
      const step = Math.floor(turns * 12);
      if (step !== lastTickStep) {
        lastTickStep = step;
        ctx.sfx.pop();
      }
    }

    const wheelHandle = ctx.handle(handlesLayer, xStart, yRuler - (d * pxPerUnit) / 2, {
      color: "var(--geo-svg-red)",
      r: 13,
      hitR: 28,
      label: "⇄",
      pulse: true,
      attrs: { "aria-label": "Roll wheel along ruler" },
      onDrag: (px) => {
        stopAnim();
        const circPx = Math.PI * d * pxPerUnit;
        turns = clamp((px - xStart) / circPx, 0, maxTurns());
        playRollTick();
        render();
      },
    });

    ctx.drag(wheelLayer, {
      onStart: (px) => {
        stopAnim();
        const circPx = Math.PI * d * pxPerUnit;
        grabOffsetPx = px - (xStart + turns * circPx);
      },
      onMove: (px) => {
        stopAnim();
        const circPx = Math.PI * d * pxPerUnit;
        turns = clamp((px - grabOffsetPx - xStart) / circPx, 0, maxTurns());
        playRollTick();
        render();
      },
    });

    function arcPath(cx, cy, r, a0, a1) {
      const span = a1 - a0;
      if (span <= 0.001) return "";
      if (span >= Math.PI * 2 - 0.001) return `M ${cx} ${cy - r} A ${r} ${r} 0 1 1 ${cx - 0.01} ${cy - r}`;
      const x0 = cx + r * Math.cos(a0);
      const y0 = cy + r * Math.sin(a0);
      const x1 = cx + r * Math.cos(a1);
      const y1 = cy + r * Math.sin(a1);
      const large = span > Math.PI ? 1 : 0;
      return `M ${x0.toFixed(2)} ${y0.toFixed(2)} A ${r} ${r} 0 ${large} 1 ${x1.toFixed(2)} ${y1.toFixed(2)}`;
    }

    function render() {
      drawLayer.replaceChildren();
      wheelLayer.replaceChildren();

      const diamPx = d * pxPerUnit;
      const R = diamPx / 2;
      const circPx = Math.PI * diamPx;
      const distPx = turns * circPx;
      const wheelX = xStart + distPx;
      const cy = yRuler - R;
      const theta = distPx / R;

      ctx.shape(drawLayer, "rect", { x: 24, y: yRuler, width: 592, height: 92, rx: 14, fill: "var(--surface-low)", stroke: "var(--line)" });
      ctx.shape(drawLayer, "line", { x1: xStart - 16, y1: yRuler, x2: 596, y2: yRuler, stroke: "var(--ink)", "stroke-width": 3 });

      const maxUnits = Math.floor((580 - xStart) / pxPerUnit);
      for (let u = 0; u <= maxUnits; u++) {
        const tx = xStart + u * pxPerUnit;
        ctx.shape(drawLayer, "line", { x1: tx, y1: yRuler, x2: tx, y2: yRuler + 9, stroke: "var(--muted)", "stroke-width": 1.6 });
        ctx.shape(drawLayer, "text", { x: tx, y: yRuler + 22, "text-anchor": "middle", "font-size": 11, "font-weight": 700, fill: "var(--muted)" }, String(u));
      }

      for (let k = 1; k <= 3; k++) {
        const dxTick = xStart + k * diamPx;
        if (dxTick > 590) break;
        ctx.shape(drawLayer, "line", { x1: dxTick, y1: yRuler - 6, x2: dxTick, y2: yRuler + 32, stroke: "var(--geo-svg-blue)", "stroke-width": 2, "stroke-dasharray": "4 3" });
        ctx.shape(drawLayer, "text", { x: dxTick, y: yRuler + 46, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--geo-svg-blue)" }, `${k}d`);
      }

      const piTickX = xStart + circPx;
      ctx.shape(drawLayer, "line", { x1: piTickX, y1: yRuler - 10, x2: piTickX, y2: yRuler + 64, stroke: "var(--geo-svg-green)", "stroke-width": 2, "stroke-dasharray": "3 3", opacity: turns >= 0.85 ? 0.95 : 0.45 });
      ctx.shape(drawLayer, "text", { x: piTickX, y: yRuler + 78, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--geo-svg-green)" }, `πd ≈ ${(Math.PI * d).toFixed(2)}`);

      const firstTurnPx = Math.min(distPx, circPx);
      if (firstTurnPx > 0.5) ctx.shape(drawLayer, "line", { x1: xStart, y1: yRuler, x2: xStart + firstTurnPx, y2: yRuler, stroke: "var(--geo-svg-red)", "stroke-width": 7, "stroke-linecap": "round" });
      if (distPx > circPx + 0.5) ctx.shape(drawLayer, "line", { x1: xStart + circPx, y1: yRuler, x2: wheelX, y2: yRuler, stroke: "var(--geo-svg-green)", "stroke-width": 7, "stroke-linecap": "round" });

      ctx.shape(drawLayer, "circle", { cx: xStart, cy: yRuler, r: 5.5, fill: "var(--geo-svg-red)" });
      ctx.shape(wheelLayer, "circle", { cx: wheelX, cy, r: R, fill: "var(--geo-svg-wheel-fill)", "fill-opacity": 0.9, stroke: "var(--geo-svg-rim-muted)", "stroke-width": 6 });

      const remainFrac = clamp(1 - turns, 0, 1);
      if (remainFrac > 0.005) {
        ctx.shape(wheelLayer, "path", { d: arcPath(wheelX, cy, R, Math.PI / 2 + theta, Math.PI / 2 + Math.PI * 2), fill: "none", stroke: "var(--geo-svg-red)", "stroke-width": 6.5, "stroke-linecap": "round" });
      }

      for (let i = 0; i < 6; i++) {
        const ang = theta + (i * Math.PI) / 3;
        ctx.shape(wheelLayer, "line", { x1: wheelX, y1: cy, x2: wheelX + (R - 4) * Math.cos(ang), y2: cy + (R - 4) * Math.sin(ang), stroke: "var(--geo-svg-spoke)", "stroke-width": 2 });
      }

      ctx.shape(wheelLayer, "line", { x1: wheelX - R + 3, y1: cy, x2: wheelX + R - 3, y2: cy, stroke: "var(--geo-svg-blue)", "stroke-width": 2.4, "stroke-dasharray": "4 3" });
      ctx.shape(wheelLayer, "text", { x: wheelX, y: cy - R - 12, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--geo-svg-blue)" }, `d = ${d}`);

      const dotAng = Math.PI / 2 + theta;
      ctx.shape(wheelLayer, "circle", { cx: wheelX + R * Math.cos(dotAng), cy: cy + R * Math.sin(dotAng), r: 6.5, fill: "#fbbf24", stroke: "var(--geo-svg-red)", "stroke-width": 2.5 });
      moveHandle(wheelHandle, wheelX, cy);

      const distUnits = distPx / pxPerUnit;
      const ratio = distUnits / d;
      const atOneTurn = Math.abs(turns - 1) < 0.018;
      if (atOneTurn && !wonOnce) {
        wonOnce = true;
        ctx.sfx.win();
      } else if (!atOneTurn) {
        wonOnce = false;
      }

      ctx.status(
        atOneTurn
          ? `🌟 Full turn! The wheel rolled ${ratio.toFixed(4)} diameters — right at π = 3.14159…!`
          : turns > 0.02
            ? `Rolled ${ratio.toFixed(2)} diameters (${distUnits.toFixed(2)} units) — aim for 1 full turn!`
            : "Drag the wheel hub ⇄ to unroll its red ribbon onto the ruler!",
        atOneTurn ? "good" : "",
      );

      addReadout(ctx, [
        ["Diameter (d)", `${d} u`],
        ["Rolled Distance", `${distUnits.toFixed(2)} u`],
        ["Distance / d", `${ratio.toFixed(4)} d`, atOneTurn ? "var(--success)" : undefined],
        ["Full Circumference", `πd ≈ ${(Math.PI * d).toFixed(3)} u`],
      ]);
    }

    ctrlRow(ctx, [
      ctx.chipGroup([{ value: 1, label: "d = 1" }, { value: 2, label: "d = 2" }, { value: 3, label: "d = 3" }], d, (v) => {
        stopAnim();
        d = Number(v);
        turns = clamp(turns, 0, maxTurns());
        render();
      }),
    ]);
    ctrlRow(ctx, [
      ctx.btn("▶ Roll 1 Turn", () => {
        stopAnim();
        turns = 0;
        const t0 = performance.now();
        const step = (now) => {
          turns = clamp((now - t0) / 1800, 0, 1);
          render();
          if (turns < 1) animId = requestAnimationFrame(step);
          else {
            animId = 0;
            ctx.sfx.win();
          }
        };
        animId = requestAnimationFrame(step);
      }, { className: "geo-btn-mint" }),
      ctx.btn("↺ Reset", () => {
        stopAnim();
        turns = 0;
        ctx.sfx.whoosh();
        render();
      }),
    ]);

    render();
  }

  // 1.3 Triangle Area by Shearing (½bh)
  function mountTriangleShearArea(ctx) {
    const svg = ctx.svg("Shear a triangle's peak along a parallel track while area ½bh stays locked", "0 0 640 400");
    ctx.stage.append(svg);

    const drawLayer = ctx.shape(svg, "g", {});
    const handlesLayer = ctx.shape(svg, "g", {});

    const xA = 156;
    const yBase = 294;
    const unitPx = 28;
    const xHeightRail = 74;

    let b = 6;
    let h = 5;
    let lean = 2.5;
    let showTwin = true;
    let showGrid = true;
    let lastLeanTick = Math.round(lean * 2);

    const hPeak = ctx.handle(handlesLayer, 226, 154, {
      color: "var(--geo-svg-amber)",
      r: 13,
      label: "C",
      pulse: true,
      attrs: { "aria-label": "Shear top peak C horizontally" },
      onDrag: (px) => {
        lean = clamp((px - xA) / unitPx, -2.5, 13.5);
        const tick = Math.round(lean * 2);
        if (tick !== lastLeanTick) {
          lastLeanTick = tick;
          ctx.sfx.pop();
        }
        render();
      },
    });
    const hBase = ctx.handle(handlesLayer, xA + b * unitPx, yBase, {
      color: "var(--geo-svg-green)",
      r: 11,
      label: "b",
      attrs: { "aria-label": "Drag base width b" },
      onDrag: (px) => {
        b = clamp(Math.round(((px - xA) / unitPx) * 2) / 2, 2, 10);
        render();
      },
    });
    const hHeight = ctx.handle(handlesLayer, xHeightRail, yBase - h * unitPx, {
      color: "var(--geo-svg-blue)",
      r: 11,
      label: "h",
      attrs: { "aria-label": "Drag triangle height h" },
      onDrag: (_, py) => {
        h = clamp(Math.round(((yBase - py) / unitPx) * 2) / 2, 2, 7);
        render();
      },
    });

    function render() {
      drawLayer.replaceChildren();
      const ySky = yBase - h * unitPx;
      const Ax = xA;
      const Bx = xA + b * unitPx;
      const Cx = clamp(xA + lean * unitPx, 88, 578);

      if (showGrid) {
        for (let gx = 98; gx <= 586; gx += unitPx) {
          ctx.shape(drawLayer, "line", { x1: gx, y1: 70, x2: gx, y2: yBase, stroke: "var(--geo-svg-green)", "stroke-width": 1, opacity: 0.16 });
        }
        for (let gy = yBase; gy >= 70; gy -= unitPx) {
          ctx.shape(drawLayer, "line", { x1: 98, y1: gy, x2: 586, y2: gy, stroke: "var(--geo-svg-green)", "stroke-width": 1, opacity: 0.16 });
        }
      }

      ctx.shape(drawLayer, "line", { x1: xHeightRail, y1: yBase - 7 * unitPx, x2: xHeightRail, y2: yBase, stroke: "var(--geo-svg-blue)", "stroke-width": 3, "stroke-linecap": "round", opacity: 0.48 });
      ctx.shape(drawLayer, "line", { x1: xHeightRail, y1: ySky, x2: 594, y2: ySky, stroke: "var(--geo-svg-amber)", "stroke-width": 2.4, "stroke-dasharray": "7 5" });
      ctx.shape(drawLayer, "text", { x: 590, y: ySky - 10, "text-anchor": "end", "font-size": 12, "font-weight": 800, fill: "var(--geo-svg-amber)" }, `Parallel Sky Track (h = ${h.toFixed(1)})`);
      ctx.shape(drawLayer, "line", { x1: 74, y1: yBase, x2: 594, y2: yBase, stroke: "var(--ink)", "stroke-width": 2.5 });

      if (showTwin) {
        const placeRight = Cx + b * unitPx <= 604;
        const twinPts = placeRight
          ? `${Bx},${yBase} ${Cx},${ySky} ${Cx + b * unitPx},${ySky}`
          : `${Ax},${yBase} ${Cx},${ySky} ${Cx - b * unitPx},${ySky}`;
        ctx.shape(drawLayer, "polygon", { points: twinPts, fill: "var(--geo-svg-amber-fill)", "fill-opacity": 0.72, stroke: "var(--geo-svg-amber)", "stroke-width": 2.2, "stroke-dasharray": "5 4" });
      }

      ctx.shape(drawLayer, "polygon", { points: `${Ax},${yBase} ${Bx},${yBase} ${Cx},${ySky}`, fill: "var(--geo-svg-green-poly)", "fill-opacity": 0.78, stroke: "var(--geo-svg-green)", "stroke-width": 3.5, "stroke-linejoin": "round" });
      ctx.shape(drawLayer, "line", { x1: Cx, y1: ySky, x2: Cx, y2: yBase, stroke: "var(--geo-svg-blue)", "stroke-width": 2.5, "stroke-dasharray": "4 3" });
      ctx.shape(drawLayer, "rect", { x: Cx, y: yBase - 10, width: 10, height: 10, fill: "none", stroke: "var(--geo-svg-blue)", "stroke-width": 2 });
      ctx.shape(drawLayer, "circle", { cx: Ax, cy: yBase, r: 5, fill: "var(--geo-svg-green)" });
      ctx.shape(drawLayer, "text", { x: Ax - 10, y: yBase + 20, "font-size": 12.5, "font-weight": 800, fill: "var(--ink)" }, "A");
      ctx.shape(drawLayer, "text", { x: (Ax + Bx) / 2, y: yBase + 22, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--geo-svg-green)" }, `base b = ${b.toFixed(1)}`);

      const area = 0.5 * b * h;
      const barW = clamp((area / 35) * 340, 20, 340);
      ctx.shape(drawLayer, "rect", { x: 156, y: 340, width: 340, height: 22, rx: 11, fill: "var(--surface-low)", stroke: "var(--line)" });
      ctx.shape(drawLayer, "rect", { x: 156, y: 340, width: barW, height: 22, rx: 11, fill: "var(--geo-svg-green)" });
      ctx.shape(drawLayer, "text", { x: 146, y: 355, "text-anchor": "end", "font-size": 12, "font-weight": 800, fill: "var(--ink)" }, "Locked Area");
      ctx.shape(drawLayer, "text", { x: 506, y: 355, "font-size": 12.5, "font-weight": 800, fill: "var(--geo-svg-green)" }, `${area.toFixed(2)} sq u`);

      moveHandle(hPeak, Cx, ySky);
      moveHandle(hBase, Bx, yBase);
      moveHandle(hHeight, xHeightRail, ySky);

      ctx.status(`Slide C anywhere along the sky track — Area stays locked at ½(${b.toFixed(1)})(${h.toFixed(1)}) = ${area.toFixed(2)}!`, "good");
      addReadout(ctx, [
        ["Base (b)", `${b.toFixed(1)} u`],
        ["Height (h)", `${h.toFixed(1)} u`],
        ["Peak Lean", `${((Cx - Ax) / unitPx).toFixed(1)} u`],
        ["Area = ½·b·h", `${area.toFixed(2)} sq u`, "var(--success)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("👯 Twin", (e) => {
        showTwin = !showTwin;
        e.currentTarget.setAttribute("aria-pressed", String(showTwin));
        ctx.sfx.pop();
        render();
      }, { pressed: showTwin, className: "geo-btn-amber" }),
      ctx.btn("▦ Grid", (e) => {
        showGrid = !showGrid;
        e.currentTarget.setAttribute("aria-pressed", String(showGrid));
        ctx.sfx.pop();
        render();
      }, { pressed: showGrid, className: "geo-btn-mint" }),
    ]);
    ctrlRow(ctx, [
      ctx.btn("↺ Center Peak", () => {
        lean = b / 2;
        ctx.sfx.whoosh();
        render();
      }),
      ctx.btn("Lean Far", () => {
        lean = b + 3.5;
        ctx.sfx.pop();
        render();
      }, { className: "geo-btn-sky" }),
    ]);

    render();
  }

  // 1.4 Symmetry Mirror Sketchpad
  function mountSymmetryMirror(ctx) {
    const svg = ctx.svg("Freehand symmetry mirror drawing canvas", "0 0 640 400");
    ctx.stage.append(svg);

    const cx = 320;
    const cy = 200;
    const radius = 164;
    let folds = 4;
    let color = "#0f6e56";
    const strokes = [];
    let activeStroke = null;
    let guidePt = [410, 145];

    const drawSurfaceLayer = ctx.shape(svg, "g", {});
    ctx.shape(drawSurfaceLayer, "circle", { cx, cy, r: radius, fill: "var(--surface-lowest)", stroke: "var(--line-strong)", "stroke-width": 2 });
    const axesLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const artLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const guideLayer = ctx.shape(svg, "g", {});

    function clampToDisk(x, y) {
      const dx = x - cx;
      const dy = y - cy;
      const d = Math.hypot(dx, dy);
      if (d <= radius - 6) return [x, y];
      const s = (radius - 6) / (d || 1);
      return [cx + dx * s, cy + dy * s];
    }

    function mirrorPoints(pts) {
      const paths = [];
      const count = folds === 1 ? 1 : folds;
      for (let k = 0; k < count; k++) {
        const ang = (k * Math.PI) / count;
        const rot = (k * 2 * Math.PI) / count;
        if (folds === 1) {
          paths.push(pts);
          paths.push(pts.map(([x, y]) => [2 * cx - x, y]));
        } else {
          const cosR = Math.cos(rot);
          const sinR = Math.sin(rot);
          paths.push(pts.map(([x, y]) => [cx + (x - cx) * cosR - (y - cy) * sinR, cy + (x - cx) * sinR + (y - cy) * cosR]));
          const cos2 = Math.cos(2 * ang);
          const sin2 = Math.sin(2 * ang);
          paths.push(pts.map(([x, y]) => [cx + (x - cx) * cos2 + (y - cy) * sin2, cy + (x - cx) * sin2 - (y - cy) * cos2]));
        }
      }
      return paths;
    }

    const toD = (pts) => (pts.length ? pts.map((p, idx) => (idx === 0 ? "M " : "L ") + p[0].toFixed(1) + " " + p[1].toFixed(1)).join(" ") : "");

    const guideHandle = ctx.handle(guideLayer, guidePt[0], guidePt[1], {
      color,
      r: 12,
      label: "✎",
      pulse: true,
      onDrag: {
        onStart: (x, y) => {
          const p = clampToDisk(x, y);
          guidePt = p;
          activeStroke = { color, pts: [p] };
          render();
        },
        onMove: (x, y) => {
          const p = clampToDisk(x, y);
          guidePt = p;
          if (activeStroke) {
            const last = activeStroke.pts[activeStroke.pts.length - 1];
            if (Math.hypot(p[0] - last[0], p[1] - last[1]) > 3) activeStroke.pts.push(p);
          }
          render();
        },
        onEnd: () => {
          if (activeStroke && activeStroke.pts.length > 0) {
            if (activeStroke.pts.length === 1) activeStroke.pts.push([activeStroke.pts[0][0] + 1, activeStroke.pts[0][1] + 1]);
            strokes.push(activeStroke);
            ctx.sfx.chime();
          }
          activeStroke = null;
          render();
        },
      },
    });

    function render() {
      axesLayer.replaceChildren();
      artLayer.replaceChildren();

      const numAxes = folds === 1 ? 1 : folds;
      for (let k = 0; k < numAxes; k++) {
        const ang = folds === 1 ? Math.PI / 2 : (k * Math.PI) / numAxes;
        const dx = Math.cos(ang) * radius;
        const dy = Math.sin(ang) * radius;
        ctx.shape(axesLayer, "line", { x1: cx - dx, y1: cy - dy, x2: cx + dx, y2: cy + dy, stroke: "#0284c7", "stroke-width": 1.6, "stroke-dasharray": "6 5", opacity: 0.45 });
      }

      const all = activeStroke ? [...strokes, activeStroke] : strokes;
      for (const st of all) {
        for (const pathPts of mirrorPoints(st.pts)) {
          ctx.shape(artLayer, "path", { d: toD(pathPts), fill: "none", stroke: st.color, "stroke-width": 5, "stroke-linecap": "round", "stroke-linejoin": "round" });
        }
      }

      moveHandle(guideHandle, guidePt[0], guidePt[1], color);

      const copiesCount = folds === 1 ? 2 : folds * 2;
      ctx.status(`Draw anywhere inside the circle! ${copiesCount} mirrored paths live.`);
      addReadout(ctx, [
        ["Mirror Axes", folds === 1 ? "1 (Butterfly)" : `${folds}-fold Kaleidoscope`],
        ["Mirrored Copies", `${copiesCount}×`],
        ["Brushstrokes", String(strokes.length)],
      ]);
    }

    ctx.drag(drawSurfaceLayer, {
      onStart: (x, y) => {
        const p = clampToDisk(x, y);
        guidePt = p;
        activeStroke = { color, pts: [p] };
        render();
      },
      onMove: (x, y) => {
        if (!activeStroke) return;
        const p = clampToDisk(x, y);
        guidePt = p;
        const last = activeStroke.pts[activeStroke.pts.length - 1];
        if (Math.hypot(p[0] - last[0], p[1] - last[1]) > 3) activeStroke.pts.push(p);
        render();
      },
      onEnd: () => {
        if (activeStroke && activeStroke.pts.length > 0) {
          if (activeStroke.pts.length === 1) activeStroke.pts.push([activeStroke.pts[0][0] + 1, activeStroke.pts[0][1] + 1]);
          strokes.push(activeStroke);
          ctx.sfx.chime();
        }
        activeStroke = null;
        render();
      },
    });

    ctrlRow(ctx, [
      ctx.chipGroup([{ value: 1, label: "1-Fold" }, { value: 2, label: "2-Fold" }, { value: 4, label: "4-Fold" }, { value: 6, label: "6-Fold" }], folds, (v) => {
        folds = Number(v);
        render();
      }),
    ]);
    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "#0f6e56", label: "Jade" },
          { value: "#dc5434", label: "Coral" },
          { value: "#0284c7", label: "Sky" },
          { value: "#d97706", label: "Gold" },
          { value: "#6d28d9", label: "Berry" },
        ],
        color,
        (v) => {
          color = v;
          render();
        },
      ),
    ]);
    ctrlRow(ctx, [
      ctx.btn("↶ Undo", () => {
        if (strokes.length) {
          strokes.pop();
          ctx.sfx.pop();
          render();
        }
      }),
      ctx.btn("↺ Clear Canvas", () => {
        strokes.length = 0;
        ctx.sfx.whoosh();
        render();
      }, { variant: "danger" }),
    ]);

    render();
  }

  // 1.5 3-6: Tangram Tiling Studio
  function mountTangramTiling(ctx) {
    const svg = ctx.svg("Drag and turn wooden tangram pieces to build pictures", "0 0 640 400");
    ctx.stage.append(svg);
    const drawLayer = ctx.shape(svg, "g", {});
    const pieceLayer = ctx.shape(svg, "g", {});

    const S = 110;
    const baseShapes = [
      { id: "big1", name: "Big △ 1", pts: [[0, 0], [S, 0], [0, S]], fill: "#10b981", stroke: "#065f46" },
      { id: "big2", name: "Big △ 2", pts: [[0, 0], [S, 0], [0, S]], fill: "#0ea5e9", stroke: "#075985" },
      { id: "med", name: "Med △", pts: [[0, 0], [S * 0.707, 0], [0, S * 0.707]], fill: "#f59e0b", stroke: "#92400e" },
      { id: "sm1", name: "Small △ 1", pts: [[0, 0], [S / 2, 0], [0, S / 2]], fill: "#ec4899", stroke: "#9d174d" },
      { id: "sm2", name: "Small △ 2", pts: [[0, 0], [S / 2, 0], [0, S / 2]], fill: "#8b5cf6", stroke: "#5b21b6" },
      { id: "sq", name: "Square", pts: [[0, 0], [S * 0.354, 0], [S * 0.354, S * 0.354], [0, S * 0.354]], fill: "#ef4444", stroke: "#991b1b" },
      { id: "para", name: "Slant", pts: [[0, 0], [S / 2, 0], [S * 0.75, S * 0.25], [S * 0.25, S * 0.25]], fill: "#14b8a6", stroke: "#115e59" },
    ];

    const presets = {
      square: {
        label: "Square",
        silhouette: [[240, 120], [400, 120], [400, 280], [240, 280]],
        pieces: [
          { x: 256, y: 158, rot: 45 },
          { x: 294, y: 196, rot: 135 },
          { x: 356, y: 244, rot: 225 },
          { x: 332, y: 158, rot: 315 },
          { x: 292, y: 246, rot: 225 },
          { x: 332, y: 198, rot: 45 },
          { x: 266, y: 210, rot: 90 },
        ],
      },
      house: {
        label: "Cozy House",
        silhouette: [[245, 195], [320, 115], [395, 195], [395, 300], [245, 300]],
        pieces: [
          { x: 300, y: 146, rot: 45 },
          { x: 304, y: 244, rot: 315 },
          { x: 344, y: 238, rot: 90 },
          { x: 274, y: 262, rot: 180 },
          { x: 344, y: 186, rot: 180 },
          { x: 296, y: 218, rot: 0 },
          { x: 345, y: 146, rot: 45 },
        ],
      },
      rocket: {
        label: "Rocket",
        silhouette: [[320, 76], [372, 162], [372, 290], [406, 326], [234, 326], [268, 290], [268, 162]],
        pieces: [
          { x: 320, y: 220, rot: 135 },
          { x: 318, y: 272, rot: 315 },
          { x: 320, y: 138, rot: 45 },
          { x: 268, y: 298, rot: 90 },
          { x: 372, y: 298, rot: 0 },
          { x: 302, y: 174, rot: 0 },
          { x: 320, y: 316, rot: 0 },
        ],
      },
    };

    let targetKey = "square";
    let state = baseShapes.map((b, i) => ({
      ...b,
      x: 112 + (i % 4) * 124,
      y: i < 4 ? 132 : 276,
      rot: i * 45,
    }));
    let selected = 0;
    let dragInfo = null;

    function transformPts(piece) {
      const cx = piece.pts.reduce((s, p) => s + p[0], 0) / piece.pts.length;
      const cy = piece.pts.reduce((s, p) => s + p[1], 0) / piece.pts.length;
      const rad = (piece.rot * Math.PI) / 180;
      const cos = Math.cos(rad);
      const sin = Math.sin(rad);
      return piece.pts.map(([px, py]) => {
        const dx = px - cx;
        const dy = py - cy;
        return [piece.x + dx * cos - dy * sin, piece.y + dx * sin + dy * cos];
      });
    }

    function render() {
      drawLayer.replaceChildren();
      pieceLayer.replaceChildren();

      const sil = presets[targetKey].silhouette;
      ctx.shape(drawLayer, "polygon", {
        points: polyStr(sil),
        fill: "var(--surface-low)",
        stroke: "var(--line-strong)",
        "stroke-width": 2.5,
        "stroke-dasharray": "7 5",
      });
      ctx.shape(drawLayer, "text", { x: 320, y: 46, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--muted)" }, `Target Frame: ${presets[targetKey].label} · Drag pieces inside!`);

      let insideCount = 0;
      const minX = Math.min(...sil.map((p) => p[0])) - 18;
      const maxX = Math.max(...sil.map((p) => p[0])) + 18;
      const minY = Math.min(...sil.map((p) => p[1])) - 18;
      const maxY = Math.max(...sil.map((p) => p[1])) + 18;

      state.forEach((piece, idx) => {
        const pts = transformPts(piece);
        if (piece.x >= minX && piece.x <= maxX && piece.y >= minY && piece.y <= maxY) insideCount++;
        const poly = ctx.shape(pieceLayer, "polygon", {
          points: polyStr(pts),
          fill: piece.fill,
          "fill-opacity": 0.85,
          stroke: idx === selected ? "#fbbf24" : piece.stroke,
          "stroke-width": idx === selected ? 4 : 2.2,
          "stroke-linejoin": "round",
          "data-piece": idx,
          style: "cursor: grab",
        });
        poly.dataset.piece = String(idx);
      });

      const cur = state[selected];
      ctx.status(
        insideCount === 7
          ? `🌟 Awesome! All 7 tangram pieces are gathered inside the ${presets[targetKey].label} frame!`
          : `Moved ${insideCount}/7 pieces into the frame. Tap a piece to turn ↻ it!`,
        insideCount === 7 ? "good" : "",
      );
      addReadout(ctx, [
        ["Selected Piece", cur.name],
        ["Rotation", `${((cur.rot % 360) + 360) % 360}°`],
        ["In Target Frame", `${insideCount} / 7`],
      ]);
    }

    ctx.drag(pieceLayer, {
      onStart: (x, y, e) => {
        const pIdx = e.target?.dataset?.piece;
        if (pIdx === undefined) return;
        selected = Number(pIdx);
        dragInfo = { idx: selected, dx: x - state[selected].x, dy: y - state[selected].y, moved: false, sx: x, sy: y };
        render();
      },
      onMove: (x, y) => {
        if (!dragInfo) return;
        if (Math.hypot(x - dragInfo.sx, y - dragInfo.sy) > 4) dragInfo.moved = true;
        state[dragInfo.idx].x = clamp(x - dragInfo.dx, 50, 590);
        state[dragInfo.idx].y = clamp(y - dragInfo.dy, 50, 355);
        render();
      },
      onEnd: () => {
        if (dragInfo && !dragInfo.moved) {
          state[dragInfo.idx].rot = (state[dragInfo.idx].rot + 45) % 360;
          ctx.sfx.pop();
          render();
        } else if (dragInfo) {
          ctx.sfx.pop();
        }
        dragInfo = null;
      },
    });

    ctrlRow(ctx, [
      ctx.chipGroup(
        Object.entries(presets).map(([k, v]) => ({ value: k, label: v.label })),
        targetKey,
        (v) => {
          targetKey = v;
          render();
        },
      ),
    ]);
    ctrlRow(ctx, [
      ctx.btn("↻ Turn 45°", () => {
        state[selected].rot = (state[selected].rot + 45) % 360;
        ctx.sfx.whoosh();
        render();
      }, { className: "geo-btn-sky" }),
      ctx.btn("✨ Solve Hint", () => {
        const sol = presets[targetKey].pieces;
        state = state.map((p, i) => ({ ...p, ...sol[i] }));
        ctx.sfx.win();
        render();
      }, { className: "geo-btn-mint" }),
      ctx.btn("↺ Scatter", () => {
        state = state.map((p, i) => ({ ...p, x: 108 + (i % 4) * 130, y: i < 4 ? 124 : 284, rot: i * 45 }));
        ctx.sfx.whoosh();
        render();
      }),
    ]);

    render();
  }

  // 1.6 3-6: Corners & Curves Explorer
  function mountCornersAndCurves(ctx) {
    const svg = ctx.svg("Pull the roundness handle to morph between sharp corners and smooth curves", "0 0 640 400");
    ctx.stage.append(svg);

    const drawLayer = ctx.shape(svg, "g", {});
    const handlesLayer = ctx.shape(svg, "g", {});

    let sides = 4;
    let roundness = 0.2;

    const hRound = ctx.handle(handlesLayer, 200, 344, {
      color: "#d97706",
      r: 13,
      label: "◠",
      pulse: true,
      attrs: { "aria-label": "Roundness slider handle" },
      onDrag: (px) => {
        roundness = clamp((px - 140) / 360, 0, 1);
        render();
      },
    });

    function buildRoundedPoly(cx, cy, r, n, roundFrac) {
      const pts = Array.from({ length: n }, (_, i) => {
        const a = (i / n) * Math.PI * 2 - Math.PI / 2 - Math.PI / n;
        return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
      });
      if (roundFrac <= 0.02) return `M ${pts.map((p) => p.map((v) => v.toFixed(1)).join(" ")).join(" L ")} Z`;
      const dParts = [];
      for (let i = 0; i < n; i++) {
        const prev = pts[(i - 1 + n) % n];
        const curr = pts[i];
        const next = pts[(i + 1) % n];
        const f = clamp(roundFrac * 0.48, 0.01, 0.48);
        const p1 = lerpPt(curr, prev, f);
        const p2 = lerpPt(curr, next, f);
        if (i === 0) dParts.push(`M ${p1[0].toFixed(1)} ${p1[1].toFixed(1)}`);
        else dParts.push(`L ${p1[0].toFixed(1)} ${p1[1].toFixed(1)}`);
        dParts.push(`Q ${curr[0].toFixed(1)} ${curr[1].toFixed(1)} ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`);
      }
      dParts.push("Z");
      return dParts.join(" ");
    }

    function render() {
      drawLayer.replaceChildren();
      const cx = 320;
      const cy = 176;
      const R = 114;

      if (roundness >= 0.96) {
        ctx.shape(drawLayer, "circle", { cx, cy, r: R * Math.cos(Math.PI / sides) + (R - R * Math.cos(Math.PI / sides)) * 0.4, fill: "var(--geo-svg-blue-fill)", stroke: "var(--geo-svg-blue)", "stroke-width": 4.5 });
      } else {
        ctx.shape(drawLayer, "path", {
          d: buildRoundedPoly(cx, cy, R, sides, roundness),
          fill: roundness < 0.15 ? "var(--geo-svg-green-fill)" : "var(--geo-svg-amber-fill)",
          stroke: roundness < 0.15 ? "var(--geo-svg-green)" : "var(--geo-svg-amber)",
          "stroke-width": 4.5,
          "stroke-linejoin": "round",
        });
      }

      if (roundness < 0.15) {
        for (let i = 0; i < sides; i++) {
          const a = (i / sides) * Math.PI * 2 - Math.PI / 2 - Math.PI / sides;
          ctx.shape(drawLayer, "circle", { cx: cx + R * Math.cos(a), cy: cy + R * Math.sin(a), r: 6.5, fill: "#dc5434" });
        }
      }

      ctx.shape(drawLayer, "line", { x1: 140, y1: 344, x2: 500, y2: 344, stroke: "var(--line-strong)", "stroke-width": 7, "stroke-linecap": "round" });
      ctx.shape(drawLayer, "line", { x1: 140, y1: 344, x2: 140 + roundness * 360, y2: 344, stroke: "#d97706", "stroke-width": 7, "stroke-linecap": "round" });
      ctx.shape(drawLayer, "text", { x: 126, y: 348, "text-anchor": "end", "font-size": 12.5, "font-weight": 800, fill: "var(--geo-svg-green)" }, "Sharp");
      ctx.shape(drawLayer, "text", { x: 514, y: 348, "font-size": 12.5, "font-weight": 800, fill: "var(--geo-svg-blue)" }, "Round");

      moveHandle(hRound, 140 + roundness * 360, 344);

      const stateLabel = roundness < 0.12 ? "Pointy Corners!" : roundness > 0.94 ? "All Smooth Curve!" : "Soft Rounded Corners";
      ctx.status(stateLabel, roundness > 0.94 || roundness < 0.12 ? "good" : "");
      addReadout(ctx, [
        ["Base Shape", `${sides}-sided polygon`],
        ["Sharp Corners", roundness < 0.12 ? String(sides) : "0 (smoothed!)"],
        ["Roundness", `${Math.round(roundness * 100)}%`],
      ]);
    }

    ctrlRow(ctx, [
      ctx.chipGroup([3, 4, 5, 6].map((k) => ({ value: k, label: `${k} Sides` })), sides, (v) => {
        sides = Number(v);
        render();
      }),
    ]);
    ctrlRow(ctx, [
      ctx.btn("Sharp Corners", () => {
        roundness = 0;
        ctx.sfx.pop();
        render();
      }, { className: "geo-btn-mint" }),
      ctx.btn("Smooth Curve", () => {
        roundness = 1;
        ctx.sfx.chime();
        render();
      }, { className: "geo-btn-sky" }),
    ]);

    render();
  }

  // 1.7 3-6: Growing Squares & Tile Arrays
  function mountGrowingSquares(ctx) {
    const svg = ctx.svg("Drag the corner handle to grow a rectangle and count unit tiles", "0 0 640 400");
    ctx.stage.append(svg);

    const drawLayer = ctx.shape(svg, "g", {});
    const handlesLayer = ctx.shape(svg, "g", {});

    const ox = 110;
    const oy = 62;
    const cell = 40;
    let cols = 4;
    let rows = 4;

    const hCorner = ctx.handle(handlesLayer, ox + cols * cell, oy + rows * cell, {
      color: "#0f6e56",
      r: 13,
      label: "↘",
      pulse: true,
      attrs: { "aria-label": "Resize tile rectangle" },
      onDrag: (px, py) => {
        const nc = clamp(Math.round((px - ox) / cell), 1, 10);
        const nr = clamp(Math.round((py - oy) / cell), 1, 7);
        if (nc !== cols || nr !== rows) {
          cols = nc;
          rows = nr;
          ctx.sfx.pop();
          render();
        }
      },
    });

    function render() {
      drawLayer.replaceChildren();
      const isSquare = cols === rows;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          ctx.shape(drawLayer, "rect", {
            x: ox + c * cell + 1.5,
            y: oy + r * cell + 1.5,
            width: cell - 3,
            height: cell - 3,
            rx: 6,
            fill: isSquare ? "var(--geo-svg-green-fill)" : "var(--geo-svg-blue-fill)",
            stroke: isSquare ? "var(--geo-svg-green)" : "var(--geo-svg-blue)",
            "stroke-width": 2,
          });
        }
      }

      ctx.shape(drawLayer, "text", { x: ox + (cols * cell) / 2, y: oy - 14, "text-anchor": "middle", "font-size": 14, "font-weight": 800 }, `Width = ${cols}`);
      ctx.shape(drawLayer, "text", { x: ox - 16, y: oy + (rows * cell) / 2 + 5, "text-anchor": "end", "font-size": 14, "font-weight": 800 }, `H = ${rows}`);

      moveHandle(hCorner, ox + cols * cell, oy + rows * cell, isSquare ? "#0f6e56" : "#0284c7");

      const area = cols * rows;
      const perim = 2 * (cols + rows);
      ctx.status(
        isSquare
          ? `🌟 Perfect ${cols}×${cols} Square! ${area} unit tiles inside!`
          : `${cols} × ${rows} Rectangle = ${area} unit tiles.`,
        isSquare ? "good" : "",
      );
      addReadout(ctx, [
        ["Grid Size", `${cols} × ${rows}`],
        ["Tiles (Area)", `${area} sq u`],
        ["Fence (Perimeter)", `${perim} u`],
        ["Shape Type", isSquare ? "Square!" : "Rectangle", isSquare ? "var(--success)" : undefined],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Make 3×3 Square", () => {
        cols = 3;
        rows = 3;
        ctx.sfx.win();
        render();
      }, { className: "geo-btn-mint" }),
      ctx.btn("Make 5×5 Square", () => {
        cols = 5;
        rows = 5;
        ctx.sfx.win();
        render();
      }, { className: "geo-btn-amber" }),
    ]);

    render();
  }

  // 1.8 3-6: Tessellation Floor Stamps
  function mountTessellationStamps(ctx) {
    const svg = ctx.svg("Tile the floor with triangles, squares, pentagons, or hexagons", "0 0 640 400");
    ctx.stage.append(svg);

    const drawLayer = ctx.shape(svg, "g", {});
    const handlesLayer = ctx.shape(svg, "g", {});

    let shape = "hex";
    let shiftX = 0;

    const hSlide = ctx.handle(handlesLayer, 320, 356, {
      color: "#6d28d9",
      r: 12,
      label: "⇄",
      pulse: true,
      attrs: { "aria-label": "Slide tile lattice" },
      onDrag: (px) => {
        shiftX = clamp((px - 320) * 0.25, -36, 36);
        render();
      },
    });

    function regPts(cx, cy, r, n, rotDeg = 0) {
      return Array.from({ length: n }, (_, i) => {
        const a = (i * 2 * Math.PI) / n + (rotDeg * Math.PI) / 180;
        return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
      });
    }

    function render() {
      drawLayer.replaceChildren();
      const colors = ["var(--geo-svg-green-fill)", "var(--geo-svg-blue-fill)", "var(--geo-svg-amber-fill)"];
      const strokes = ["var(--geo-svg-green)", "var(--geo-svg-blue)", "var(--geo-svg-amber)"];

      if (shape === "tri") {
        const side = 62;
        const h = (side * Math.sqrt(3)) / 2;
        for (let r = 0; r < 5; r++) {
          for (let c = 0; c < 13; c++) {
            const x = 110 + c * (side / 2) + shiftX;
            const y = 78 + r * h;
            const up = (r + c) % 2 === 0;
            const pts = up
              ? [[x, y + h], [x + side / 2, y], [x + side, y + h]]
              : [[x, y], [x + side, y], [x + side / 2, y + h]];
            ctx.shape(drawLayer, "polygon", { points: polyStr(pts), fill: colors[(r + c) % 2], stroke: strokes[(r + c) % 2], "stroke-width": 2 });
          }
        }
      } else if (shape === "sq") {
        const s = 54;
        for (let r = 0; r < 5; r++) {
          for (let c = 0; c < 8; c++) {
            ctx.shape(drawLayer, "rect", {
              x: 104 + c * s + shiftX,
              y: 58 + r * s,
              width: s,
              height: s,
              fill: colors[(r + c) % 2],
              stroke: strokes[(r + c) % 2],
              "stroke-width": 2,
            });
          }
        }
      } else if (shape === "hex") {
        const R = 36;
        const dx = R * 1.5;
        const dy = R * Math.sqrt(3);
        for (let c = 0; c < 8; c++) {
          for (let r = 0; r < 4; r++) {
            const cx = 132 + c * dx + shiftX;
            const cy = 92 + r * dy + (c % 2 ? dy / 2 : 0);
            ctx.shape(drawLayer, "polygon", {
              points: polyStr(regPts(cx, cy, R, 6, 0)),
              fill: colors[(r + c) % 3],
              stroke: strokes[(r + c) % 3],
              "stroke-width": 2,
            });
          }
        }
      } else {
        // Regular pentagons leave gaps!
        const R = 42;
        for (let r = 0; r < 3; r++) {
          for (let c = 0; c < 5; c++) {
            const cx = 152 + c * 82 + shiftX;
            const cy = 104 + r * 82;
            ctx.shape(drawLayer, "polygon", {
              points: polyStr(regPts(cx, cy, R, 5, -90)),
              fill: "var(--geo-svg-amber-fill)",
              stroke: "var(--geo-svg-red)",
              "stroke-width": 2.4,
            });
          }
        }
      }

      moveHandle(hSlide, 320 + shiftX * 4, 356);

      const tiles = shape !== "pent";
      const intAng = shape === "tri" ? 60 : shape === "sq" ? 90 : shape === "hex" ? 120 : 108;
      ctx.status(
        tiles
          ? `🌟 Zero gaps! ${360 / intAng} corners of ${intAng}° meet neatly to make 360°!`
          : "⚠️ Look at the gaps! Regular pentagons have 108° corners, and 360 ÷ 108 doesn't fit evenly!",
        tiles ? "good" : "warn",
      );
      addReadout(ctx, [
        ["Tile Shape", shape === "tri" ? "Triangle" : shape === "sq" ? "Square" : shape === "hex" ? "Hexagon" : "Pentagon"],
        ["Corner Angle", `${intAng}°`],
        ["Fits 360°?", tiles ? "Yes! Zero gaps" : "No! Leaves gaps", tiles ? "var(--success)" : "var(--geo-svg-red)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "tri", label: "Triangles" },
          { value: "sq", label: "Squares" },
          { value: "pent", label: "Pentagons" },
          { value: "hex", label: "Hexagons" },
        ],
        shape,
        (v) => {
          shape = v;
          render();
        },
      ),
    ]);

    render();
  }

  // 1.9 3-6: 3D Shadow Silhouettes
  function mountShadowSilhouettes(ctx) {
    const svg = ctx.svg("Shine a flashlight at 3D solids from the side or top to see 2D shadows", "0 0 640 400");
    ctx.stage.append(svg);

    const drawLayer = ctx.shape(svg, "g", {});
    const handlesLayer = ctx.shape(svg, "g", {});

    let solid = "cone";
    let angleDeg = 18;

    const hLight = ctx.handle(handlesLayer, 140, 180, {
      color: "#d97706",
      r: 14,
      label: "🔦",
      pulse: true,
      attrs: { "aria-label": "Move flashlight elevation" },
      onDrag: (px, py) => {
        angleDeg = clamp(((220 - py) / 140) * 90, 0, 90);
        render();
      },
    });

    function render() {
      drawLayer.replaceChildren();
      const rad = (angleDeg * Math.PI) / 180;
      const lx = 175 - 88 * Math.cos(rad);
      const ly = 215 - 125 * Math.sin(rad);

      // Light rays
      ctx.shape(drawLayer, "polygon", { points: `${lx},${ly} 465,105 465,310`, fill: "#fef3c7", "fill-opacity": 0.42 });
      ctx.shape(drawLayer, "rect", { x: 465, y: 78, width: 120, height: 256, rx: 14, fill: "var(--surface-low)", stroke: "var(--line)" });
      ctx.shape(drawLayer, "text", { x: 525, y: 66, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800 }, "Shadow Wall");

      // Draw 3D object at (290, 215)
      const ox = 295;
      const oy = 220;
      if (solid === "cone") {
        ctx.shape(drawLayer, "polygon", { points: `${ox},${oy - 68} ${ox - 46},${oy + 42} ${ox + 46},${oy + 42}`, fill: "var(--geo-svg-green-fill)", stroke: "var(--geo-svg-green)", "stroke-width": 2.5 });
        ctx.shape(drawLayer, "ellipse", { cx: ox, cy: oy + 42, rx: 46, ry: 14, fill: "var(--geo-svg-green-poly)", stroke: "var(--geo-svg-green)", "stroke-width": 2.5 });
      } else if (solid === "cylinder") {
        ctx.shape(drawLayer, "rect", { x: ox - 44, y: oy - 50, width: 88, height: 96, fill: "var(--geo-svg-blue-fill)", stroke: "var(--geo-svg-blue)", "stroke-width": 2.5 });
        ctx.shape(drawLayer, "ellipse", { cx: ox, cy: oy - 50, rx: 44, ry: 14, fill: "var(--geo-svg-blue-fill)", stroke: "var(--geo-svg-blue)", "stroke-width": 2.5 });
        ctx.shape(drawLayer, "ellipse", { cx: ox, cy: oy + 46, rx: 44, ry: 14, fill: "var(--geo-svg-blue-fill)", stroke: "var(--geo-svg-blue)", "stroke-width": 2.5 });
      } else {
        ctx.shape(drawLayer, "rect", { x: ox - 44, y: oy - 44, width: 88, height: 88, rx: 4, fill: "var(--geo-svg-amber-fill)", stroke: "var(--geo-svg-amber)", "stroke-width": 2.5 });
      }

      // Shadow shape on wall
      const sx = 525;
      const sy = 206;
      const topView = angleDeg > 60;
      let shadowName = "";
      if (solid === "cone") {
        if (topView) {
          ctx.shape(drawLayer, "circle", { cx: sx, cy: sy, r: 42, fill: "var(--muted)", opacity: 0.75 });
          shadowName = "Circle";
        } else {
          ctx.shape(drawLayer, "polygon", { points: `${sx},${sy - 52} ${sx - 44},${sy + 44} ${sx + 44},${sy + 44}`, fill: "var(--muted)", opacity: 0.75 });
          shadowName = "Triangle";
        }
      } else if (solid === "cylinder") {
        if (topView) {
          ctx.shape(drawLayer, "circle", { cx: sx, cy: sy, r: 42, fill: "var(--muted)", opacity: 0.75 });
          shadowName = "Circle";
        } else {
          ctx.shape(drawLayer, "rect", { x: sx - 40, y: sy - 46, width: 80, height: 92, fill: "var(--muted)", opacity: 0.75 });
          shadowName = "Rectangle";
        }
      } else {
        ctx.shape(drawLayer, "rect", { x: sx - 40, y: sy - 40, width: 80, height: 80, fill: "var(--muted)", opacity: 0.75 });
        shadowName = "Square";
      }

      moveHandle(hLight, lx, ly);

      ctx.status(`From ${topView ? "above" : "the side"}, a ${solid} casts a ${shadowName} shadow!`, "good");
      addReadout(ctx, [
        ["3D Solid", solid[0].toUpperCase() + solid.slice(1)],
        ["Flashlight Angle", `${Math.round(angleDeg)}° (${topView ? "Top" : "Side"})`],
        ["2D Shadow", shadowName],
      ]);
    }

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "cone", label: "Cone" },
          { value: "cylinder", label: "Cylinder" },
          { value: "cube", label: "Cube" },
        ],
        solid,
        (v) => {
          solid = v;
          render();
        },
      ),
    ]);
    ctrlRow(ctx, [
      ctx.btn("Side Light", () => {
        angleDeg = 12;
        ctx.sfx.pop();
        render();
      }, { className: "geo-btn-amber" }),
      ctx.btn("Top Light", () => {
        angleDeg = 82;
        ctx.sfx.pop();
        render();
      }, { className: "geo-btn-sky" }),
    ]);

    render();
  }

  window.GeoLab.u1Mounts = {
    mountShapeBuilder,
    mountPiRollingWheel,
    mountTriangleShearArea,
    mountSymmetryMirror,
    mountTangramTiling,
    mountCornersAndCurves,
    mountGrowingSquares,
    mountTessellationStamps,
    mountShadowSilhouettes,
  };

  // =========================================================================
  // Synchronous Unit 1 Chapters + Lazy Unit Manifests (u1 .. u8, 70 chapters)
  // =========================================================================
  const initialChapters = [
    {
      id: "shape-builder",
      tier: "3-6",
      icon: "🔷",
      title: "Shape Builder & Turner",
      prompt: "Your quadrilateral has 4 sides and 4 corners! Pull a dot or spin ↻.",
      speech: {
        en: "Pull a corner, tap an edge to grow a side, or spin the shape around!",
        fr: "Tire un coin, touche un côté pour en ajouter un, ou fais tourner la forme !",
        zh: "拉一拉角落，点一点边长出新角，或者把图形转一转！",
        yue: "拉下啲角，點下條邊加隻角，或者轉下個圖形！",
      },
      biggerIdea: {
        summary: "Every simple polygon is built from corners (vertices) and straight sides (edges). Sliding or turning the whole shape keeps every side and angle the exact same size — mathematicians call those rigid motions!",
        formula: "Interior angle sum = (n − 2) × 180°",
        note: "Tap any numbered corner to hear its count in 4 languages.",
      },
      mount: (ctx) => mountShapeBuilder(wrapCtx(ctx)),
    },
    {
      id: "pi-rolling-wheel",
      tier: "3-6",
      icon: "⭕",
      title: "Rolling Wheel C = πd",
      prompt: "Roll the red-rimmed wheel along the ruler until its whole circle unrolls flat!",
      speech: {
        en: "Roll the wheel forward to unroll its red ribbon and discover pi!",
        fr: "Fais rouler la roue pour dérouler son ruban rouge et découvrir pi !",
        zh: "向前滚动车轮，把红彩带铺平在尺子上，看看它比三个直径多出多少！",
        yue: "向前轆個車輪，將紅絲帶攤平喺把尺上面，睇下佢比三個直徑多出幾多！",
      },
      biggerIdea: {
        summary: "Every round wheel carries a secret number along its rim. When you roll any wheel one full turn without slipping, its colored edge stretches out past three full widths (3d) and lands at 3.14159… diameters!",
        formula: "C = π · d   ⇒   C / d = π ≈ 3.14159…",
        note: "Switch between d = 1, 2, and 3 — the ratio C / d stays the exact same π!",
      },
      mount: (ctx) => mountPiRollingWheel(wrapCtx(ctx)),
    },
    {
      id: "triangle-shear-area",
      tier: "3-6",
      icon: "🔺",
      title: "Triangle Area by Shearing (½bh)",
      prompt: "Slide the top corner C along the sky track — watch the area lock steady!",
      speech: {
        en: "Slide the triangle's peak sideways along the sky track — its area never changes!",
        fr: "Fais glisser le sommet le long du ciel : son aire reste exactement la même !",
        zh: "沿着平行轨道左右拉动三角形的顶点，无论它怎么倾斜，面积永远不变！",
        yue: "沿住平行軌道左右拉動三角形嘅頂點，無論佢點斜，面積永遠唔變！",
      },
      biggerIdea: {
        summary: "Imagine slicing a triangle into thin paper strips and sliding them gently sideways. Leaning the peak along a parallel track never stretches the base or changes the height, so half-of-base-times-height stays locked!",
        formula: "Area = ½ · b · h  (invariant under parallel shear)",
        note: "Toggle Twin Parallelogram to see two matching triangles tile a full b × h parallelogram.",
      },
      mount: (ctx) => mountTriangleShearArea(wrapCtx(ctx)),
    },
    {
      id: "symmetry-mirror",
      tier: "3-6",
      icon: "🦋",
      title: "Symmetry Mirror Sketchpad",
      prompt: "Draw one swirling line and watch the mirrors echo it!",
      speech: {
        en: "Draw a curly line and watch the mirror copies dance together!",
        fr: "Dessine une boucle et regarde les reflets danser ensemble !",
        zh: "画一条弯弯的线，看看镜子里的图案一起跳舞！",
        yue: "畫一條彎彎嘅線，睇下鏡入面嘅圖案一齊跳舞！",
      },
      biggerIdea: {
        summary: "Butterfly wings and snowflakes repeat the same brushstroke across mirror lines. One-fold symmetry flips left-to-right, while four-fold and six-fold symmetry spin and reflect your drawing around the center.",
        formula: "Dihedral symmetry D_n has n mirrors and 2n matching copies",
        note: "Switch between 1, 2, 4, and 6 mirrors and pick fresh colors.",
      },
      mount: (ctx) => mountSymmetryMirror(wrapCtx(ctx)),
    },
    {
      id: "tangram-tiling",
      tier: "3-6",
      icon: "🧩",
      title: "Tangram Puzzle Builder",
      prompt: "Slide and tap the 7 colorful shapes to fill the puzzle silhouette!",
      speech: {
        en: "Drag the seven tangram shapes and tap them to spin into the picture!",
        fr: "Fais glisser les sept pièces du tangram et touche-les pour les faire tourner !",
        zh: "拖动七巧板拼块，点一点旋转角度，拼出漂亮的图案！",
        yue: "拖動七巧板拼塊，點一點轉角度，砌出靚圖案！",
      },
      biggerIdea: {
        summary: "Seven simple triangles, a square, and a slanted parallelogram can transform into a house, a rocket, or a giant square! Because you never cut or stretch the pieces, the total area stays identical.",
        formula: "Area(tangram picture) = Σ Area(piece_i) = constant",
        note: "Tap any piece without dragging to rotate it 45°.",
      },
      mount: (ctx) => mountTangramTiling(wrapCtx(ctx)),
    },
    {
      id: "corners-and-curves",
      tier: "3-6",
      icon: "◠",
      title: "Corners & Smooth Curves",
      prompt: "Slide the ◠ handle to soften sharp corners into a gentle curve!",
      speech: {
        en: "Slide the roundness knob from pointy corners all the way to a smooth circle!",
        fr: "Fais glisser le curseur des coins pointus jusqu'à la courbe toute ronde !",
        zh: "滑动圆润度按钮，看尖尖的角怎样慢慢变成圆滑的曲线！",
        yue: "拉動圓潤度滑塊，睇下尖尖嘅角點樣慢慢變成圓滑嘅曲線！",
      },
      biggerIdea: {
        summary: "Polygons have straight walls that meet at sharp corners. As you sand each corner rounder and rounder, straight sides shrink away until one smooth loop remains!",
        formula: "Rounded corner radius r → R gives circle C = 2πR",
        note: "Compare 3-sided triangles and 6-sided hexagons as they soften.",
      },
      mount: (ctx) => mountCornersAndCurves(wrapCtx(ctx)),
    },
    {
      id: "growing-squares",
      tier: "3-6",
      icon: "🟩",
      title: "Growing Square Tiles",
      prompt: "Pull the ↘ corner to grow tile rows and spot perfect squares!",
      speech: {
        en: "Pull the green corner to grow your tile garden and count every square inside!",
        fr: "Tire le coin pour agrandir le jardin de tuiles et compter les carrés !",
        zh: "拉动右下角，拼出不同的长方形和正方形方阵！",
        yue: "拉動右下角，砌出唔同嘅長方形同正方形方陣！",
      },
      biggerIdea: {
        summary: "Rows and columns of little square tiles count out area without guessing. Whenever width and height match, the shape glows green as a perfect square!",
        formula: "Area = width × height   ·   Perimeter = 2(width + height)",
        note: "Try building 3×3, 4×4, and 5×5 squares.",
      },
      mount: (ctx) => mountGrowingSquares(wrapCtx(ctx)),
    },
    {
      id: "tessellation-stamps",
      tier: "3-6",
      icon: "🐝",
      title: "Honeycomb Floor Tiler",
      prompt: "Test triangles, squares, pentagons, and hexagons — which ones leave zero gaps?",
      speech: {
        en: "Tap each tile shape to see why honeybees love hexagons with zero gaps!",
        fr: "Essaie chaque tuile pour voir pourquoi les abeilles adorent les hexagones sans espace !",
        zh: "试试不同形状的地砖，看看为什么小蜜蜂的六边形蜂巢严丝合缝！",
        yue: "試下唔同形狀嘅地磚，睇下點解蜜蜂嘅六邊形蜂巢完全冇罅隙！",
      },
      biggerIdea: {
        summary: "Around a single meeting point on a floor, corners must add up to a full 360° turn. Six triangles (6×60°), four squares (4×90°), and three hexagons (3×120°) fit snugly, while pentagons (108°) leave wedges of empty space!",
        formula: "k · θ = 360°  ⇒  only n ∈ {3, 4, 6} regular tiles fit",
        note: "Drag ⇄ to slide the pattern across the floor.",
      },
      mount: (ctx) => mountTessellationStamps(wrapCtx(ctx)),
    },
    {
      id: "shadow-silhouettes",
      tier: "3-6",
      icon: "🔦",
      title: "3D Shadow Flashlight",
      prompt: "Move the 🔦 flashlight above or beside the cone to change its 2D shadow!",
      speech: {
        en: "Shine the flashlight from the side or above to discover two shadows from one 3D shape!",
        fr: "Éclaire le cône par le côté ou par-dessus pour voir deux ombres différentes !",
        zh: "上下移动手电筒，看看同一个立体图形怎样投出三角形和圆形两种影子！",
        yue: "上下移動電筒，睇下同一個立體圖形點樣照出三角形同圓形兩種影子！",
      },
      biggerIdea: {
        summary: "A 3D object hides different flat shapes depending on where you look from. Shining light from above a cone reveals its round base, while light from the side reveals its pointy triangle profile!",
        formula: "Orthographic projection π : ℝ³ → ℝ²",
        note: "Compare Cone, Cylinder, and Cube from side and top views.",
      },
      mount: (ctx) => mountShadowSilhouettes(wrapCtx(ctx)),
    },
  ];

  const units = [
    {
      id: "u1-early-shapes",
      level: "3-6",
      course: "Early Shape Play",
      title: "Unit 1 · Shapes, Symmetry & Tiling",
      shortTitle: "Unit 1",
      icon: "🔷",
      isExtra: false,
      script: "units/u1-early-shapes.js",
      chapters: initialChapters.map((c) => ({
        id: c.id,
        tier: c.tier,
        title: c.title,
        icon: c.icon,
        prompt: c.prompt,
        formula: c.biggerIdea.formula,
        keywords: `${c.title} ${c.biggerIdea.summary}`,
      })),
    },
    {
      id: "u2-angles-area",
      level: "7-12",
      course: "Angles, Triangles & Circles",
      title: "Unit 2 · Angles, Shears & Circles",
      shortTitle: "Unit 2",
      icon: "📐",
      isExtra: false,
      script: "units/u2-angles-area.js",
      chapters: [
        { id: "pi-pizza-wedges", tier: "7-12", icon: "🍕", title: "Pizza-Wedge Area A = πr²", prompt: "Slice the pizza finer and drag ⇄ to interlock the wedges into a πr × r rectangle!", formula: "Area = (½ · 2πr) × r = πr²", keywords: "circle area pizza wedges pi" },
        { id: "similar-triangles-shadow", tier: "7-12", icon: "🌳", title: "Similar Triangles & Shadow Height", prompt: "Move the sun and walk the hiker — match both shadow triangles to measure the redwood!", formula: "H / S = h / s = tan θ", keywords: "similar triangles shadow height ratio" },
        { id: "polygon-diagonals", tier: "7-12", icon: "📐", title: "Polygon Diagonal Drawer", prompt: "Connect corners across the shape to slice it into triangles.", formula: "Diagonals = n − 3 · Triangles = n − 2", keywords: "polygon diagonals triangulation angles" },
        { id: "pythagoras-shear", tier: "7-12", icon: "🧱", title: "Pythagorean Shear Proof", prompt: "Slide the ⇄ handle to pour squares a² and b² right into c².", formula: "a² + b² = c²", keywords: "pythagorean theorem shear area" },
        { id: "angle-protractors", tier: "7-12", icon: "🧭", title: "Protractor & Angle Pairs", prompt: "Swing the rays around the protractor to explore acute, right, obtuse, and reflex angles!", formula: "Complementary: α+β=90° · Supplementary: α+β=180°", keywords: "protractor acute obtuse reflex complementary supplementary" },
        { id: "parallel-transversals", tier: "7-12", icon: "🛤️", title: "Parallel Lines & Transversal", prompt: "Tilt the crossing line and watch corresponding and alternate interior angles lock together!", formula: "Corresponding α = β · Co-interior α + γ = 180°", keywords: "parallel transversal alternate interior corresponding" },
        { id: "triangle-inequality", tier: "7-12", icon: "📏", title: "Triangle Inequality Rods", prompt: "Stretch side c and try snapping the other two rods together — when do they close?", formula: "a + b > c,  |a − b| < c", keywords: "triangle inequality side lengths" },
        { id: "circle-sectors-arcs", tier: "7-12", icon: "🥧", title: "Circle Arcs, Chords & Sectors", prompt: "Sweep the central angle handle to measure arc length, chord length, and sector area!", formula: "s = rθ · Area = ½r²θ · chord = 2r sin(θ/2)", keywords: "sector arc chord radians circle" },
        { id: "cavalieri-stacks", tier: "7-12", icon: "🥞", title: "Cavalieri Coin Stacks", prompt: "Tilt the stack of slices sideways — why do cross-section widths lock the volume?", formula: "V = ∫ A(z) dz  (invariant under slice shear)", keywords: "cavalieri principle volume cross section" },
      ],
    },
    {
      id: "u3-euclidean-hs",
      level: "hs",
      course: "Euclidean Proofs & Constructions",
      title: "Unit 3 · Euclidean Theorems & Circles",
      shortTitle: "Unit 3",
      icon: "🧭",
      isExtra: false,
      script: "units/u3-euclidean-hs.js",
      chapters: [
        { id: "archimedes-pi-squeeze", tier: "hs", icon: "📐", title: "Archimedes Polygon Squeeze", prompt: "Double the polygon sides up to 96 and zoom the rim to pinch π from both sides!", formula: "n·sin(π/n) < π < n·tan(π/n)", keywords: "archimedes pi inscribed circumscribed" },
        { id: "compass-straightedge", tier: "hs", icon: "🧭", title: "Compass & Straightedge", prompt: "Construct an exact bisector or equilateral triangle using only circles and lines.", formula: "|PA| = |PB| = r", keywords: "euclid compass straightedge bisector" },
        { id: "thales-ssa", tier: "hs", icon: "🌓", title: "Thales Semicircle & SSA", prompt: "Slide C onto the semicircle for 90°, then test why SSA isn't enough!", formula: "OA = OB = OC = R ⇒ ∠ACB = 90°", keywords: "thales semicircle ssa ambiguous" },
        { id: "angle-bisector-incircle", tier: "hs", icon: "🎯", title: "Angle Bisector & Incircle", prompt: "Drag corners A, B, C to see all three angle bisectors meet at the balanced incenter I!", formula: "BD/DC = AB/AC · Area = r·s", keywords: "angle bisector incenter incircle theorem" },
        { id: "inscribed-angle-power", tier: "hs", icon: "🎡", title: "Inscribed Angles & Cyclic Quads", prompt: "Slide P around the circle — ∠APB stays half of central angle ∠AOB!", formula: "∠APB = ½∠AOB · α + γ = 180°", keywords: "inscribed angle cyclic quadrilateral" },
        { id: "power-of-a-point", tier: "hs", icon: "⚡", title: "Power of a Point", prompt: "Drag point P inside or outside the circle — watch PA·PB stay equal to PC·PD!", formula: "PA·PB = PC·PD = |OP² − R²| = PT²", keywords: "power of a point chords secant tangent" },
        { id: "law-of-sines-cosines", tier: "hs", icon: "📡", title: "Laws of Sines & Cosines", prompt: "Reshape the triangle and watch a/sin A match the full circumdiameter 2R!", formula: "a/sin A = b/sin B = c/sin C = 2R · c² = a²+b²−2ab cos C", keywords: "law of sines cosines circumdiameter" },
        { id: "ceva-menelaus", tier: "hs", icon: "✂️", title: "Ceva & Menelaus Ratios", prompt: "Drag P inside the triangle to check Ceva's product = 1, or test a collinear line!", formula: "(AF/FB)(BD/DC)(CE/EA) = ±1", keywords: "ceva menelaus concurrent collinear ratios" },
        { id: "heron-brahmagupta", tier: "hs", icon: "🌿", title: "Heron & Brahmagupta Area", prompt: "Drag vertices without measuring height — semiperimeter s unlocks exact area!", formula: "A = √((s−a)(s−b)(s−c)(s−d))", keywords: "heron brahmagupta semiperimeter area" },
      ],
    },
    {
      id: "u4-trig-conics-transforms",
      level: "hs",
      course: "Trigonometry, Conics & Isometries",
      title: "Unit 4 · Unit Circle, Conics & Symmetry",
      shortTitle: "Unit 4",
      icon: "📡",
      isExtra: false,
      script: "units/u4-trig-conics-transforms.js",
      chapters: [
        { id: "unit-circle-trig", tier: "hs", icon: "🎡", title: "Unit Circle & Trig Waves", prompt: "Spin angle θ on the circle and watch cos θ, sin θ, and tan θ grow live!", formula: "cos²θ + sin²θ = 1 · tan θ = sin θ / cos θ", keywords: "unit circle sine cosine tangent wave" },
        { id: "conic-ellipse-foci", tier: "hs", icon: "🪐", title: "Ellipse Foci & Whispering Gallery", prompt: "Drag foci F₁, F₂ and point P — PF₁ + PF₂ stays locked and rays bounce to F₂!", formula: "PF₁ + PF₂ = 2a · e = c/a < 1", keywords: "ellipse foci eccentricity reflection" },
        { id: "conic-parabola-hyperbola", tier: "hs", icon: "🔭", title: "Parabola & Hyperbola Conics", prompt: "Switch between Parabola (e=1) and Hyperbola (e>1) and drag point P along the curve!", formula: "PF = d(P,L) (e=1) · |PF₁−PF₂| = 2a (e>1)", keywords: "parabola hyperbola focus directrix asymptotes" },
        { id: "dandelin-spheres", tier: "hs", icon: "🍦", title: "Slicing a Double Cone", prompt: "Tilt the slicing plane through the cone to transform Circle → Ellipse → Parabola → Hyperbola!", formula: "e = sin β / sin α", keywords: "conic sections cone slice eccentricity" },
        { id: "isometries-glide", tier: "hs", icon: "👣", title: "Isometries & Glide Reflections", prompt: "Bounce a shape across one or two mirrors — two mirrors create rotation or translation!", formula: "R_m₂ ∘ R_m₁ = Rotation(2θ) or Translation(2d)", keywords: "isometry reflection rotation translation glide" },
        { id: "homothety-similarity", tier: "hs", icon: "🔍", title: "Homothety & Negative Scaling", prompt: "Drag center O and zoom scale k past zero to flip the shape upside down!", formula: "P′ = O + k(P − O) · Area′ = k² Area", keywords: "homothety dilation scaling similarity" },
        { id: "nine-point-circle", tier: "hs", icon: "⭕", title: "Feuerbach Nine-Point Circle", prompt: "Drag A, B, C and spot all 9 magic points riding one circle of radius R/2!", formula: "Center N = (O + H)/2 · Radius = R/2", keywords: "nine point circle feuerbach euler midpoint" },
        { id: "spiral-similarity-miquel", tier: "hs", icon: "🐚", title: "Miquel Point & Spiral Sim.", prompt: "Drag the four lines of a complete quadrilateral — all 4 circumcircles meet at M!", formula: "Four circumcircles concur at Miquel point M", keywords: "miquel point complete quadrilateral spiral similarity" },
      ],
    },
    {
      id: "u5-projective-non-euclidean",
      level: "ug",
      course: "Projective, Inversive & Non-Euclidean",
      title: "Unit 5 · Projective, Inversive & Curved",
      shortTitle: "Unit 5",
      icon: "🌀",
      isExtra: false,
      script: "units/u5-projective-non-euclidean.js",
      chapters: [
        { id: "triangle-centers-euler", tier: "ug", icon: "🧭", title: "Triangle Centers & Euler Line", prompt: "Pull corners A, B, C and watch O, G, and H march together along the Euler line!", formula: "H − G = 2(G − O) ⇒ HG : GO = 2 : 1", keywords: "euler line circumcenter orthocenter centroid incenter" },
        { id: "poincare-disk", tier: "ug", icon: "🌀", title: "Poincaré Disk Geodesics", prompt: "Drag A and B inside the hyperbolic universe where straight lines curve!", formula: "d_H(A,B) = arcosh(1 + 2|A−B|²/((1−|A|²)(1−|B|²)))", keywords: "poincare disk hyperbolic geodesic" },
        { id: "projective-cross-ratio", tier: "ug", icon: "🛤️", title: "Projective Cross-Ratio", prompt: "Tilt the camera plane and move the eye — watch the cross-ratio stay untouched.", formula: "(A,B;C,D) = (AC·BD)/(AD·BC)", keywords: "projective cross ratio perspective" },
        { id: "desargues-pappus", tier: "ug", icon: "🔺", title: "Desargues Perspective Triangles", prompt: "Drag projection center O — whenever rays align, side crossings snap onto one straight axis!", formula: "Perspective from point O ⇔ Perspective from line ℓ", keywords: "desargues projective duality perspective axis" },
        { id: "pole-polar-duality", tier: "ug", icon: "⚖️", title: "Pole-Polar Conic Duality", prompt: "Drag pole P toward or inside the circle to see its dual polar line sweep past!", formula: "x₀x + y₀y = R²  (La Hire duality)", keywords: "pole polar duality conic harmonic" },
        { id: "circle-inversion", tier: "ug", icon: "🔮", title: "Circle Inversion r′ = R²/r", prompt: "Drag a circle through the inversion center O — watch it unfurl into an infinite straight line!", formula: "z ↦ R² / z̄  (conformal & swaps lines ↔ circles)", keywords: "circle inversion conformal" },
        { id: "mobius-transformations", tier: "ug", icon: "🌐", title: "Möbius Maps on ℂ ∪ {∞}", prompt: "Pull fixed points and twist the Möbius grid — circles always map to circles or lines!", formula: "f(z) = (az + b)/(cz + d),  ad − bc ≠ 0", keywords: "mobius transformation conformal complex" },
        { id: "spherical-navigation", tier: "ug", icon: "✈️", title: "Great Circle vs Rhumb Line", prompt: "Drag departure and arrival cities — see why flights arc north over the globe!", formula: "cos d = sin φ₁ sin φ₂ + cos φ₁ cos φ₂ cos Δλ", keywords: "great circle orthodrome rhumb line loxodrome navigation" },
        { id: "platonic-euler-polyhedra", tier: "ug", icon: "💎", title: "Platonic Solids & Angle Defect", prompt: "Spin the 5 Platonic solids and verify why only 5 regular convex polyhedra can exist!", formula: "V − E + F = 2  ·  Σ defect = 720°", keywords: "platonic solids euler characteristic polyhedra defect" },
      ],
    },
    {
      id: "u6-differential-discrete-ms",
      level: "ms",
      course: "Differential & Discrete Geometry",
      title: "Unit 6 · Curvature, Voronoi & Wallpapers",
      shortTitle: "Unit 6",
      icon: "🎯",
      isExtra: false,
      script: "units/u6-differential-discrete-ms.js",
      chapters: [
        { id: "monte-carlo-pi", tier: "ms", icon: "🎯", title: "Monte Carlo π Dartboard", prompt: "Toss random darts at the square and watch random hits converge toward π!", formula: "P(X² + Y² ≤ 1) = π/4 ⇒ π ≈ 4·N_in/N", keywords: "monte carlo pi area probability" },
        { id: "spherical-gauss-bonnet", tier: "ms", icon: "🌐", title: "Spherical Gauss-Bonnet", prompt: "Drag A, B, and C across the globe to see triangle angles soar past 180°.", formula: "∬_T K dA = α + β + γ − π", keywords: "gauss bonnet spherical excess curvature" },
        { id: "parallel-transport", tier: "ms", icon: "🧭", title: "Parallel Transport Holonomy", prompt: "Walk an arrow around a curved loop without twisting it — why does it come back turned?", formula: "Δθ = ∮ κ_g ds = ∬ K dA", keywords: "parallel transport holonomy covariant" },
        { id: "curvature-osculating", tier: "ms", icon: "🎢", title: "Frenet Frame & Osculating Circle", prompt: "Ride the coaster along the curve — watch the kissing circle shrink at sharp bends!", formula: "κ = |x′y″ − y′x″| / (x′²+y′²)^(3/2),  R = 1/κ", keywords: "curvature frenet osculating circle" },
        { id: "evolute-caustics", tier: "ms", icon: "☕", title: "Evolutes & Coffee-Cup Caustics", prompt: "Trace the evolute of curvature centers and aim light rays to watch the bright cardioid caustic!", formula: "E(t) = γ(t) + (1/κ(t)) N(t)", keywords: "evolute caustic nephroid cardioid envelope" },
        { id: "principal-curvatures", tier: "ms", icon: "🍩", title: "Principal Curvatures κ₁, κ₂", prompt: "Switch between Sphere, Cylinder, and Saddle to compare Gaussian K and Mean curvature H!", formula: "K = κ₁κ₂  ·  H = ½(κ₁ + κ₂)", keywords: "gaussian curvature mean curvature saddle" },
        { id: "polyhedral-gauss-bonnet", tier: "ms", icon: "🔺", title: "Discrete Angle Defect Σδᵥ = 2πχ", prompt: "Pinch or flatten the 3D pyramid tip — local angle defects always sum to 4π = 720°!", formula: "δ_v = 2π − Σ θ_i,   Σ δ_v = 2πχ", keywords: "discrete gauss bonnet angle defect polyhedral" },
        { id: "voronoi-delaunay", tier: "ms", icon: "🕸️", title: "Voronoi & Delaunay Duality", prompt: "Drag the seed dots — watch nearest-neighbor Voronoi walls stay perpendicular to Delaunay edges!", formula: "Empty circumcircle ⇔ Delaunay edge ⟂ Voronoi wall", keywords: "voronoi delaunay circumcircle dual" },
        { id: "wallpaper-groups", tier: "ms", icon: "🕌", title: "Crystallographic Wallpaper Groups", prompt: "Draw one stroke in the tile and watch p1, p2, pm, p4m, or p6m repeat it to infinity!", formula: "17 plane crystallographic wallpaper groups", keywords: "wallpaper symmetry crystallographic tile group" },
      ],
    },
    {
      id: "u7-riemannian-topology-phd",
      level: "phd",
      course: "Riemannian, Hyperbolic & Convex Geometry",
      title: "Unit 7 · Riemannian, Tilings & Convexity",
      shortTitle: "Unit 7",
      icon: "🔬",
      isExtra: false,
      script: "units/u7-riemannian-topology-phd.js",
      chapters: [
        { id: "vietoris-rips", tier: "phd", icon: "🕸️", title: "Persistent Homology", prompt: "Grow ε-balls around data points to uncover persistent loops in the barcode.", formula: "β_k = dim(ker ∂_k) − dim(im ∂_{k+1})", keywords: "persistent homology vietoris rips betti barcode" },
        { id: "euler-genus", tier: "phd", icon: "🍩", title: "Euler Characteristic & Genus", prompt: "Subdivide faces and add donut handles to watch V − E + F track the genus!", formula: "χ(Σ_g) = V − E + F = 2 − 2g", keywords: "euler characteristic genus torus" },
        { id: "geodesic-deviation-jacobi", tier: "phd", icon: "🌊", title: "Jacobi Geodesic Deviation", prompt: "Launch twin geodesics on K>0, K=0, and K<0 spaces — see curvature pull them together or apart!", formula: "D²J/dt² + R(J, γ̇)γ̇ = 0  ⇒  J″ + KJ = 0", keywords: "jacobi field geodesic deviation riemannian curvature" },
        { id: "fuchsian-hyperbolic-tilings", tier: "phd", icon: "🐡", title: "Hyperbolic {p,q} Tilings", prompt: "Pick {p,q} with (p−2)(q−2)>4 and explore Escher-style hyperbolic tessellations!", formula: "Area(p-gon) = (p−2)π − 2πp/q > 0", keywords: "fuchsian hyperbolic tiling tessellation poincare" },
        { id: "minimal-surfaces-catenoid", tier: "phd", icon: "🧼", title: "Soap-Film Catenoid & Plateau", prompt: "Pull the two rings apart — watch the minimal catenoid snap into two flat disks at h/R ≈ 0.663!", formula: "r(z) = c cosh(z/c),  H = 0  (critical h/R ≈ 0.6627)", keywords: "minimal surface catenoid goldschmidt plateau soap film" },
        { id: "convex-hull-minkowski", tier: "phd", icon: "📦", title: "Minkowski Sum & Mixed Area", prompt: "Drag the convex polygons and compute A ⊕ B and Brunn-Minkowski's square-root concavity!", formula: "√Area(A ⊕ B) ≥ √Area(A) + √Area(B)", keywords: "minkowski sum convex hull brunn mixed area" },
        { id: "tropical-geometry", tier: "phd", icon: "🌴", title: "Tropical Curves & Newton Duals", prompt: "Drag tropical weights (a,b,c) to watch piecewise-linear tropical curves and dual triangulations morph!", formula: "x ⊕ y = max(x, y),  x ⊙ y = x + y", keywords: "tropical geometry piecewise linear newton subdivision" },
        { id: "symplectic-area-gromov", tier: "phd", icon: "🎻", title: "Symplectic Non-Squeezing", prompt: "Apply canonical shears & rotations in phase space — area stays locked inside Gromov's cylinder!", formula: "ω = dp ∧ dq · Area(π(B²ⁿ(r))) ≥ πr²", keywords: "symplectic gromov non squeezing camel phase space" },
      ],
    },
    {
      id: "u8-extra-frontiers",
      level: "ug",
      course: "Frontier Geometry & Case Studies",
      title: "Unit 8 · Extra Material & Case Studies",
      shortTitle: "Extra",
      icon: "🌟",
      isExtra: true,
      script: "units/u8-extra-frontiers.js",
      chapters: [
        { id: "origami-kawasaki-miura", tier: "ms", isExtra: true, icon: "🦢", title: "Origami Kawasaki & Miura-ori", prompt: "Drag crease angles around a folded origami vertex — when does it fold flat?", formula: "α₁ − α₂ + α₃ − α₄ = 0  &  |M − V| = 2", keywords: "origami kawasaki maekawa miura flat foldability" },
        { id: "gps-trilateration-hyperboloids", tier: "ug", isExtra: true, icon: "🛰️", title: "GPS TDOA Hyperboloids", prompt: "Move the receiver and satellites — see how geometry dilution (GDOP) sharpens or blurs position!", formula: "||x − s_i|| − ||x − s_0|| = c·Δt_i", keywords: "gps trilateration tdoa hyperbola gdop" },
        { id: "penrose-quasicrystals", tier: "phd", isExtra: true, icon: "❄️", title: "Penrose Aperiodic Kites & Darts", prompt: "Subdivide kites and darts step by step — 5-fold symmetry emerges with zero periodic repeat!", formula: "Kites / Darts → φ = (1+√5)/2 (irrational!)", keywords: "penrose quasicrystal aperiodic kites darts golden ratio" },
        { id: "robotic-ik-workspace", tier: "ug", isExtra: true, icon: "🦾", title: "Robotic Arm IK Workspace", prompt: "Drag the target hand anywhere inside the donut workspace — flip Elbow-Up vs Elbow-Down!", formula: "|L₁−L₂| ≤ r ≤ L₁+L₂ · det(J) = L₁L₂ sin θ₂", keywords: "robotic inverse kinematics workspace jacobian singularity" },
        { id: "napoleon-morley-lab", tier: "hs", isExtra: true, icon: "👑", title: "Challenge: Napoleon & Morley", prompt: "Drag any corner of △ABC — both Napoleon's centroids and Morley's trisectors form equilateral triangles!", formula: "Morley side = 8R sin(A/3)sin(B/3)sin(C/3)", keywords: "napoleon morley trisector equilateral challenge" },
        { id: "steiner-chains-porism", tier: "ug", isExtra: true, icon: "📿", title: "Steiner Chain Porism", prompt: "Slide the inner circle — if one n-bead necklace closes, infinitely many rotate cleanly around!", formula: "Closed chain invariant under Möbius rotation", keywords: "steiner chain porism tangent circles" },
        { id: "billiards-caustics-ergodic", tier: "ms", isExtra: true, icon: "🎱", title: "Billiards: Caustics vs Chaos", prompt: "Aim the cue ball inside an Ellipse (confocal order!) vs a Stadium (chaotic mixing)!", formula: "Ellipse conserves confocal caustic; Stadium is ergodic", keywords: "billiards caustic ellipse bunimovich stadium chaos" },
        { id: "reuleaux-constant-width", tier: "7-12", isExtra: true, icon: "⚙️", title: "Reuleaux Constant-Width Rollers", prompt: "Roll the curved triangle between parallel bars — the top bar never wobbles up or down!", formula: "Constant width w  ⇒  Perimeter = πw (Barbier)", keywords: "reuleaux triangle constant width barbier" },
        { id: "packing-kissing-numbers", tier: "3-6", isExtra: true, icon: "⭕", title: "Penny Packing & Kissing Number", prompt: "Drag outer coins around the center coin — how many touch the center coin at once?", formula: "2D Kissing Number τ₂ = 6 · Hex Density = π/√12 ≈ 90.69%", keywords: "packing kissing number circles honeycomb" },
      ],
    },
  ];



  S.create({
    id: "geometry",
    icon: "🔷",
    title: "Shape Studio",
    subtitle: "Build shapes, draw mirrors, bend space, and uncover hidden invariants across 70 labs.",
    help: "Drag dots on the canvas, tap edges to add corners, spin the ↻ turn handle, or switch units with the top bar. Open any bigger idea if you want the math behind the play.",
    units,
    initialChapters,
  });

  document.title = "Shape Studio · Geometry Lab · Baby Apps";
})();
