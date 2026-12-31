/* Shape Studio · Geometry Lab — 19 interactive chapters from Ages 3–6 to PhD. */
(() => {
  const S = window.StemStudio;
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

  function wrapCtx(ctx) {
    const origShape = ctx.shape;
    ctx.shape = (parent, tag, attrs, text) =>
      origShape(
        parent,
        tag,
        tag === "text" ? { fill: "var(--ink)", ...(attrs || {}) } : attrs,
        text,
      );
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
    const row = ctx.E("div", { class: "geo-ctrl-row" }, nodes);
    ctx.controls.append(row);
    return row;
  }

  // 1. 3-6: Shape Builder & Turner
  function mountShapeBuilder(ctx) {
    const names = [
      "",
      "",
      "",
      "triangle",
      "quadrilateral",
      "pentagon",
      "hexagon",
      "heptagon",
      "octagon",
    ];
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

    const cross = (a, b, c) =>
      (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
    const polyArea = (vertices) =>
      vertices.reduce((sum, a, i) => {
        const b = vertices[(i + 1) % vertices.length];
        return sum + (a[0] * b[1] - a[1] * b[0]) / 2;
      }, 0);

    function centroid(vertices) {
      const n = vertices.length || 1;
      const sx = vertices.reduce((s, p) => s + p[0], 0);
      const sy = vertices.reduce((s, p) => s + p[1], 0);
      return [sx / n, sy / n];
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
      let rotated = basePoints.map(([px, py]) => {
        const rx = cx + (px - cx) * cos - (py - cy) * sin;
        const ry = cy + (px - cx) * sin + (py - cy) * cos;
        return [rx, ry];
      });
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

    // Persistent Rotate ctx.handle so pointer capture is preserved during drag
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

      // Main polygon (single <polygon> inside .shape-workbench for Playwright contract)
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

      // Edges & '+' corner-adder circles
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

      // Corner handles (preserve [data-corner], aria-label, keyboard nav)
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
          svg
            .querySelectorAll("circle[role='button'][data-corner]")
            [Math.min(i, points.length - 1)]?.focus();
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
        if (
          corner === undefined &&
          edge === undefined &&
          !event.target.classList.contains("shape-body")
        ) {
          return;
        }
        gesture = {
          x,
          y,
          corner,
          edge,
          original: points.map((p) => p.slice()),
          moved: false,
        };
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
          if (gesture.corner !== undefined) {
            tapCorner(Number(gesture.corner));
          } else if (gesture.edge !== undefined) {
            insertCorner(Number(gesture.edge));
          }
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

  // 2. 3-6: Symmetry Mirror Sketchpad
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
    ctx.shape(drawSurfaceLayer, "circle", {
      cx,
      cy,
      r: radius,
      fill: "var(--surface-lowest)",
      stroke: "var(--line-strong)",
      "stroke-width": 2,
    });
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
          paths.push(
            pts.map(([x, y]) => {
              const dx = x - cx;
              const dy = y - cy;
              return [cx + dx * cosR - dy * sinR, cy + dx * sinR + dy * cosR];
            }),
          );
          const cos2 = Math.cos(2 * ang);
          const sin2 = Math.sin(2 * ang);
          paths.push(
            pts.map(([x, y]) => {
              const dx = x - cx;
              const dy = y - cy;
              return [cx + dx * cos2 + dy * sin2, cy + dx * sin2 - dy * cos2];
            }),
          );
        }
      }
      return paths;
    }

    function toD(pts) {
      if (!pts.length) return "";
      return pts.map((p, idx) => (idx === 0 ? "M " : "L ") + p[0].toFixed(1) + " " + p[1].toFixed(1)).join(" ");
    }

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
            if (activeStroke.pts.length === 1) {
              const [px, py] = activeStroke.pts[0];
              activeStroke.pts.push([px + 1, py + 1]);
            }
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
        ctx.shape(axesLayer, "line", {
          x1: cx - dx,
          y1: cy - dy,
          x2: cx + dx,
          y2: cy + dy,
          stroke: "#0284c7",
          "stroke-width": 1.6,
          "stroke-dasharray": "6 5",
          opacity: 0.45,
        });
      }

      const all = activeStroke ? [...strokes, activeStroke] : strokes;
      for (const st of all) {
        const copies = mirrorPoints(st.pts);
        for (const pathPts of copies) {
          ctx.shape(artLayer, "path", {
            d: toD(pathPts),
            fill: "none",
            stroke: st.color,
            "stroke-width": 5,
            "stroke-linecap": "round",
            "stroke-linejoin": "round",
          });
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
          if (activeStroke.pts.length === 1) {
            const [px, py] = activeStroke.pts[0];
            activeStroke.pts.push([px + 1, py + 1]);
          }
          strokes.push(activeStroke);
          ctx.sfx.chime();
        }
        activeStroke = null;
        render();
      },
    });

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: 1, label: "1-Fold" },
          { value: 2, label: "2-Fold" },
          { value: 4, label: "4-Fold" },
          { value: 6, label: "6-Fold" },
        ],
        folds,
        (v) => {
          folds = Number(v);
          render();
        },
      ),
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

  // 3. 7-12: Polygon Diagonal Drawer
  function mountPolygonDiagonals(ctx) {
    const svg = ctx.svg("Connect non-adjacent corners to slice polygon into triangles", "0 0 640 400");
    ctx.stage.append(svg);

    const drawLayer = ctx.shape(svg, "g", {});
    const handlesLayer = ctx.shape(svg, "g", {});

    let n = 5;
    let diagonals = [];
    let selected = null;
    let badMsg = "";
    const palette = ["#d4f3e5", "#d9effd", "#fde9c6", "#ede6fe", "#fce0ee", "#ffe2d2"];

    function verts(num) {
      return Array.from({ length: num }, (_, i) => {
        const ang = (i / num) * Math.PI * 2 - Math.PI / 2;
        return [320 + 144 * Math.cos(ang), 202 + 144 * Math.sin(ang)];
      });
    }

    function diagCrosses(a, b, c, d) {
      if (a === c || a === d || b === c || b === d) return false;
      const between = (x, lo, hi) => (lo < hi ? x > lo && x < hi : x > lo || x < hi);
      return between(c, a, b) !== between(d, a, b);
    }

    function isAdjacent(i, j, num) {
      const diff = Math.abs(i - j);
      return diff === 0 || diff === 1 || diff === num - 1;
    }

    function tryAddDiagonal(u, v) {
      const a = Math.min(u, v);
      const b = Math.max(u, v);
      if (isAdjacent(a, b, n)) {
        badMsg = "Sides already touch! Pick two corners across the middle.";
        ctx.sfx.boing();
        render();
        return;
      }
      if (diagonals.some(([x, y]) => x === a && y === b)) {
        badMsg = "That diagonal is already drawn!";
        ctx.sfx.boing();
        render();
        return;
      }
      if (diagonals.some(([x, y]) => diagCrosses(a, b, x, y))) {
        badMsg = "Oops — diagonals must not cross each other!";
        ctx.sfx.boing();
        render();
        return;
      }
      badMsg = "";
      diagonals.push([a, b]);
      ctx.sfx[diagonals.length === n - 3 ? "win" : "pop"]();
      render();
    }

    function collectTriangles(pts) {
      const adj = Array.from({ length: n }, (_, i) => new Set([(i + 1) % n, (i + n - 1) % n]));
      for (const [a, b] of diagonals) {
        adj[a].add(b);
        adj[b].add(a);
      }
      const tris = [];
      for (let i = 0; i < n; i++) {
        for (let j = i + 1; j < n; j++) {
          if (!adj[i].has(j)) continue;
          for (let k = j + 1; k < n; k++) {
            if (adj[i].has(k) && adj[j].has(k)) tris.push([pts[i], pts[j], pts[k]]);
          }
        }
      }
      return tris;
    }

    const cornerHandles = Array.from({ length: 8 }, (_, i) =>
      ctx.handle(handlesLayer, 320, 200, {
        color: "#0f6e56",
        r: 13,
        label: String(i + 1),
        attrs: { "aria-label": "Corner " + (i + 1) },
        onDrag: {
          onStart: () => {
            if (i >= n) return;
            if (selected === null) {
              selected = i;
              badMsg = "";
              ctx.sfx.pop();
              render();
            } else if (selected === i) {
              selected = null;
              render();
            } else {
              const prev = selected;
              selected = null;
              tryAddDiagonal(prev, i);
            }
          },
          onEnd: (px, py) => {
            if (selected === null) return;
            const pts = verts(n);
            const hitIdx = pts.findIndex(
              ([vx, vy], j) => j !== selected && Math.hypot(px - vx, py - vy) < 34,
            );
            if (hitIdx >= 0) {
              const prev = selected;
              selected = null;
              tryAddDiagonal(prev, hitIdx);
            }
          },
        },
      }),
    );

    function render() {
      drawLayer.replaceChildren();
      const pts = verts(n);
      ctx.shape(drawLayer, "polygon", {
        points: pts.map((p) => p.join(",")).join(" "),
        fill: "#f4efe4",
        stroke: "#0f6e56",
        "stroke-width": 4,
      });

      const tris = collectTriangles(pts);
      tris.forEach((tri, idx) => {
        ctx.shape(drawLayer, "polygon", {
          points: tri.map((p) => p.join(",")).join(" "),
          fill: palette[idx % palette.length],
          "fill-opacity": 0.72,
          stroke: "none",
        });
      });

      for (const [a, b] of diagonals) {
        ctx.shape(drawLayer, "line", {
          x1: pts[a][0],
          y1: pts[a][1],
          x2: pts[b][0],
          y2: pts[b][1],
          stroke: "#6d28d9",
          "stroke-width": 3.5,
          "stroke-linecap": "round",
        });
      }

      cornerHandles.forEach((h, i) => {
        if (i >= n) {
          h.style.display = "none";
        } else {
          h.style.display = "";
          const [x, y] = pts[i];
          moveHandle(h, x, y, selected === i ? "#d97706" : "#0f6e56");
        }
      });

      const needed = n - 3;
      const done = diagonals.length === needed;
      if (badMsg) ctx.status(badMsg, "warn");
      else if (done) ctx.status(`🌟 All ${n - 2} triangles found! Total angles = ${(n - 2) * 180}°.`, "good");
      else if (selected !== null) ctx.status(`Corner ${selected + 1} picked — tap another corner across the shape!`);
      else ctx.status(`Draw ${needed - diagonals.length} more non-crossing diagonal(s).`);

      addReadout(ctx, [
        ["Polygon Sides (n)", String(n)],
        ["Diagonals Drawn", `${diagonals.length} / ${needed}`],
        ["Triangles Built", `${diagonals.length + 1} / ${n - 2}`],
        ["Total Interior Angles", `${(n - 2) * 180}°`],
      ]);
    }

    ctrlRow(ctx, [
      ctx.chipGroup(
        [4, 5, 6, 7, 8].map((k) => ({ value: k, label: `${k}-gon` })),
        n,
        (v) => {
          n = Number(v);
          diagonals = [];
          selected = null;
          badMsg = "";
          render();
        },
      ),
    ]);
    ctrlRow(ctx, [
      ctx.btn("✨ Auto-fan from Corner 1", () => {
        diagonals = [];
        for (let k = 2; k <= n - 2; k++) diagonals.push([0, k]);
        selected = null;
        badMsg = "";
        ctx.sfx.win();
        render();
      }, { className: "geo-btn-mint" }),
      ctx.btn("↺ Clear Diagonals", () => {
        diagonals = [];
        selected = null;
        badMsg = "";
        ctx.sfx.whoosh();
        render();
      }),
    ]);

    render();
  }

  // 4. 7-12: Pythagorean Shear Proof
  function mountPythagorasShear(ctx) {
    const svg = ctx.svg("Pythagorean shear proof: slide squares a² + b² into c²", "0 0 640 400");
    ctx.stage.append(svg);

    const drawLayer = ctx.shape(svg, "g", {});
    const handlesLayer = ctx.shape(svg, "g", {});

    let legRatio = 0.56;
    let t = 0;
    let animId = 0;
    function stopAnim() {
      if (animId) cancelAnimationFrame(animId);
      animId = 0;
    }
    ctx.onCleanup(stopAnim);

    const baseAx = 246;
    const baseBx = 394;
    const baseHy = 204;
    const cLen = baseBx - baseAx;

    const lerpPt = (p, q, u) => [p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u];
    const polyStr = (pts) => pts.map(([x, y]) => x.toFixed(1) + "," + y.toFixed(1)).join(" ");

    const apexHandle = ctx.handle(handlesLayer, 320, 130, {
      color: "#0f6e56",
      r: 11,
      pulse: true,
      attrs: { "aria-label": "Right-angle apex" },
      onDrag: (px) => {
        stopAnim();
        legRatio = clamp((px - baseAx) / cLen, 0.2, 0.8);
        render();
      },
    });
    const proofHandle = ctx.handle(handlesLayer, 140, 368, {
      color: "#6d28d9",
      r: 12,
      label: "⇄",
      attrs: { "aria-label": "Shear proof progress" },
      onDrag: (px) => {
        stopAnim();
        t = clamp((px - 140) / 360, 0, 1);
        render();
      },
    });

    function render() {
      drawLayer.replaceChildren();
      const ang = legRatio * Math.PI * 0.6 + Math.PI * 0.2;
      const r = cLen / 2;
      const C = [baseAx + r - r * Math.cos(ang), baseHy - r * Math.sin(ang)];
      const A = [baseAx, baseHy];
      const B = [baseBx, baseHy];

      const dxAC = C[0] - A[0];
      const dyAC = C[1] - A[1];
      const sqAC = [A, C, [C[0] + dyAC, C[1] - dxAC], [A[0] + dyAC, A[1] - dxAC]];

      const dxCB = B[0] - C[0];
      const dyCB = B[1] - C[1];
      const sqCB = [C, B, [B[0] + dyCB, B[1] - dxCB], [C[0] + dyCB, C[1] - dxCB]];

      const A2 = [A[0], A[1] + cLen];
      const B2 = [B[0], B[1] + cLen];
      const CdropTop = [C[0], baseHy];
      const CdropBot = [C[0], baseHy + cLen];

      const u1 = clamp(t * 2, 0, 1);
      const u2 = clamp(t * 2 - 1, 0, 1);

      const leftMid = [A, C, [C[0], C[1] - cLen], [A[0], A[1] - cLen]];
      const leftFinal = [A, CdropTop, CdropBot, A2];
      const rightMid = [C, B, [B[0], B[1] - cLen], [C[0], C[1] - cLen]];
      const rightFinal = [CdropTop, B, B2, CdropBot];

      const leftPoly = t <= 0.5 ? sqAC.map((p, i) => lerpPt(p, leftMid[i], u1)) : leftMid.map((p, i) => lerpPt(p, leftFinal[i], u2));
      const rightPoly = t <= 0.5 ? sqCB.map((p, i) => lerpPt(p, rightMid[i], u1)) : rightMid.map((p, i) => lerpPt(p, rightFinal[i], u2));

      ctx.shape(drawLayer, "rect", {
        x: A[0],
        y: baseHy,
        width: cLen,
        height: cLen,
        fill: "var(--surface-low)",
        stroke: "var(--ink)",
        "stroke-width": 2.5,
        "stroke-dasharray": "5 4",
      });
      ctx.shape(drawLayer, "line", { x1: C[0], y1: baseHy, x2: C[0], y2: baseHy + cLen, stroke: "var(--muted)", "stroke-width": 1.5, "stroke-dasharray": "4 4" });
      ctx.shape(drawLayer, "polygon", { points: polyStr(leftPoly), fill: "#38bdf8", "fill-opacity": 0.65, stroke: "#0369a1", "stroke-width": 2.5 });
      ctx.shape(drawLayer, "polygon", { points: polyStr(rightPoly), fill: "#fbbf24", "fill-opacity": 0.68, stroke: "#b45309", "stroke-width": 2.5 });
      ctx.shape(drawLayer, "polygon", { points: polyStr([A, B, C]), fill: "#d4f3e5", stroke: "#0f6e56", "stroke-width": 3 });

      ctx.shape(drawLayer, "text", { x: (A[0] + C[0]) / 2 - 14, y: (A[1] + C[1]) / 2 - 6, "font-size": 14, "font-weight": 800, fill: "#0369a1" }, "b²");
      ctx.shape(drawLayer, "text", { x: (B[0] + C[0]) / 2 + 6, y: (B[1] + C[1]) / 2 - 6, "font-size": 14, "font-weight": 800, fill: "#b45309" }, "a²");
      ctx.shape(drawLayer, "text", { x: (A[0] + B[0]) / 2, y: baseHy + cLen + 18, "text-anchor": "middle", "font-size": 14, "font-weight": 800 }, "c²");

      ctx.shape(drawLayer, "line", { x1: 140, y1: 368, x2: 500, y2: 368, stroke: "var(--line-strong)", "stroke-width": 6, "stroke-linecap": "round" });
      ctx.shape(drawLayer, "line", { x1: 140, y1: 368, x2: 140 + t * 360, y2: 368, stroke: "#0f6e56", "stroke-width": 6, "stroke-linecap": "round" });

      moveHandle(apexHandle, C[0], C[1]);
      moveHandle(proofHandle, 140 + t * 360, 368);

      const bUnit = (Math.hypot(C[0] - A[0], C[1] - A[1]) / cLen) * 5;
      const aUnit = (Math.hypot(B[0] - C[0], B[1] - C[1]) / cLen) * 5;
      ctx.status(
        t > 0.96
          ? "🌟 Exact match! Both sheared pieces fill c² with zero gap!"
          : "Drag the ⇄ proof knob to shear a² and b² into c²!",
        t > 0.96 ? "good" : "",
      );
      addReadout(ctx, [
        ["a² + b²", `${(aUnit * aUnit).toFixed(2)} + ${(bUnit * bUnit).toFixed(2)}`],
        ["c²", "25.00"],
        ["Proof Step", `${Math.round(t * 100)}%`],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("▶ Animate Proof", () => {
        stopAnim();
        t = 0;
        const start = performance.now();
        const step = (now) => {
          t = clamp((now - start) / 2200, 0, 1);
          render();
          if (t < 1) animId = requestAnimationFrame(step);
          else {
            animId = 0;
            ctx.sfx.win();
          }
        };
        animId = requestAnimationFrame(step);
      }, { className: "geo-btn-mint" }),
      ctx.btn("3-4-5 Triangle", () => {
        stopAnim();
        legRatio = 0.64;
        ctx.sfx.pop();
        render();
      }),
      ctx.btn("↺ Reset", () => {
        stopAnim();
        t = 0;
        ctx.sfx.whoosh();
        render();
      }),
    ]);

    render();
  }

  // 5. HS: Compass & Straightedge Construction
  function mountCompassStraightedge(ctx) {
    const svg = ctx.svg("Euclid compass and straightedge construction", "0 0 640 400");
    ctx.stage.append(svg);

    const drawLayer = ctx.shape(svg, "g", {});
    const handlesLayer = ctx.shape(svg, "g", {});

    let A = [230, 210];
    let B = [410, 210];
    let radius = 175;
    let arcA = false;
    let arcB = false;
    let bisector = false;
    let mode = "bisector";

    function intersections() {
      const dx = B[0] - A[0];
      const dy = B[1] - A[1];
      const d = Math.hypot(dx, dy);
      if (d < 1 || d > 2 * radius) return [];
      const a = d / 2;
      const h = Math.sqrt(Math.max(0, radius * radius - a * a));
      const mx = A[0] + dx / 2;
      const my = A[1] + dy / 2;
      const rx = (-dy / d) * h;
      const ry = (dx / d) * h;
      return [
        [clamp(mx + rx, 32, 608), clamp(my + ry, 32, 368)],
        [clamp(mx - rx, 32, 608), clamp(my - ry, 32, 368)],
      ];
    }

    const hA = ctx.handle(handlesLayer, A[0], A[1], {
      color: "#0284c7",
      r: 12,
      label: "A",
      onDrag: (px, py) => {
        A = [clamp(px, 60, 580), clamp(py, 60, 340)];
        render();
      },
    });
    const hB = ctx.handle(handlesLayer, B[0], B[1], {
      color: "#d97706",
      r: 12,
      label: "B",
      onDrag: (px, py) => {
        B = [clamp(px, 60, 580), clamp(py, 60, 340)];
        render();
      },
    });
    const hR = ctx.handle(handlesLayer, 120, 120, {
      color: "#6d28d9",
      r: 11,
      label: "r",
      pulse: true,
      onDrag: (px, py) => {
        radius = clamp(Math.hypot(px - A[0], py - A[1]), 60, 230);
        render();
      },
    });

    function render() {
      drawLayer.replaceChildren();
      const d = Math.hypot(B[0] - A[0], B[1] - A[1]);
      if (mode === "equilateral") radius = clamp(d, 70, 230);

      ctx.shape(drawLayer, "line", { x1: A[0], y1: A[1], x2: B[0], y2: B[1], stroke: "var(--ink)", "stroke-width": 3.5 });
      ctx.shape(drawLayer, "circle", {
        cx: A[0],
        cy: A[1],
        r: radius,
        fill: "none",
        stroke: "#0284c7",
        "stroke-width": arcA ? 2.5 : 1.3,
        "stroke-dasharray": arcA ? "none" : "5 5",
        opacity: arcA ? 0.85 : 0.38,
      });
      if (arcB) {
        ctx.shape(drawLayer, "circle", { cx: B[0], cy: B[1], r: radius, fill: "none", stroke: "#d97706", "stroke-width": 2.5, opacity: 0.85 });
      }

      const hits = arcA && arcB ? intersections() : [];
      if (bisector && hits.length === 2) {
        if (mode === "bisector") {
          ctx.shape(drawLayer, "line", { x1: hits[0][0], y1: hits[0][1], x2: hits[1][0], y2: hits[1][1], stroke: "#0f6e56", "stroke-width": 3.5 });
          ctx.shape(drawLayer, "circle", { cx: (A[0] + B[0]) / 2, cy: (A[1] + B[1]) / 2, r: 6, fill: "#0f6e56" });
        } else {
          ctx.shape(drawLayer, "polygon", {
            points: `${A[0]},${A[1]} ${B[0]},${B[1]} ${hits[0][0]},${hits[0][1]}`,
            fill: "#d4f3e5",
            "fill-opacity": 0.55,
            stroke: "#0f6e56",
            "stroke-width": 3.5,
          });
        }
      }

      hits.forEach(([hx, hy], idx) => {
        const dot = ctx.shape(drawLayer, "circle", {
          cx: hx,
          cy: hy,
          r: 8,
          fill: "#fbbf24",
          stroke: "#0f172a",
          "stroke-width": 2,
          style: "cursor:pointer",
        });
        dot.addEventListener("click", () => {
          bisector = true;
          ctx.sfx.win();
          render();
        });
        if (idx === 0) ctx.shape(drawLayer, "text", { x: hx + 12, y: hy - 6, "font-size": 12.5, "font-weight": 800 }, "C");
      });

      moveHandle(hA, A[0], A[1]);
      moveHandle(hB, B[0], B[1]);
      if (mode === "bisector") {
        hR.style.display = "";
        moveHandle(hR, clamp(A[0] - radius * 0.707, 34, 606), clamp(A[1] - radius * 0.707, 34, 366));
      } else {
        hR.style.display = "none";
      }

      const validHits = d <= 2 * radius && d > 1;
      ctx.status(
        bisector && hits.length === 2
          ? "🌟 Exact Euclidean construction complete — zero ruler numbers needed!"
          : !validHits
            ? "Stretch compass radius r wider than half of AB so the arcs cross!"
            : !arcA
              ? "Step 1: Swing a compass arc centered at A."
              : !arcB
                ? "Step 2: Swing the SAME radius from B."
                : "Step 3: Draw the straightedge line through the intersection(s)!",
        bisector && hits.length === 2 ? "good" : "",
      );
      addReadout(ctx, [
        ["Segment |AB|", `${d.toFixed(0)} px`],
        ["Compass Radius r", `${radius.toFixed(0)} px`],
        ["Arc Crossings", arcA && arcB ? String(hits.length) : "Draw both arcs"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "bisector", label: "Perp. Bisector" },
          { value: "equilateral", label: "Equilateral △" },
        ],
        mode,
        (v) => {
          mode = v;
          bisector = false;
          render();
        },
      ),
    ]);
    ctrlRow(ctx, [
      ctx.btn("1. Arc at A", () => {
        arcA = true;
        ctx.sfx.pop();
        render();
      }, { className: "geo-btn-sky" }),
      ctx.btn("2. Arc at B", () => {
        arcB = true;
        ctx.sfx.pop();
        render();
      }, { className: "geo-btn-amber" }),
    ]);
    ctrlRow(ctx, [
      ctx.btn("3. Straightedge", () => {
        if (arcA && arcB && intersections().length === 2) {
          bisector = true;
          ctx.sfx.win();
        } else ctx.sfx.boing();
        render();
      }, { className: "geo-btn-mint" }),
      ctx.btn("↺ Reset", () => {
        arcA = arcB = bisector = false;
        ctx.sfx.whoosh();
        render();
      }),
    ]);

    render();
  }

  // 6. HS: Thales Semicircle & SSA Swinger
  function mountThalesSsa(ctx) {
    const svg = ctx.svg("Thales semicircle theorem and SSA ambiguous triangle", "0 0 640 400");
    ctx.stage.append(svg);

    const drawLayer = ctx.shape(svg, "g", {});
    const handlesLayer = ctx.shape(svg, "g", {});

    let mode = "thales";
    let thalesPt = [395, 110];
    let ssaLen = 115;

    const cxT = 320, cyT = 278, RT = 160;
    const A_ssa = [120, 292], cLen = 195, angleA = (32 * Math.PI) / 180;
    const B_ssa = [A_ssa[0] + cLen * Math.cos(angleA), A_ssa[1] - cLen * Math.sin(angleA)];

    const hThales = ctx.handle(handlesLayer, thalesPt[0], thalesPt[1], {
      color: "#0f6e56",
      r: 13,
      label: "C",
      pulse: true,
      onDrag: (px, py) => {
        const dx = px - cxT;
        const dy = Math.min(-18, py - cyT);
        const dist = Math.hypot(dx, dy) || 1;
        if (Math.abs(dist - RT) < 12) {
          thalesPt = [cxT + (dx / dist) * RT, cyT + (dy / dist) * RT];
        } else {
          thalesPt = [clamp(px, 60, 580), clamp(py, 44, cyT - 18)];
        }
        render();
      },
    });

    const hSsa = ctx.handle(handlesLayer, B_ssa[0] + ssaLen, B_ssa[1], {
      color: "#6d28d9",
      r: 13,
      label: "a",
      pulse: true,
      onDrag: (px, py) => {
        ssaLen = clamp(Math.hypot(px - B_ssa[0], py - B_ssa[1]), 55, 220);
        render();
      },
    });

    function render() {
      drawLayer.replaceChildren();
      if (mode === "thales") {
        hThales.style.display = "";
        hSsa.style.display = "none";
        const A = [cxT - RT, cyT];
        const B = [cxT + RT, cyT];

        ctx.shape(drawLayer, "path", {
          d: `M ${A[0]} ${A[1]} A ${RT} ${RT} 0 0 1 ${B[0]} ${B[1]} Z`,
          fill: "#d9effd",
          "fill-opacity": 0.45,
          stroke: "#0284c7",
          "stroke-width": 2.5,
        });
        ctx.shape(drawLayer, "line", { x1: A[0], y1: A[1], x2: B[0], y2: B[1], stroke: "var(--ink)", "stroke-width": 3.5 });

        const C = thalesPt;
        const vCA = [A[0] - C[0], A[1] - C[1]];
        const vCB = [B[0] - C[0], B[1] - C[1]];
        const dot = vCA[0] * vCB[0] + vCA[1] * vCB[1];
        const mag = Math.hypot(...vCA) * Math.hypot(...vCB) || 1;
        const angDeg = (Math.acos(clamp(dot / mag, -1, 1)) * 180) / Math.PI;
        const isRight = Math.abs(angDeg - 90) < 1.2;

        ctx.shape(drawLayer, "polygon", {
          points: `${A[0]},${A[1]} ${B[0]},${B[1]} ${C[0]},${C[1]}`,
          fill: isRight ? "#d4f3e5" : "#fde9c6",
          "fill-opacity": 0.65,
          stroke: isRight ? "#0f6e56" : "#d97706",
          "stroke-width": 3,
        });

        moveHandle(hThales, C[0], C[1], isRight ? "#0f6e56" : "#d97706");

        ctx.status(
          isRight
            ? "🌟 On the semicircle: ∠ACB = 90.0° (Thales' Theorem)!"
            : angDeg > 90
              ? `Inside the circle: ∠ACB = ${angDeg.toFixed(1)}° (obtuse!)`
              : `Outside the circle: ∠ACB = ${angDeg.toFixed(1)}° (acute!)`,
          isRight ? "good" : "",
        );
        addReadout(ctx, [
          ["Angle ∠ACB", `${angDeg.toFixed(1)}°`, isRight ? "var(--success)" : undefined],
          ["Radius R", `${RT} px`],
          ["Distance OC", `${Math.hypot(C[0] - cxT, C[1] - cyT).toFixed(0)} px`],
        ]);
      } else {
        hThales.style.display = "none";
        hSsa.style.display = "";
        const heightH = cLen * Math.sin(angleA);

        ctx.shape(drawLayer, "line", { x1: A_ssa[0], y1: A_ssa[1], x2: 580, y2: A_ssa[1], stroke: "var(--muted)", "stroke-width": 2.5, "stroke-dasharray": "6 4" });
        ctx.shape(drawLayer, "line", { x1: A_ssa[0], y1: A_ssa[1], x2: B_ssa[0], y2: B_ssa[1], stroke: "var(--ink)", "stroke-width": 3.5 });
        ctx.shape(drawLayer, "circle", { cx: B_ssa[0], cy: B_ssa[1], r: ssaLen, fill: "none", stroke: "#6d28d9", "stroke-width": 2.2, "stroke-dasharray": "5 4" });

        const dy = A_ssa[1] - B_ssa[1];
        const sols = [];
        if (ssaLen >= dy - 0.5) {
          const dx = Math.sqrt(Math.max(0, ssaLen * ssaLen - dy * dy));
          if (dx < 2) sols.push([B_ssa[0], A_ssa[1]]);
          else {
            if (B_ssa[0] + dx <= 580) sols.push([B_ssa[0] + dx, A_ssa[1]]);
            if (B_ssa[0] - dx > A_ssa[0] + 6) sols.push([B_ssa[0] - dx, A_ssa[1]]);
          }
        }

        sols.forEach(([sx, sy], idx) => {
          ctx.shape(drawLayer, "polygon", {
            points: `${A_ssa[0]},${A_ssa[1]} ${B_ssa[0]},${B_ssa[1]} ${sx},${sy}`,
            fill: idx === 0 ? "#d4f3e5" : "#fde9c6",
            "fill-opacity": 0.48,
            stroke: idx === 0 ? "#0f6e56" : "#d97706",
            "stroke-width": 2.8,
          });
          ctx.shape(drawLayer, "circle", { cx: sx, cy: sy, r: 7, fill: idx === 0 ? "#0f6e56" : "#d97706" });
        });

        moveHandle(hSsa, clamp(B_ssa[0] + ssaLen, 140, 580), B_ssa[1]);

        ctx.status(
          sols.length === 2
            ? "⚠️ Ambiguous SSA! Swinging leg a hits the ray TWICE — 2 different triangles!"
            : sols.length === 1
              ? "Exactly 1 triangle (tangent or a ≥ c)."
              : "0 triangles! Leg a is too short to reach the base ray.",
          sols.length === 2 ? "warn" : sols.length === 1 ? "good" : "danger",
        );
        addReadout(ctx, [
          ["Fixed ∠A, side c", `32°, ${cLen} px`],
          ["Swinging side a", `${ssaLen.toFixed(0)} px`],
          ["Minimum height h", `${heightH.toFixed(0)} px`],
          ["Valid Triangles", String(sols.length)],
        ]);
      }
    }

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "thales", label: "Thales 90°" },
          { value: "ssa", label: "SSA Swinger" },
        ],
        mode,
        (v) => {
          mode = v;
          render();
        },
      ),
    ]);

    render();
  }

  // 7. UG: Hyperbolic Poincaré Disk Geodesic Drawer
  function mountPoincareDisk(ctx) {
    const svg = ctx.svg("Poincare disk hyperbolic geodesics", "0 0 640 400");
    ctx.stage.append(svg);

    const cx = 320, cy = 200, R = 156;
    let A = [-0.55, 0.2];
    let B = [0.48, 0.25];
    let P = [0.0, -0.45];
    let showParallels = true;

    const toPx = ([u, v]) => [cx + u * R, cy + v * R];
    const fromPx = (x, y) => {
      let u = (x - cx) / R;
      let v = (y - cy) / R;
      const n = Math.hypot(u, v);
      if (n > 0.92) {
        u = (u / n) * 0.92;
        v = (v / n) * 0.92;
      }
      return [u, v];
    };

    const defs = ctx.shape(svg, "defs", {});
    const clip = ctx.shape(defs, "clipPath", { id: "poincare-clip" });
    ctx.shape(clip, "circle", { cx, cy, r: R });
    ctx.shape(svg, "circle", { cx, cy, r: R, fill: "#f4efe4", stroke: "var(--ink)", "stroke-width": 3 });
    const innerLayer = ctx.shape(svg, "g", { "clip-path": "url(#poincare-clip)" });
    const handlesLayer = ctx.shape(svg, "g", {});

    function geodesicArcPath(p1, p2) {
      const det = p1[0] * p2[1] - p1[1] * p2[0];
      const [x1, y1] = toPx(p1);
      const [x2, y2] = toPx(p2);
      if (Math.abs(det) < 0.015) return `M ${x1.toFixed(1)} ${y1.toFixed(1)} L ${x2.toFixed(1)} ${y2.toFixed(1)}`;
      const n1 = p1[0] * p1[0] + p1[1] * p1[1];
      const n2 = p2[0] * p2[0] + p2[1] * p2[1];
      const ox = (p2[1] * (n1 + 1) - p1[1] * (n2 + 1)) / (2 * det);
      const oy = (p1[0] * (n2 + 1) - p2[0] * (n1 + 1)) / (2 * det);
      const rPx = Math.sqrt(Math.max(0.0001, ox * ox + oy * oy - 1)) * R;
      const sweep = det > 0 ? 0 : 1;
      return `M ${x1.toFixed(1)} ${y1.toFixed(1)} A ${rPx.toFixed(1)} ${rPx.toFixed(1)} 0 0 ${sweep} ${x2.toFixed(1)} ${y2.toFixed(1)}`;
    }

    function hypDist(p1, p2) {
      const d2 = (p1[0] - p2[0]) ** 2 + (p1[1] - p2[1]) ** 2;
      const m1 = 1 - (p1[0] ** 2 + p1[1] ** 2);
      const m2 = 1 - (p2[0] ** 2 + p2[1] ** 2);
      return Math.acosh(1 + (2 * d2) / Math.max(1e-6, m1 * m2));
    }

    const hA = ctx.handle(handlesLayer, 0, 0, { color: "#0f6e56", r: 12, label: "A", pulse: true, onDrag: (x, y) => { A = fromPx(x, y); render(); } });
    const hB = ctx.handle(handlesLayer, 0, 0, { color: "#0f6e56", r: 12, label: "B", onDrag: (x, y) => { B = fromPx(x, y); render(); } });
    const hP = ctx.handle(handlesLayer, 0, 0, { color: "#6d28d9", r: 11, label: "P", onDrag: (x, y) => { P = fromPx(x, y); render(); } });

    function render() {
      innerLayer.replaceChildren();
      ctx.shape(innerLayer, "path", { d: geodesicArcPath(A, B), fill: "none", stroke: "#0f6e56", "stroke-width": 4 });
      if (showParallels) {
        const p1 = [clamp(P[0] - 0.5, -0.88, 0.88), P[1]];
        const p2 = [clamp(P[0] + 0.5, -0.88, 0.88), clamp(P[1] - 0.14, -0.88, 0.88)];
        ctx.shape(innerLayer, "path", { d: geodesicArcPath(p1, P), fill: "none", stroke: "#6d28d9", "stroke-width": 2.4, "stroke-dasharray": "6 4" });
        ctx.shape(innerLayer, "path", { d: geodesicArcPath(P, p2), fill: "none", stroke: "#0284c7", "stroke-width": 2.4, "stroke-dasharray": "6 4" });
      }
      moveHandle(hA, ...toPx(A));
      moveHandle(hB, ...toPx(B));
      moveHandle(hP, ...toPx(P));

      ctx.status("Drag A and B toward the rim — hyperbolic distance stretches to ∞!");
      addReadout(ctx, [
        ["Hyperbolic d_H(A,B)", hypDist(A, B).toFixed(2)],
        ["Euclidean |A−B|", Math.hypot(A[0] - B[0], A[1] - B[1]).toFixed(2)],
        ["Parallels through P", showParallels ? "∞ (Non-Euclidean)" : "Hidden"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Hide Parallels at P", (e) => {
        showParallels = !showParallels;
        e.currentTarget.textContent = showParallels ? "Hide Parallels at P" : "Show Parallels at P";
        ctx.sfx.pop();
        render();
      }, { className: "geo-btn-violet" }),
      ctx.btn("↺ Reset Points", () => {
        A = [-0.55, 0.2];
        B = [0.48, 0.25];
        P = [0.0, -0.45];
        ctx.sfx.whoosh();
        render();
      }),
    ]);

    render();
  }

  // 8. UG: Projective Horizon & Cross-Ratio
  function mountProjectiveCrossRatio(ctx) {
    const svg = ctx.svg("Perspective projection preserving the cross-ratio", "0 0 640 400");
    ctx.stage.append(svg);

    const drawLayer = ctx.shape(svg, "g", {});
    const handlesLayer = ctx.shape(svg, "g", {});

    let eye = [120, 68];
    let cFrac = 0.62;
    let tilt = -0.22;
    const yG = 334, A = [110, yG], B = [245, yG], D = [545, yG];

    function intersectLines(p1, p2, p3, p4) {
      const den = (p1[0] - p2[0]) * (p3[1] - p4[1]) - (p1[1] - p2[1]) * (p3[0] - p4[0]);
      if (Math.abs(den) < 1e-4) return null;
      const t = ((p1[0] - p3[0]) * (p3[1] - p4[1]) - (p1[1] - p3[1]) * (p3[0] - p4[0])) / den;
      return [p1[0] + t * (p2[0] - p1[0]), p1[1] + t * (p2[1] - p1[1])];
    }

    const hEye = ctx.handle(handlesLayer, eye[0], eye[1], {
      color: "#d97706",
      r: 13,
      label: "O",
      pulse: true,
      onDrag: (px, py) => {
        eye = [clamp(px, 60, 560), clamp(py, 36, 130)];
        render();
      },
    });
    const hC = ctx.handle(handlesLayer, 400, yG, {
      color: "#0f6e56",
      r: 11,
      label: "C",
      onDrag: (px) => {
        cFrac = clamp((px - B[0]) / (D[0] - B[0]), 0.12, 0.88);
        render();
      },
    });
    const hTilt = ctx.handle(handlesLayer, 575, 205, {
      color: "#0284c7",
      r: 11,
      label: "∠",
      onDrag: (_, py) => {
        tilt = clamp((py - 205) / 180, -0.35, 0.35);
        render();
      },
    });

    function render() {
      drawLayer.replaceChildren();
      const C = [B[0] + cFrac * (D[0] - B[0]), yG];
      const L1 = [130, 205 - tilt * 180];
      const L2 = [575, 205 + tilt * 180];

      ctx.shape(drawLayer, "line", { x1: 60, y1: yG, x2: 590, y2: yG, stroke: "var(--ink)", "stroke-width": 3.5 });
      ctx.shape(drawLayer, "line", { x1: L1[0], y1: L1[1], x2: L2[0], y2: L2[1], stroke: "#0284c7", "stroke-width": 3.5 });

      const pts = [A, B, C, D];
      const names = ["A", "B", "C", "D"];
      const proj = [];

      pts.forEach((p, idx) => {
        ctx.shape(drawLayer, "line", { x1: eye[0], y1: eye[1], x2: p[0], y2: p[1], stroke: "#d97706", "stroke-width": 1.6, "stroke-dasharray": "5 4", opacity: 0.72 });
        const hit = intersectLines(eye, p, L1, L2) || p;
        proj.push(hit);
        ctx.shape(drawLayer, "circle", { cx: p[0], cy: p[1], r: 6.5, fill: "var(--ink)" });
        ctx.shape(drawLayer, "text", { x: p[0], y: p[1] + 22, "text-anchor": "middle", "font-size": 13, "font-weight": 800 }, names[idx]);
        ctx.shape(drawLayer, "circle", { cx: hit[0], cy: hit[1], r: 6.5, fill: "#0284c7" });
        ctx.shape(drawLayer, "text", { x: hit[0] + 8, y: hit[1] - 10, "font-size": 12.5, "font-weight": 800, fill: "#0284c7" }, names[idx] + "′");
      });

      const signedDist = (p, q) => Math.hypot(q[0] - p[0], q[1] - p[1]) * Math.sign(q[0] - p[0] || 1);
      const crGround = (signedDist(A, C) * signedDist(B, D)) / (signedDist(A, D) * signedDist(B, C));
      const crImage =
        (signedDist(proj[0], proj[2]) * signedDist(proj[1], proj[3])) /
        (signedDist(proj[0], proj[3]) * signedDist(proj[1], proj[2]));
      const simpleGround = Math.abs(A[0] - C[0]) / Math.abs(B[0] - C[0]);
      const simpleImage = Math.hypot(proj[0][0] - proj[2][0], proj[0][1] - proj[2][1]) / Math.hypot(proj[1][0] - proj[2][0], proj[1][1] - proj[2][1]);

      moveHandle(hEye, eye[0], eye[1]);
      moveHandle(hC, C[0], C[1]);
      moveHandle(hTilt, L2[0], L2[1]);

      ctx.status("Lengths warp under perspective — yet the cross-ratio stays locked!");
      addReadout(ctx, [
        ["Simple Ratio AC/BC", `${simpleGround.toFixed(2)} → ${simpleImage.toFixed(2)}`],
        ["Cross-Ratio (A,B;C,D)", crGround.toFixed(3), "var(--success)"],
        ["Projected (A′,B′;C′,D′)", crImage.toFixed(3), "var(--success)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Tilt Steeply", () => {
        tilt = tilt > 0 ? -0.32 : 0.32;
        ctx.sfx.whoosh();
        render();
      }, { className: "geo-btn-sky" }),
      ctx.btn("↺ Reset View", () => {
        eye = [120, 68];
        cFrac = 0.62;
        tilt = -0.22;
        ctx.sfx.pop();
        render();
      }),
    ]);

    render();
  }

  // 9. MS: Spherical Triangle & Gauss-Bonnet Globe
  function mountSphericalGaussBonnet(ctx) {
    const svg = ctx.svg("Spherical triangle and Gauss-Bonnet excess on a globe", "0 0 640 400");
    ctx.stage.append(svg);

    const drawLayer = ctx.shape(svg, "g", {});
    const handlesLayer = ctx.shape(svg, "g", {});

    const cx = 320, cy = 200, R = 148;
    let verts = [
      [0.0, 0.92, 0.39],
      [-0.68, -0.25, 0.69],
      [0.68, -0.25, 0.69],
    ];

    const norm = ([x, y, z]) => { const m = Math.hypot(x, y, z) || 1; return [x / m, y / m, z / m]; };
    const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    const cross3 = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    const toPx = ([x, y]) => [cx + x * R, cy - y * R];
    const fromPx = (px, py) => {
      let x = (px - cx) / R;
      let y = (cy - py) / R;
      const r2 = x * x + y * y;
      if (r2 > 0.94) {
        const s = Math.sqrt(0.94 / r2);
        x *= s;
        y *= s;
      }
      return [x, y, Math.sqrt(Math.max(0.06, 1 - x * x - y * y))];
    };

    function slerpArc(u, v, steps = 20) {
      const omega = Math.acos(clamp(dot(u, v), -1, 1));
      const pts = [];
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        let p;
        if (omega < 0.001) {
          p = norm([u[0] + (v[0] - u[0]) * t, u[1] + (v[1] - u[1]) * t, u[2] + (v[2] - u[2]) * t]);
        } else {
          const s0 = Math.sin((1 - t) * omega) / Math.sin(omega);
          const s1 = Math.sin(t * omega) / Math.sin(omega);
          p = [u[0] * s0 + v[0] * s1, u[1] * s0 + v[1] * s1, u[2] * s0 + v[2] * s1];
        }
        pts.push(toPx(p));
      }
      return pts;
    }

    function dihedralAngle(vCenter, v1, v2) {
      return Math.acos(clamp(dot(norm(cross3(vCenter, v1)), norm(cross3(vCenter, v2))), -1, 1));
    }

    const hVerts = ["A", "B", "C"].map((lbl, i) =>
      ctx.handle(handlesLayer, 0, 0, {
        color: "#b45309",
        r: 12,
        label: lbl,
        pulse: i === 0,
        onDrag: (x, y) => {
          verts[i] = fromPx(x, y);
          render();
        },
      }),
    );

    function render() {
      drawLayer.replaceChildren();
      ctx.shape(drawLayer, "circle", { cx, cy, r: R, fill: "#d9effd", stroke: "#0284c7", "stroke-width": 3 });
      ctx.shape(drawLayer, "ellipse", { cx, cy, rx: R, ry: R * 0.28, fill: "none", stroke: "#0284c7", "stroke-width": 1.4, "stroke-dasharray": "5 5", opacity: 0.45 });
      ctx.shape(drawLayer, "ellipse", { cx, cy, rx: R * 0.32, ry: R, fill: "none", stroke: "#0284c7", "stroke-width": 1.4, "stroke-dasharray": "5 5", opacity: 0.45 });

      const polyPts = [
        ...slerpArc(verts[0], verts[1]),
        ...slerpArc(verts[1], verts[2]).slice(1),
        ...slerpArc(verts[2], verts[0]).slice(1),
      ];
      ctx.shape(drawLayer, "polygon", {
        points: polyPts.map((p) => p.map((v) => v.toFixed(1)).join(",")).join(" "),
        fill: "#fbbf24",
        "fill-opacity": 0.48,
        stroke: "#b45309",
        "stroke-width": 3.5,
        "stroke-linejoin": "round",
      });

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
      ctx.btn("Triple-90° Octant", () => {
        verts = [[0, 0.99, 0.14], [-0.7, -0.05, 0.71], [0.7, -0.05, 0.71]];
        ctx.sfx.win();
        render();
      }, { className: "geo-btn-amber" }),
      ctx.btn("Tiny Flat Triangle", () => {
        verts = [[0, 0.25, 0.968], [-0.14, 0.0, 0.99], [0.14, 0.0, 0.99]];
        ctx.sfx.pop();
        render();
      }),
    ]);

    render();
  }

  // 10. MS: Parallel Transport Holonomy
  function mountParallelTransport(ctx) {
    const svg = ctx.svg("Parallel transport holonomy around a spherical loop", "0 0 640 400");
    ctx.stage.append(svg);

    const drawLayer = ctx.shape(svg, "g", {});
    const handlesLayer = ctx.shape(svg, "g", {});

    const cx = 320, cy = 200, R = 148;
    let sweepDeg = 90;
    let prog = 0;
    let animId = 0;
    ctx.onCleanup(() => animId && cancelAnimationFrame(animId));

    const project = ([x, , z]) => [cx + x * R, cy - z * R];
    const spherePoint = (lat, lon) => [Math.cos(lat) * Math.sin(lon), Math.cos(lat) * Math.cos(lon), Math.sin(lat)];

    const hSweep = ctx.handle(handlesLayer, 0, 0, {
      color: "#0f6e56",
      r: 12,
      label: "Δλ",
      pulse: true,
      onDrag: (px) => {
        sweepDeg = clamp(Math.round(((px - cx) / R) * 160), 20, 150);
        render();
      },
    });
    const hProg = ctx.handle(handlesLayer, 150, 370, {
      color: "#dc5434",
      r: 12,
      label: "→",
      onDrag: (px) => {
        if (animId) cancelAnimationFrame(animId);
        animId = 0;
        prog = clamp((px - 150) / 340, 0, 1);
        render();
      },
    });

    function render() {
      drawLayer.replaceChildren();
      ctx.shape(drawLayer, "circle", { cx, cy, r: R, fill: "#ede6fe", stroke: "#6d28d9", "stroke-width": 3 });
      ctx.shape(drawLayer, "ellipse", { cx, cy, rx: R, ry: R * 0.24, fill: "none", stroke: "#6d28d9", "stroke-width": 1.4, "stroke-dasharray": "5 5", opacity: 0.45 });

      const sweep = (sweepDeg * Math.PI) / 180;
      const pts = [];
      const lon0 = -sweep / 2;
      const lon1 = sweep / 2;
      for (let i = 0; i <= 14; i++) pts.push(project(spherePoint((1 - i / 14) * (Math.PI / 2), lon0)));
      for (let i = 1; i <= 14; i++) pts.push(project(spherePoint(0, lon0 + (i / 14) * sweep)));
      for (let i = 1; i <= 14; i++) pts.push(project(spherePoint((i / 14) * (Math.PI / 2), lon1)));

      ctx.shape(drawLayer, "polygon", {
        points: pts.map((p) => p.map((v) => v.toFixed(1)).join(",")).join(" "),
        fill: "#d4f3e5",
        "fill-opacity": 0.65,
        stroke: "#0f6e56",
        "stroke-width": 3,
      });

      const idx = Math.min(pts.length - 1, Math.floor(prog * (pts.length - 1)));
      const pos = pts[idx];
      const legProgress = clamp((prog - 0.33) / 0.34, 0, 1);
      const arrowAngDeg = legProgress * sweepDeg;
      const rad = ((arrowAngDeg - 90) * Math.PI) / 180;
      const ax2 = pos[0] + 34 * Math.cos(rad);
      const ay2 = pos[1] + 34 * Math.sin(rad);

      ctx.shape(drawLayer, "line", { x1: pos[0], y1: pos[1], x2: ax2, y2: ay2, stroke: "#dc5434", "stroke-width": 4.5, "stroke-linecap": "round" });
      ctx.shape(drawLayer, "circle", { cx: ax2, cy: ay2, r: 5.5, fill: "#dc5434" });
      ctx.shape(drawLayer, "line", { x1: 150, y1: 370, x2: 490, y2: 370, stroke: "var(--line-strong)", "stroke-width": 6, "stroke-linecap": "round" });

      moveHandle(hSweep, ...project(spherePoint(0, lon1)));
      moveHandle(hProg, 150 + prog * 340, 370);

      ctx.status(
        prog > 0.96
          ? `🌟 Returned home rotated by ${sweepDeg}° — curvature turned the arrow!`
          : "Slide → to walk the arrow without twisting it locally.",
        prog > 0.96 ? "good" : "",
      );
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
          else {
            animId = 0;
            ctx.sfx.win();
          }
        };
        animId = requestAnimationFrame(step);
      }, { className: "geo-btn-mint" }),
      ctx.btn("↺ Reset", () => {
        if (animId) cancelAnimationFrame(animId);
        animId = 0;
        prog = 0;
        ctx.sfx.whoosh();
        render();
      }),
    ]);

    render();
  }

  // 11. PhD: Persistent Homology (Vietoris-Rips Filtration)
  function mountVietorisRips(ctx) {
    const svg = ctx.svg("Vietoris-Rips persistent homology filtration and barcode", "0 0 640 400");
    ctx.stage.append(svg);

    const drawLayer = ctx.shape(svg, "g", {});
    const handlesLayer = ctx.shape(svg, "g", {});

    let eps = 38;
    const makeRing = () => [
      [150, 115], [225, 86], [295, 118], [310, 195],
      [262, 268], [175, 275], [120, 210], [148, 155],
    ];
    let pts = makeRing();

    function f2Rank(rows, cols) {
      const m = rows.map((r) => r.slice());
      let rank = 0;
      for (let c = 0; c < cols && rank < m.length; c++) {
        let piv = -1;
        for (let r = rank; r < m.length; r++) {
          if (m[r][c]) { piv = r; break; }
        }
        if (piv === -1) continue;
        [m[rank], m[piv]] = [m[piv], m[rank]];
        for (let r = 0; r < m.length; r++) {
          if (r !== rank && m[r][c]) {
            for (let k = c; k < cols; k++) m[r][k] ^= m[rank][k];
          }
        }
        rank++;
      }
      return rank;
    }

    function betti(radius) {
      const n = pts.length;
      const edges = [];
      const adj = Array.from({ length: n }, () => new Set());
      for (let i = 0; i < n; i++) {
        for (let j = i + 1; j < n; j++) {
          if (Math.hypot(pts[i][0] - pts[j][0], pts[i][1] - pts[j][1]) <= 2 * radius) {
            edges.push([i, j]);
            adj[i].add(j);
            adj[j].add(i);
          }
        }
      }
      const seen = new Array(n).fill(false);
      let b0 = 0;
      for (let i = 0; i < n; i++) {
        if (seen[i]) continue;
        b0++;
        const q = [i];
        seen[i] = true;
        while (q.length) {
          const u = q.pop();
          for (const v of adj[u]) {
            if (!seen[v]) { seen[v] = true; q.push(v); }
          }
        }
      }
      const tris = [];
      for (let i = 0; i < n; i++) {
        for (let j = i + 1; j < n; j++) {
          if (!adj[i].has(j)) continue;
          for (let k = j + 1; k < n; k++) {
            if (adj[i].has(k) && adj[j].has(k)) tris.push([i, j, k]);
          }
        }
      }
      const edgeIdx = new Map(edges.map(([a, b], idx) => [`${a},${b}`, idx]));
      const d2Rows = tris.map(([a, b, c]) => {
        const row = new Uint8Array(edges.length);
        row[edgeIdx.get(`${a},${b}`)] = 1;
        row[edgeIdx.get(`${a},${c}`)] = 1;
        row[edgeIdx.get(`${b},${c}`)] = 1;
        return Array.from(row);
      });
      const rankD2 = edges.length ? f2Rank(d2Rows, edges.length) : 0;
      const b1 = Math.max(0, edges.length - (n - b0) - rankD2);
      return { edges, tris, b0, b1 };
    }

    const hPts = pts.map(([x, y], i) =>
      ctx.handle(handlesLayer, x, y, {
        color: "#0f172a",
        r: 7,
        hitR: 24,
        onDrag: (px, py) => {
          pts[i] = [clamp(px, 52, 360), clamp(py, 48, 326)];
          render();
        },
      }),
    );
    const hEps = ctx.handle(handlesLayer, 80 + (eps / 115) * 480, 368, {
      color: "#0284c7",
      r: 12,
      label: "ε",
      pulse: true,
      onDrag: (px) => {
        eps = clamp(((px - 80) / 480) * 115, 0, 115);
        render();
      },
    });

    function render() {
      drawLayer.replaceChildren();
      ctx.shape(drawLayer, "rect", { x: 392, y: 36, width: 214, height: 296, rx: 14, fill: "var(--surface-low)", stroke: "var(--line)" });
      ctx.shape(drawLayer, "text", { x: 499, y: 60, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800 }, "Persistence Barcode");

      const { edges, tris, b0, b1 } = betti(eps);
      for (const [x, y] of pts) {
        ctx.shape(drawLayer, "circle", { cx: x, cy: y, r: eps, fill: "#38bdf8", "fill-opacity": 0.17, stroke: "#0284c7", "stroke-width": 1, "stroke-opacity": 0.35 });
      }
      for (const [i, j, k] of tris) {
        ctx.shape(drawLayer, "polygon", { points: `${pts[i][0]},${pts[i][1]} ${pts[j][0]},${pts[j][1]} ${pts[k][0]},${pts[k][1]}`, fill: "#a7f3d0", "fill-opacity": 0.55 });
      }
      for (const [i, j] of edges) {
        ctx.shape(drawLayer, "line", { x1: pts[i][0], y1: pts[i][1], x2: pts[j][0], y2: pts[j][1], stroke: "#0f6e56", "stroke-width": 2.4 });
      }

      pts.forEach(([x, y], i) => moveHandle(hPts[i], x, y));

      const xBar0 = 412, xBarW = 174;
      ctx.shape(drawLayer, "text", { x: xBar0, y: 86, "font-size": 12, "font-weight": 800, fill: "#0284c7" }, `H₀ Components (${b0})`);
      ctx.shape(drawLayer, "text", { x: xBar0, y: 196, "font-size": 12, "font-weight": 800, fill: "#6d28d9" }, `H₁ Loops (${b1})`);

      const samples = Array.from({ length: 24 }, (_, k) => {
        const r = k * 5;
        const st = betti(r);
        return { r, b0: st.b0, b1: st.b1 };
      });
      for (let i = 0; i < Math.min(6, pts.length); i++) {
        const deathIdx = samples.findIndex((s) => s.b0 <= i);
        const deathX = deathIdx === -1 ? xBar0 + xBarW : xBar0 + (samples[deathIdx].r / 115) * xBarW;
        ctx.shape(drawLayer, "line", { x1: xBar0, y1: 102 + i * 13, x2: deathX, y2: 102 + i * 13, stroke: "#0284c7", "stroke-width": 5, "stroke-linecap": "round" });
      }
      const loopSpans = [];
      let prevB1 = 0, openBirth = null;
      for (const s of samples) {
        if (s.b1 > prevB1) openBirth = s.r;
        else if (s.b1 < prevB1 && openBirth !== null) {
          loopSpans.push([openBirth, s.r]);
          openBirth = null;
        }
        prevB1 = s.b1;
      }
      if (openBirth !== null) loopSpans.push([openBirth, 115]);
      loopSpans.slice(0, 4).forEach(([b, d], i) => {
        ctx.shape(drawLayer, "line", {
          x1: xBar0 + (b / 115) * xBarW,
          y1: 214 + i * 16,
          x2: xBar0 + (d / 115) * xBarW,
          y2: 214 + i * 16,
          stroke: "#6d28d9",
          "stroke-width": 6,
          "stroke-linecap": "round",
        });
      });

      const curX = xBar0 + (eps / 115) * xBarW;
      ctx.shape(drawLayer, "line", { x1: curX, y1: 72, x2: curX, y2: 318, stroke: "#dc5434", "stroke-width": 2.2, "stroke-dasharray": "4 3" });
      ctx.shape(drawLayer, "line", { x1: 80, y1: 368, x2: 560, y2: 368, stroke: "var(--line-strong)", "stroke-width": 6, "stroke-linecap": "round" });
      moveHandle(hEps, 80 + (eps / 115) * 480, 368);

      ctx.status(
        b1 > 0
          ? `🌟 Topological loop detected! β₁ = ${b1} persistent hole(s) at ε = ${eps.toFixed(0)}.`
          : `Sweeping radius ε = ${eps.toFixed(0)}: ${b0} connected island(s).`,
        b1 > 0 ? "good" : "",
      );
      addReadout(ctx, [
        ["Filtration Radius ε", `${eps.toFixed(0)} px`],
        ["β₀ (Components)", String(b0)],
        ["β₁ (1D Holes)", String(b1), b1 > 0 ? "var(--violet)" : undefined],
        ["1-Simplices / 2-Simplices", `${edges.length} / ${tris.length}`],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Ring Cloud", () => {
        pts = makeRing();
        eps = 38;
        ctx.sfx.pop();
        render();
      }, { className: "geo-btn-sky" }),
      ctx.btn("Two Clusters", () => {
        pts = [
          [115, 130], [160, 105], [170, 165], [120, 175],
          [265, 225], [315, 200], [320, 260], [270, 270],
        ];
        eps = 32;
        ctx.sfx.pop();
        render();
      }),
    ]);

    render();
  }

  // 12. PhD: Euler Characteristic & Genus Torus
  function mountEulerGenus(ctx) {
    const svg = ctx.svg("3D polyhedron and torus Euler characteristic visualizer", "0 0 640 400");
    ctx.stage.append(svg);

    const drawLayer = ctx.shape(svg, "g", {});
    const handlesLayer = ctx.shape(svg, "g", {});

    let shapeId = "torus";
    let subdivisions = 0;
    let yaw = 0.55;
    let pitch = 0.42;

    function subdivideFaces(V, F) {
      const nextV = V.slice();
      const nextF = [];
      for (const f of F) {
        const c = [0, 0, 0];
        for (const idx of f) {
          c[0] += V[idx][0];
          c[1] += V[idx][1];
          c[2] += V[idx][2];
        }
        c[0] /= f.length;
        c[1] /= f.length;
        c[2] /= f.length;
        const cIdx = nextV.length;
        nextV.push(c);
        for (let i = 0; i < f.length; i++) {
          nextF.push([f[i], f[(i + 1) % f.length], cIdx]);
        }
      }
      return { V: nextV, F: nextF };
    }

    function buildMesh() {
      let mesh;
      if (shapeId === "tetra") {
        const V = [[0, 1.1, 0], [-1, -0.7, 0.8], [1, -0.7, 0.8], [0, -0.7, -1.0]];
        const F = [[0, 1, 2], [0, 2, 3], [0, 3, 1], [1, 3, 2]];
        mesh = { V, F, g: 0, label: "Tetrahedron" };
      } else if (shapeId === "cube") {
        const V = [
          [-0.85, -0.85, -0.85], [0.85, -0.85, -0.85], [0.85, 0.85, -0.85], [-0.85, 0.85, -0.85],
          [-0.85, -0.85, 0.85], [0.85, -0.85, 0.85], [0.85, 0.85, 0.85], [-0.85, 0.85, 0.85],
        ];
        const F = [[0, 1, 2, 3], [4, 5, 6, 7], [0, 1, 5, 4], [2, 3, 7, 6], [1, 2, 6, 5], [0, 3, 7, 4]];
        mesh = { V, F, g: 0, label: "Cube" };
      } else if (shapeId === "torus") {
        const nu = 10;
        const nv = 8;
        const V = [];
        const F = [];
        for (let i = 0; i < nu; i++) {
          const u = (i / nu) * Math.PI * 2;
          for (let j = 0; j < nv; j++) {
            const v = (j / nv) * Math.PI * 2;
            const r = 1.05 + 0.42 * Math.cos(v);
            V.push([r * Math.cos(u), 0.42 * Math.sin(v), r * Math.sin(u)]);
            const ni = (i + 1) % nu;
            const nj = (j + 1) % nv;
            F.push([i * nv + j, ni * nv + j, ni * nv + nj, i * nv + nj]);
          }
        }
        mesh = { V, F, g: 1, label: "Torus (g=1)" };
      } else {
        // Connected sum of two tori (genus 2) joined by a 4-quad neck
        const nu = 12, nv = 6;
        const R = 0.62, rTube = 0.25;
        const V = [], F = [];
        const addTorus = (offsetX, skipI, skipJ) => {
          const base = V.length;
          for (let i = 0; i < nu; i++) {
            const u = ((i + 0.5) / nu) * Math.PI * 2;
            for (let j = 0; j < nv; j++) {
              const v = ((j + 0.5) / nv) * Math.PI * 2;
              const rad = R + rTube * Math.cos(v);
              V.push([offsetX + rad * Math.cos(u), rTube * Math.sin(v), rad * Math.sin(u)]);
              if (i === skipI && j === skipJ) continue;
              const ni = (i + 1) % nu;
              const nj = (j + 1) % nv;
              F.push([base + i * nv + j, base + ni * nv + j, base + ni * nv + nj, base + i * nv + nj]);
            }
          }
          return base;
        };
        const leftBase = addTorus(-0.98, nu - 1, nv - 1);
        const rightBase = addTorus(0.98, nu / 2 - 1, nv - 1);
        const idxL = (i, j) => leftBase + ((i + nu) % nu) * nv + ((j + nv) % nv);
        const idxR = (i, j) => rightBase + ((i + nu) % nu) * nv + ((j + nv) % nv);
        const A = [idxL(nu - 1, nv - 1), idxL(0, nv - 1), idxL(0, 0), idxL(nu - 1, 0)];
        const B = [idxR(nu / 2, nv - 1), idxR(nu / 2 - 1, nv - 1), idxR(nu / 2 - 1, 0), idxR(nu / 2, 0)];
        for (let k = 0; k < 4; k++) {
          const nk = (k + 1) % 4;
          F.push([A[k], A[nk], B[nk], B[k]]);
        }
        mesh = { V, F, g: 2, label: "Double Torus (g=2)" };
      }

      for (let s = 0; s < subdivisions; s++) {
        const sub = subdivideFaces(mesh.V, mesh.F);
        mesh.V = sub.V;
        mesh.F = sub.F;
      }
      return mesh;
    }

    function countEdges(faces) {
      const set = new Set();
      for (const f of faces) {
        for (let i = 0; i < f.length; i++) {
          const a = f[i];
          const b = f[(i + 1) % f.length];
          set.add(a < b ? `${a},${b}` : `${b},${a}`);
        }
      }
      return set;
    }

    const hOrbit = ctx.handle(handlesLayer, 400, 150, {
      color: "#6d28d9",
      r: 13,
      label: "↻",
      pulse: true,
      onDrag: (px, py) => {
        yaw = ((px - 320) / 165) * 1.4;
        pitch = clamp((200 - py) / 130, -1.1, 1.1);
        render();
      },
    });

    function render() {
      drawLayer.replaceChildren();
      const mesh = buildMesh();
      const displayV = mesh.V.length;
      const displayE = countEdges(mesh.F).size;
      const displayF = mesh.F.length;
      const chi = displayV - displayE + displayF;

      const cy = Math.cos(yaw), sy = Math.sin(yaw);
      const cp = Math.cos(pitch), sp = Math.sin(pitch);
      const proj = mesh.V.map(([x, y, z]) => {
        const x1 = x * cy - z * sy;
        const z1 = x * sy + z * cy;
        const y2 = y * cp - z1 * sp;
        const z2 = y * sp + z1 * cp;
        const scale = 118 / (1 - z2 * 0.14);
        return [320 + x1 * scale, 198 - y2 * scale, z2];
      });

      const sortedFaces = mesh.F
        .map((f) => ({ f, depth: f.reduce((s, idx) => s + proj[idx][2], 0) / f.length }))
        .sort((a, b) => a.depth - b.depth);

      for (const { f, depth } of sortedFaces) {
        const ptsStr = f.map((idx) => `${proj[idx][0].toFixed(1)},${proj[idx][1].toFixed(1)}`).join(" ");
        const shade = clamp(Math.round(210 + depth * 28), 160, 245);
        ctx.shape(drawLayer, "polygon", {
          points: ptsStr,
          fill: `rgb(${shade - 25}, ${shade}, ${Math.min(255, shade + 10)})`,
          "fill-opacity": 0.78,
          stroke: "#0f6e56",
          "stroke-width": 1.6,
        });
      }

      moveHandle(hOrbit, clamp(320 + Math.sin(yaw) * 165, 50, 590), clamp(200 - Math.sin(pitch) * 130, 44, 356));

      ctx.status(`χ = V − E + F = ${displayV} − ${displayE} + ${displayF} = ${chi} (genus g = ${mesh.g})`, "good");
      addReadout(ctx, [
        ["Surface", mesh.label],
        ["V − E + F", `${displayV} − ${displayE} + ${displayF}`],
        ["Euler χ = 2 − 2g", String(chi), "var(--violet)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "tetra", label: "Tetra (g=0)" },
          { value: "cube", label: "Cube (g=0)" },
          { value: "torus", label: "Torus (g=1)" },
          { value: "double", label: "2-Torus (g=2)" },
        ],
        shapeId,
        (v) => {
          shapeId = v;
          subdivisions = 0;
          render();
        },
      ),
    ]);
    ctrlRow(ctx, [
      ctx.btn("✂ Subdivide Faces", () => {
        subdivisions = (subdivisions + 1) % 3;
        ctx.sfx.pop();
        render();
      }, { className: "geo-btn-mint" }),
      ctx.btn("↺ Reset View", () => {
        yaw = 0.55;
        pitch = 0.42;
        subdivisions = 0;
        ctx.sfx.whoosh();
        render();
      }),
    ]);

    render();
  }

  // 13. 3-6: Rolling Wheel C = πd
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
      if (span >= Math.PI * 2 - 0.001) {
        return `M ${cx} ${cy - r} A ${r} ${r} 0 1 1 ${cx - 0.01} ${cy - r}`;
      }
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

      // Ground band & ruler
      ctx.shape(drawLayer, "rect", {
        x: 24,
        y: yRuler,
        width: 592,
        height: 92,
        rx: 14,
        fill: "var(--surface-low)",
        stroke: "var(--line)",
      });
      ctx.shape(drawLayer, "line", {
        x1: xStart - 16,
        y1: yRuler,
        x2: 596,
        y2: yRuler,
        stroke: "var(--ink)",
        "stroke-width": 3,
      });

      // Unit ticks (0..10)
      const maxUnits = Math.floor((580 - xStart) / pxPerUnit);
      for (let u = 0; u <= maxUnits; u++) {
        const tx = xStart + u * pxPerUnit;
        ctx.shape(drawLayer, "line", {
          x1: tx,
          y1: yRuler,
          x2: tx,
          y2: yRuler + 9,
          stroke: "var(--muted)",
          "stroke-width": 1.6,
        });
        ctx.shape(
          drawLayer,
          "text",
          {
            x: tx,
            y: yRuler + 22,
            "text-anchor": "middle",
            "font-size": 11,
            "font-weight": 700,
            fill: "var(--muted)",
          },
          String(u),
        );
      }

      // Diameter ticks (1d, 2d, 3d)
      for (let k = 1; k <= 3; k++) {
        const dxTick = xStart + k * diamPx;
        if (dxTick > 590) break;
        ctx.shape(drawLayer, "line", {
          x1: dxTick,
          y1: yRuler - 6,
          x2: dxTick,
          y2: yRuler + 32,
          stroke: "var(--geo-svg-blue)",
          "stroke-width": 2,
          "stroke-dasharray": "4 3",
        });
        ctx.shape(
          drawLayer,
          "text",
          {
            x: dxTick,
            y: yRuler + 46,
            "text-anchor": "middle",
            "font-size": 12.5,
            "font-weight": 800,
            fill: "var(--geo-svg-blue)",
          },
          `${k}d`,
        );
      }

      // πd target marker
      const piTickX = xStart + circPx;
      ctx.shape(drawLayer, "line", {
        x1: piTickX,
        y1: yRuler - 10,
        x2: piTickX,
        y2: yRuler + 64,
        stroke: "var(--geo-svg-green)",
        "stroke-width": 2,
        "stroke-dasharray": "3 3",
        opacity: turns >= 0.85 ? 0.95 : 0.45,
      });
      ctx.shape(
        drawLayer,
        "text",
        {
          x: piTickX,
          y: yRuler + 78,
          "text-anchor": "middle",
          "font-size": 12.5,
          "font-weight": 800,
          fill: "var(--geo-svg-green)",
        },
        `πd ≈ ${(Math.PI * d).toFixed(2)}`,
      );

      // Unrolled colored rim ribbon on ruler
      const firstTurnPx = Math.min(distPx, circPx);
      if (firstTurnPx > 0.5) {
        ctx.shape(drawLayer, "line", {
          x1: xStart,
          y1: yRuler,
          x2: xStart + firstTurnPx,
          y2: yRuler,
          stroke: "var(--geo-svg-red)",
          "stroke-width": 7,
          "stroke-linecap": "round",
        });
      }
      if (distPx > circPx + 0.5) {
        ctx.shape(drawLayer, "line", {
          x1: xStart + circPx,
          y1: yRuler,
          x2: wheelX,
          y2: yRuler,
          stroke: "var(--geo-svg-green)",
          "stroke-width": 7,
          "stroke-linecap": "round",
        });
      }

      // Start paint dot at 0
      ctx.shape(drawLayer, "circle", { cx: xStart, cy: yRuler, r: 5.5, fill: "var(--geo-svg-red)" });

      // Wheel body & spokes
      ctx.shape(wheelLayer, "circle", {
        cx: wheelX,
        cy,
        r: R,
        fill: "var(--geo-svg-wheel-fill)",
        "fill-opacity": 0.9,
        stroke: "var(--geo-svg-rim-muted)",
        "stroke-width": 6,
      });

      // Remaining unrolled red paint on rim: anchored from rotating start dot clockwise to ground contact
      const remainFrac = clamp(1 - turns, 0, 1);
      if (remainFrac > 0.005) {
        const startAng = Math.PI / 2 + theta;
        const endAng = Math.PI / 2 + Math.PI * 2;
        ctx.shape(wheelLayer, "path", {
          d: arcPath(wheelX, cy, R, startAng, endAng),
          fill: "none",
          stroke: "var(--geo-svg-red)",
          "stroke-width": 6.5,
          "stroke-linecap": "round",
        });
      }

      // Spokes
      for (let i = 0; i < 6; i++) {
        const ang = theta + (i * Math.PI) / 3;
        ctx.shape(wheelLayer, "line", {
          x1: wheelX,
          y1: cy,
          x2: wheelX + (R - 4) * Math.cos(ang),
          y2: cy + (R - 4) * Math.sin(ang),
          stroke: "var(--geo-svg-spoke)",
          "stroke-width": 2,
        });
      }

      // Diameter chord inside wheel
      ctx.shape(wheelLayer, "line", {
        x1: wheelX - R + 3,
        y1: cy,
        x2: wheelX + R - 3,
        y2: cy,
        stroke: "var(--geo-svg-blue)",
        "stroke-width": 2.4,
        "stroke-dasharray": "4 3",
      });
      ctx.shape(
        wheelLayer,
        "text",
        {
          x: wheelX,
          y: cy - R - 12,
          "text-anchor": "middle",
          "font-size": 13,
          "font-weight": 800,
          fill: "var(--geo-svg-blue)",
        },
        `d = ${d}`,
      );

      // Rotating rim paint dot (starts at bottom = π/2)
      const dotAng = Math.PI / 2 + theta;
      ctx.shape(wheelLayer, "circle", {
        cx: wheelX + R * Math.cos(dotAng),
        cy: cy + R * Math.sin(dotAng),
        r: 6.5,
        fill: "#fbbf24",
        stroke: "var(--geo-svg-red)",
        "stroke-width": 2.5,
      });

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
      ctx.chipGroup(
        [
          { value: 1, label: "d = 1" },
          { value: 2, label: "d = 2" },
          { value: 3, label: "d = 3" },
        ],
        d,
        (v) => {
          stopAnim();
          d = Number(v);
          turns = clamp(turns, 0, maxTurns());
          render();
        },
      ),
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

  // 14. 3-6: Triangle Area by Shearing (½bh)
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

      // Unit area grid
      if (showGrid) {
        const gLeft = 98;
        const gRight = 586;
        const gTop = 70;
        for (let gx = gLeft; gx <= gRight; gx += unitPx) {
          ctx.shape(drawLayer, "line", {
            x1: gx,
            y1: gTop,
            x2: gx,
            y2: yBase,
            stroke: "var(--geo-svg-green)",
            "stroke-width": 1,
            opacity: 0.16,
          });
        }
        for (let gy = yBase; gy >= gTop; gy -= unitPx) {
          ctx.shape(drawLayer, "line", {
            x1: gLeft,
            y1: gy,
            x2: gRight,
            y2: gy,
            stroke: "var(--geo-svg-green)",
            "stroke-width": 1,
            opacity: 0.16,
          });
        }
      }

      // Vertical height rail
      ctx.shape(drawLayer, "line", {
        x1: xHeightRail,
        y1: yBase - 7 * unitPx,
        x2: xHeightRail,
        y2: yBase,
        stroke: "var(--geo-svg-blue)",
        "stroke-width": 3,
        "stroke-linecap": "round",
        opacity: 0.48,
      });

      // Parallel sky track
      ctx.shape(drawLayer, "line", {
        x1: xHeightRail,
        y1: ySky,
        x2: 594,
        y2: ySky,
        stroke: "var(--geo-svg-amber)",
        "stroke-width": 2.4,
        "stroke-dasharray": "7 5",
      });
      ctx.shape(
        drawLayer,
        "text",
        {
          x: 590,
          y: ySky - 10,
          "text-anchor": "end",
          "font-size": 12,
          "font-weight": 800,
          fill: "var(--geo-svg-amber)",
        },
        `Parallel Sky Track (h = ${h.toFixed(1)})`,
      );

      // Ground baseline
      ctx.shape(drawLayer, "line", {
        x1: 74,
        y1: yBase,
        x2: 594,
        y2: yBase,
        stroke: "var(--ink)",
        "stroke-width": 2.5,
      });

      // Twin triangle forming a parallelogram of area b*h
      if (showTwin) {
        const placeRight = Cx + b * unitPx <= 604;
        const twinPts = placeRight
          ? `${Bx},${yBase} ${Cx},${ySky} ${Cx + b * unitPx},${ySky}`
          : `${Ax},${yBase} ${Cx},${ySky} ${Cx - b * unitPx},${ySky}`;
        ctx.shape(drawLayer, "polygon", {
          points: twinPts,
          fill: "var(--geo-svg-amber-fill)",
          "fill-opacity": 0.72,
          stroke: "var(--geo-svg-amber)",
          "stroke-width": 2.2,
          "stroke-dasharray": "5 4",
        });
      }

      // Main triangle
      ctx.shape(drawLayer, "polygon", {
        points: `${Ax},${yBase} ${Bx},${yBase} ${Cx},${ySky}`,
        fill: "var(--geo-svg-green-poly)",
        "fill-opacity": 0.78,
        stroke: "var(--geo-svg-green)",
        "stroke-width": 3.5,
        "stroke-linejoin": "round",
      });

      // Perpendicular altitude dashed line + right-angle square
      ctx.shape(drawLayer, "line", {
        x1: Cx,
        y1: ySky,
        x2: Cx,
        y2: yBase,
        stroke: "var(--geo-svg-blue)",
        "stroke-width": 2.5,
        "stroke-dasharray": "4 3",
      });
      ctx.shape(drawLayer, "rect", {
        x: Cx,
        y: yBase - 10,
        width: 10,
        height: 10,
        fill: "none",
        stroke: "var(--geo-svg-blue)",
        "stroke-width": 2,
      });

      // Labels A, B, base
      ctx.shape(drawLayer, "circle", { cx: Ax, cy: yBase, r: 5, fill: "var(--geo-svg-green)" });
      ctx.shape(drawLayer, "text", { x: Ax - 10, y: yBase + 20, "font-size": 12.5, "font-weight": 800, fill: "var(--ink)" }, "A");
      ctx.shape(
        drawLayer,
        "text",
        { x: (Ax + Bx) / 2, y: yBase + 22, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--geo-svg-green)" },
        `base b = ${b.toFixed(1)}`,
      );

      // Area lock gauge bar at bottom
      const area = 0.5 * b * h;
      const maxArea = 35;
      const barW = clamp((area / maxArea) * 340, 20, 340);
      ctx.shape(drawLayer, "rect", { x: 156, y: 340, width: 340, height: 22, rx: 11, fill: "var(--surface-low)", stroke: "var(--line)" });
      ctx.shape(drawLayer, "rect", { x: 156, y: 340, width: barW, height: 22, rx: 11, fill: "var(--geo-svg-green)" });
      ctx.shape(
        drawLayer,
        "text",
        { x: 146, y: 355, "text-anchor": "end", "font-size": 12, "font-weight": 800, fill: "var(--ink)" },
        "Locked Area",
      );
      ctx.shape(
        drawLayer,
        "text",
        { x: 506, y: 355, "font-size": 12.5, "font-weight": 800, fill: "var(--geo-svg-green)" },
        `${area.toFixed(2)} sq u`,
      );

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

  // 15. 7-12: Pizza-Wedge Area A = πr²
  function mountPiPizzaWedges(ctx) {
    const svg = ctx.svg("Unfold pizza wedges into an interlocking rectangle of width πr and height r", "0 0 640 400");
    ctx.stage.append(svg);

    const drawLayer = ctx.shape(svg, "g", {});
    const handlesLayer = ctx.shape(svg, "g", {});

    let N = 12;
    let unfold = 0;
    let animId = 0;
    const R = 88;
    const cx = 320;
    const cy = 178;

    function stopAnim() {
      if (animId) cancelAnimationFrame(animId);
      animId = 0;
    }
    ctx.onCleanup(stopAnim);

    const hUnfold = ctx.handle(handlesLayer, 130, 362, {
      color: "#d97706",
      r: 13,
      label: "⇄",
      pulse: true,
      attrs: { "aria-label": "Unfold pizza wedges into rectangle" },
      onDrag: (px) => {
        stopAnim();
        unfold = clamp((px - 130) / 380, 0, 1);
        render();
      },
    });

    function render() {
      drawLayer.replaceChildren();
      const dTheta = (2 * Math.PI) / N;
      const halfAngle = dTheta / 2;
      const xEdge = R * Math.cos(halfAngle);
      const yEdge = R * Math.sin(halfAngle);
      const wChord = 2 * yEdge;
      const H = xEdge;
      const halfN = N / 2;
      const totalSpan = (halfN + 0.5) * wChord;
      const startX = cx - totalSpan / 2;

      const wedgeD = `M 0 0 L ${xEdge.toFixed(2)} ${(-yEdge).toFixed(2)} A ${R} ${R} 0 0 1 ${xEdge.toFixed(2)} ${yEdge.toFixed(2)} Z`;
      const crustD = `M ${xEdge.toFixed(2)} ${(-yEdge).toFixed(2)} A ${R} ${R} 0 0 1 ${xEdge.toFixed(2)} ${yEdge.toFixed(2)}`;

      for (let k = 0; k < N; k++) {
        const a0 = -Math.PI / 2 + (k + 0.5) * dTheta;
        const isEven = k % 2 === 0;
        const j = Math.floor(k / 2);
        const a1 = isEven ? -Math.PI / 2 : Math.PI / 2;
        const tx1 = isEven ? startX + (j + 0.5) * wChord : startX + (j + 1) * wChord;
        const ty1 = isEven ? cy + H / 2 : cy - H / 2;

        const da = ((a1 - a0 + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
        const angDeg = ((a0 + da * unfold) * 180) / Math.PI;
        const tx = cx + (tx1 - cx) * unfold;
        const ty = cy + (ty1 - cy) * unfold;

        const g = ctx.shape(drawLayer, "g", {
          transform: `translate(${tx.toFixed(2)} ${ty.toFixed(2)}) rotate(${angDeg.toFixed(2)})`,
        });
        ctx.shape(g, "path", {
          d: wedgeD,
          fill: isEven ? "var(--geo-svg-pizza-a)" : "var(--geo-svg-pizza-b)",
          stroke: "var(--geo-svg-pizza-crust)",
          "stroke-width": N >= 24 ? 1.1 : 1.7,
          "stroke-linejoin": "round",
        });
        ctx.shape(g, "path", {
          d: crustD,
          fill: "none",
          stroke: "var(--geo-svg-amber)",
          "stroke-width": 4.2,
          "stroke-linecap": "round",
        });
      }

      // Bounding rectangle guide when nearly unfolded
      if (unfold > 0.78) {
        const rectW = halfN * wChord;
        const alpha = clamp((unfold - 0.78) / 0.22, 0, 1);
        ctx.shape(drawLayer, "rect", {
          x: startX + 0.25 * wChord,
          y: cy - H / 2,
          width: rectW,
          height: H,
          fill: "none",
          stroke: "var(--geo-svg-green)",
          "stroke-width": 2.4,
          "stroke-dasharray": "6 4",
          opacity: alpha,
        });
        ctx.shape(
          drawLayer,
          "text",
          {
            x: cx,
            y: cy - H / 2 - 18,
            "text-anchor": "middle",
            "font-size": 14,
            "font-weight": 800,
            fill: "var(--geo-svg-green)",
            opacity: alpha,
          },
          `Width ≈ πr (${(halfN * 2 * Math.sin(Math.PI / N)).toFixed(3)} r)`,
        );
        ctx.shape(
          drawLayer,
          "text",
          {
            x: Math.min(596, startX + totalSpan + 16),
            y: cy + 5,
            "text-anchor": "start",
            "font-size": 14,
            "font-weight": 800,
            fill: "var(--geo-svg-blue)",
            opacity: alpha,
          },
          "h ≈ r",
        );
      }

      // Unfold track
      ctx.shape(drawLayer, "line", { x1: 130, y1: 362, x2: 510, y2: 362, stroke: "var(--line-strong)", "stroke-width": 6, "stroke-linecap": "round" });
      ctx.shape(drawLayer, "line", { x1: 130, y1: 362, x2: 130 + unfold * 380, y2: 362, stroke: "var(--geo-svg-amber)", "stroke-width": 6, "stroke-linecap": "round" });
      ctx.shape(drawLayer, "text", { x: 116, y: 366, "text-anchor": "end", "font-size": 12, "font-weight": 800, fill: "var(--muted)" }, "Circle");
      ctx.shape(drawLayer, "text", { x: 524, y: 366, "font-size": 12, "font-weight": 800, fill: "var(--geo-svg-green)" }, "πr × r");
      moveHandle(hUnfold, 130 + unfold * 380, 362);

      const polyAreaOverR2 = 0.5 * N * Math.sin((2 * Math.PI) / N);
      const widthOverR = N * Math.sin(Math.PI / N);
      const heightOverR = Math.cos(Math.PI / N);

      ctx.status(
        unfold > 0.95
          ? `🌟 ${N} wedges interlock into a (${widthOverR.toFixed(3)}r) × (${heightOverR.toFixed(3)}r) shape → Area → πr²!`
          : "Drag ⇄ to split and interlock the pizza wedges into a near-rectangle!",
        unfold > 0.95 ? "good" : "",
      );

      addReadout(ctx, [
        ["Wedges (N)", String(N)],
        ["Width (≈ πr)", `${widthOverR.toFixed(4)} r`],
        ["Height (≈ r)", `${heightOverR.toFixed(4)} r`],
        ["Area (→ πr²)", `${polyAreaOverR2.toFixed(4)} r²`, N >= 24 ? "var(--success)" : undefined],
      ]);
    }

    ctrlRow(ctx, [
      ctx.chipGroup(
        [4, 8, 12, 16, 24, 32].map((nVal) => ({ value: nVal, label: `${nVal}` })),
        N,
        (v) => {
          N = Number(v);
          render();
        },
      ),
    ]);
    ctrlRow(ctx, [
      ctx.btn("▶ Unfold", () => {
        stopAnim();
        unfold = 0;
        const t0 = performance.now();
        const step = (now) => {
          unfold = clamp((now - t0) / 1400, 0, 1);
          render();
          if (unfold < 1) animId = requestAnimationFrame(step);
          else {
            animId = 0;
            ctx.sfx.win();
          }
        };
        animId = requestAnimationFrame(step);
      }, { className: "geo-btn-amber" }),
      ctx.btn("↺ Circle", () => {
        stopAnim();
        unfold = 0;
        ctx.sfx.whoosh();
        render();
      }),
    ]);

    render();
  }

  // 16. 7-12: Similar Triangles & Shadow Height
  function mountSimilarTrianglesShadow(ctx) {
    const svg = ctx.svg("Match shadow ratios of a redwood tree and a hiker using similar triangles", "0 0 640 400");
    ctx.stage.append(svg);

    const drawLayer = ctx.shape(svg, "g", {});
    const handlesLayer = ctx.shape(svg, "g", {});

    const yG = 324;
    const xTree = 154;
    const pxPerM = 13;

    let treeH = 14;
    let hikerH = 2.0;
    let sunDeg = 42;
    let hikerX = 382;
    let mysteryH = false;

    const hSun = ctx.handle(handlesLayer, 90, 90, {
      color: "#d97706",
      r: 14,
      label: "☀",
      pulse: true,
      attrs: { "aria-label": "Drag sun angle" },
      onDrag: (px, py) => {
        const yTop = yG - treeH * pxPerM;
        const dx = Math.max(12, xTree - px);
        const dy = Math.max(8, yTop - py);
        sunDeg = clamp((Math.atan2(dy, dx) * 180) / Math.PI, 28, 68);
        render();
      },
    });

    const hHiker = ctx.handle(handlesLayer, hikerX, yG - hikerH * pxPerM, {
      color: "#0284c7",
      r: 12,
      label: "🥾",
      attrs: { "aria-label": "Drag hiker along the ground" },
      onDrag: (px) => {
        hikerX = clamp(px, 210, 515);
        render();
      },
    });

    function render() {
      drawLayer.replaceChildren();
      const rad = (sunDeg * Math.PI) / 180;
      const tanA = Math.max(0.45, Math.tan(rad));
      const treePx = treeH * pxPerM;
      const hikerPx = hikerH * pxPerM;
      const yTreeTop = yG - treePx;
      const yHikerTop = yG - hikerPx;

      const sTreeM = treeH / tanA;
      const sHikerM = hikerH / tanA;
      const xTreeTip = xTree + sTreeM * pxPerM;
      const xHikerTip = hikerX + sHikerM * pxPerM;

      // Ground
      ctx.shape(drawLayer, "rect", { x: 24, y: yG, width: 592, height: 52, rx: 12, fill: "var(--surface-low)", stroke: "var(--line)" });
      ctx.shape(drawLayer, "line", { x1: 24, y1: yG, x2: 616, y2: yG, stroke: "var(--ink)", "stroke-width": 2.5 });

      // Big right triangle (Tree + Shadow)
      ctx.shape(drawLayer, "polygon", {
        points: `${xTree},${yG} ${xTree},${yTreeTop} ${xTreeTip.toFixed(1)},${yG}`,
        fill: "var(--geo-svg-green-fill)",
        "fill-opacity": 0.65,
        stroke: "var(--geo-svg-green)",
        "stroke-width": 2.2,
      });

      // Small right triangle (Hiker + Shadow)
      ctx.shape(drawLayer, "polygon", {
        points: `${hikerX},${yG} ${hikerX},${yHikerTop} ${xHikerTip.toFixed(1)},${yG}`,
        fill: "var(--geo-svg-blue-fill)",
        "fill-opacity": 0.78,
        stroke: "var(--geo-svg-blue)",
        "stroke-width": 2.2,
      });

      // Sun rays
      const sunX = clamp(xTree - 74 * Math.cos(rad), 44, xTree - 20);
      const sunY = clamp(yTreeTop - 74 * Math.sin(rad), 38, yTreeTop - 16);
      ctx.shape(drawLayer, "line", {
        x1: sunX,
        y1: sunY,
        x2: xTreeTip,
        y2: yG,
        stroke: "var(--geo-svg-amber)",
        "stroke-width": 2.2,
        "stroke-dasharray": "6 4",
      });
      ctx.shape(drawLayer, "line", {
        x1: hikerX - 48 * Math.cos(rad),
        y1: yHikerTop - 48 * Math.sin(rad),
        x2: xHikerTip,
        y2: yG,
        stroke: "var(--geo-svg-amber)",
        "stroke-width": 2,
        "stroke-dasharray": "5 4",
      });

      // Redwood tree graphic
      ctx.shape(drawLayer, "rect", { x: xTree - 7, y: yTreeTop + 28, width: 14, height: treePx - 28, rx: 4, fill: "var(--geo-svg-trunk)" });
      ctx.shape(drawLayer, "polygon", {
        points: `${xTree},${yTreeTop} ${xTree - 34},${yTreeTop + 72} ${xTree + 34},${yTreeTop + 72}`,
        fill: "var(--geo-svg-foliage-a)",
      });
      ctx.shape(drawLayer, "polygon", {
        points: `${xTree},${yTreeTop + 42} ${xTree - 42},${yTreeTop + 114} ${xTree + 42},${yTreeTop + 114}`,
        fill: "var(--geo-svg-foliage-b)",
      });

      // Hiker figure
      ctx.shape(drawLayer, "line", { x1: hikerX, y1: yG, x2: hikerX, y2: yHikerTop + 8, stroke: "var(--geo-svg-blue)", "stroke-width": 5, "stroke-linecap": "round" });
      ctx.shape(drawLayer, "circle", { cx: hikerX, cy: yHikerTop + 5, r: 6, fill: "var(--geo-svg-blue)" });

      // Shadows along ground
      ctx.shape(drawLayer, "line", { x1: xTree, y1: yG + 4, x2: xTreeTip, y2: yG + 4, stroke: "var(--geo-svg-green)", "stroke-width": 5, "stroke-linecap": "round" });
      ctx.shape(drawLayer, "line", { x1: hikerX, y1: yG + 10, x2: xHikerTip, y2: yG + 10, stroke: "var(--geo-svg-blue)", "stroke-width": 5, "stroke-linecap": "round" });

      // Matching angle arcs at both shadow tips
      ctx.shape(drawLayer, "path", {
        d: `M ${(xTreeTip - 24).toFixed(1)} ${yG} A 24 24 0 0 1 ${(xTreeTip - 24 * Math.cos(rad)).toFixed(1)} ${(yG - 24 * Math.sin(rad)).toFixed(1)}`,
        fill: "none",
        stroke: "var(--geo-svg-amber)",
        "stroke-width": 2.4,
      });
      ctx.shape(drawLayer, "path", {
        d: `M ${(xHikerTip - 18).toFixed(1)} ${yG} A 18 18 0 0 1 ${(xHikerTip - 18 * Math.cos(rad)).toFixed(1)} ${(yG - 18 * Math.sin(rad)).toFixed(1)}`,
        fill: "none",
        stroke: "var(--geo-svg-amber)",
        "stroke-width": 2.4,
      });

      // Dimension labels
      ctx.shape(
        drawLayer,
        "text",
        { x: xTree - 16, y: (yG + yTreeTop) / 2, "text-anchor": "end", "font-size": 13, "font-weight": 800, fill: "var(--geo-svg-green)" },
        mysteryH ? "H = ?" : `H = ${treeH}m`,
      );
      ctx.shape(
        drawLayer,
        "text",
        { x: (xTree + xTreeTip) / 2, y: yG + 24, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--geo-svg-green)" },
        `S = ${sTreeM.toFixed(1)}m`,
      );
      ctx.shape(
        drawLayer,
        "text",
        { x: hikerX + 12, y: yHikerTop - 6, "font-size": 12, "font-weight": 800, fill: "var(--geo-svg-blue)" },
        `h = ${hikerH.toFixed(1)}m`,
      );
      ctx.shape(
        drawLayer,
        "text",
        { x: (hikerX + xHikerTip) / 2, y: yG + 38, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--geo-svg-blue)" },
        `s = ${sHikerM.toFixed(2)}m`,
      );

      moveHandle(hSun, sunX, sunY);
      moveHandle(hHiker, hikerX, yHikerTop - 16);

      ctx.status(
        `Matching sun angle θ = ${sunDeg.toFixed(0)}° locks H/S = h/s = ${tanA.toFixed(2)} everywhere!`,
        "good",
      );

      addReadout(ctx, [
        ["Hiker (h / s)", `${hikerH.toFixed(1)} / ${sHikerM.toFixed(2)} = ${tanA.toFixed(2)}`],
        ["Tree Shadow S", `${sTreeM.toFixed(2)} m`],
        ["Scale (S / s)", `${(sTreeM / sHikerM).toFixed(2)}×`],
        ["Tree Height H", mysteryH ? "? (h·S/s)" : `${treeH.toFixed(1)} m`, "var(--success)"],
      ]);
    }

    let mysteryBtn = null;
    const treeChips = ctx.chipGroup(
      [10, 14, 16].map((hVal) => ({ value: hVal, label: `H ${hVal}m` })),
      treeH,
      (v) => {
        treeH = Number(v);
        if (mysteryH) {
          mysteryH = false;
          if (mysteryBtn) {
            mysteryBtn.setAttribute("aria-pressed", "false");
            mysteryBtn.textContent = "❓ Mystery H";
          }
        }
        render();
      },
    );
    ctrlRow(ctx, [treeChips]);
    ctrlRow(ctx, [
      ctx.chipGroup(
        [1.5, 2.0, 2.5].map((hVal) => ({ value: hVal, label: `h ${hVal}m` })),
        hikerH,
        (v) => {
          hikerH = Number(v);
          render();
        },
      ),
    ]);
    mysteryBtn = ctx.btn("❓ Mystery H", (e) => {
      mysteryH = !mysteryH;
      e.currentTarget.setAttribute("aria-pressed", String(mysteryH));
      e.currentTarget.textContent = mysteryH ? "👁 Reveal H" : "❓ Mystery H";
      treeChips.setValue(mysteryH ? "__hidden__" : treeH);
      ctx.sfx.pop();
      render();
    }, { pressed: mysteryH, className: "geo-btn-amber" });
    ctrlRow(ctx, [mysteryBtn]);

    render();
  }

  // 17. HS: Archimedes Polygon Squeeze
  function mountArchimedesPiSqueeze(ctx) {
    const svg = ctx.svg("Archimedes inscribed and circumscribed polygons pinching π", "0 0 640 400");
    ctx.stage.append(svg);

    const defs = ctx.shape(svg, "defs", {});
    const lensClip = ctx.shape(defs, "clipPath", { id: "arch-lens-clip" });
    ctx.shape(lensClip, "circle", { cx: 496, cy: 142, r: 88 });

    const drawLayer = ctx.shape(svg, "g", {});
    const handlesLayer = ctx.shape(svg, "g", {});

    const sideCounts = [6, 12, 24, 48, 96];
    let n = 6;
    let showLens = true;
    let lensAngle = -Math.PI / 4;

    const cxCircle = () => (showLens ? 202 : 320);
    const cyCircle = () => (showLens ? 198 : 178);
    const R = 136;

    const hLens = ctx.handle(handlesLayer, 298, 102, {
      color: "#6d28d9",
      r: 12,
      label: "🔍",
      pulse: true,
      attrs: { "aria-label": "Move rim zoom lens around circle" },
      onDrag: (px, py) => {
        lensAngle = Math.atan2(py - cyCircle(), px - cxCircle());
        render();
      },
    });

    function polyPoints(sides, rad, cx, cy, offset = 0) {
      return Array.from({ length: sides }, (_, i) => {
        const a = offset + (i * 2 * Math.PI) / sides;
        return `${(cx + rad * Math.cos(a)).toFixed(2)},${(cy + rad * Math.sin(a)).toFixed(2)}`;
      }).join(" ");
    }

    function render() {
      drawLayer.replaceChildren();
      const cx = cxCircle();
      const cy = cyCircle();
      const rOut = R / Math.cos(Math.PI / n);
      const pIn = n * Math.sin(Math.PI / n);
      const pOut = n * Math.tan(Math.PI / n);

      // Circumscribed polygon (amber)
      ctx.shape(drawLayer, "polygon", {
        points: polyPoints(n, rOut, cx, cy, Math.PI / n),
        fill: "var(--geo-svg-amber-fill)",
        "fill-opacity": 0.52,
        stroke: "var(--geo-svg-amber)",
        "stroke-width": 2.4,
      });

      // Unit-diameter circle (sky)
      ctx.shape(drawLayer, "circle", {
        cx,
        cy,
        r: R,
        fill: "var(--geo-svg-blue-fill)",
        "fill-opacity": 0.45,
        stroke: "var(--geo-svg-blue)",
        "stroke-width": 3,
      });

      // Inscribed polygon (mint)
      ctx.shape(drawLayer, "polygon", {
        points: polyPoints(n, R, cx, cy, 0),
        fill: "var(--geo-svg-green-fill)",
        "fill-opacity": 0.68,
        stroke: "var(--geo-svg-green)",
        "stroke-width": 2.4,
      });

      // Diameter line d = 1
      ctx.shape(drawLayer, "line", {
        x1: cx - R,
        y1: cy,
        x2: cx + R,
        y2: cy,
        stroke: "var(--ink)",
        "stroke-width": 1.6,
        "stroke-dasharray": "5 4",
      });
      ctx.shape(
        drawLayer,
        "text",
        { x: cx, y: cy - 8, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--ink)" },
        "d = 1",
      );

      // Rim focus handle
      const hx = cx + R * Math.cos(lensAngle);
      const hy = cy + R * Math.sin(lensAngle);
      moveHandle(hLens, hx, hy);
      hLens.style.display = showLens ? "" : "none";

      if (showLens) {
        const lx = 496;
        const ly = 142;
        const lr = 88;
        ctx.shape(drawLayer, "line", { x1: hx, y1: hy, x2: lx - lr + 14, y2: ly - 24, stroke: "var(--geo-svg-violet)", "stroke-width": 1.5, "stroke-dasharray": "4 4", opacity: 0.65 });
        ctx.shape(drawLayer, "line", { x1: hx, y1: hy, x2: lx - lr + 14, y2: ly + 24, stroke: "var(--geo-svg-violet)", "stroke-width": 1.5, "stroke-dasharray": "4 4", opacity: 0.65 });

        ctx.shape(drawLayer, "circle", { cx: lx, cy: ly, r: lr, fill: "var(--surface-lowest)", stroke: "var(--geo-svg-violet)", "stroke-width": 3 });
        const lensG = ctx.shape(drawLayer, "g", { "clip-path": "url(#arch-lens-clip)" });
        const zoom = n <= 6 ? 2.8 : n <= 12 ? 5.2 : n <= 24 ? 11 : n <= 48 ? 24 : 52;
        const tX = lx - hx * zoom;
        const tY = ly - hy * zoom;
        const zoomed = ctx.shape(lensG, "g", { transform: `translate(${tX.toFixed(1)} ${tY.toFixed(1)}) scale(${zoom})` });
        ctx.shape(zoomed, "polygon", {
          points: polyPoints(n, rOut, cx, cy, Math.PI / n),
          fill: "var(--geo-svg-amber-fill)",
          "fill-opacity": 0.52,
          stroke: "var(--geo-svg-amber)",
          "stroke-width": 3 / zoom,
        });
        ctx.shape(zoomed, "circle", {
          cx,
          cy,
          r: R,
          fill: "none",
          stroke: "var(--geo-svg-blue)",
          "stroke-width": 3.2 / zoom,
        });
        ctx.shape(zoomed, "polygon", {
          points: polyPoints(n, R, cx, cy, 0),
          fill: "var(--geo-svg-green-fill)",
          "fill-opacity": 0.6,
          stroke: "var(--geo-svg-green)",
          "stroke-width": 3 / zoom,
        });
        ctx.shape(
          drawLayer,
          "text",
          { x: lx, y: ly + lr + 20, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--geo-svg-violet)" },
          `Rim Zoom (${zoom.toFixed(0)}×)`,
        );
      }

      // Pinch number line (3.00 to 3.50)
      const px0 = showLens ? 388 : 130;
      const pw = showLens ? 216 : 380;
      const py = showLens ? 318 : 356;
      const mapVal = (v) => px0 + clamp((v - 2.98) / 0.52, 0, 1) * pw;

      ctx.shape(drawLayer, "line", { x1: px0, y1: py, x2: px0 + pw, y2: py, stroke: "var(--line-strong)", "stroke-width": 4, "stroke-linecap": "round" });
      const xPi = mapVal(Math.PI);
      const xIn = mapVal(pIn);
      const xOut = mapVal(pOut);
      ctx.shape(drawLayer, "line", { x1: xIn, y1: py, x2: xOut, y2: py, stroke: "var(--geo-svg-violet)", "stroke-width": 7, "stroke-linecap": "round", opacity: 0.4 });
      ctx.shape(drawLayer, "line", { x1: xPi, y1: py - 16, x2: xPi, y2: py + 16, stroke: "var(--geo-svg-blue)", "stroke-width": 2.4, "stroke-dasharray": "3 2" });
      ctx.shape(drawLayer, "circle", { cx: xIn, cy: py, r: 6.5, fill: "var(--geo-svg-green)" });
      ctx.shape(drawLayer, "circle", { cx: xOut, cy: py, r: 6.5, fill: "var(--geo-svg-amber)" });
      ctx.shape(drawLayer, "text", { x: xPi, y: py - 21, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--geo-svg-blue)" }, "π");
      ctx.shape(drawLayer, "text", { x: px0, y: py + 24, "font-size": 11.5, "font-weight": 800, fill: "var(--geo-svg-green)" }, `${pIn.toFixed(4)}`);
      ctx.shape(drawLayer, "text", { x: px0 + pw, y: py + 24, "text-anchor": "end", "font-size": 11.5, "font-weight": 800, fill: "var(--geo-svg-amber)" }, `${pOut.toFixed(4)}`);

      ctx.status(
        n === 96
          ? `🌟 Archimedes' 96-gon pinch: ${pIn.toFixed(4)} < π < ${pOut.toFixed(4)} (gap ${(pOut - pIn).toFixed(4)})!`
          : `At n = ${n}, polygons trap π between ${pIn.toFixed(4)} and ${pOut.toFixed(4)}.`,
        n === 96 ? "good" : "",
      );

      addReadout(ctx, [
        ["Polygon Sides (n)", `${n}-gon`],
        ["Inscribed (n·sin π/n)", pIn.toFixed(5), "var(--success)"],
        ["Circumscribed (n·tan π/n)", pOut.toFixed(5)],
        ["Pinch Width", (pOut - pIn).toFixed(5)],
      ]);
    }

    const sideChips = ctx.chipGroup(
      sideCounts.map((s) => ({ value: s, label: `${s}` })),
      n,
      (v) => {
        n = Number(v);
        render();
      },
    );
    ctrlRow(ctx, [sideChips]);
    ctrlRow(ctx, [
      ctx.btn("÷2 Halve", () => {
        const i = sideCounts.indexOf(n);
        if (i > 0) {
          n = sideCounts[i - 1];
          sideChips.setValue(n);
          ctx.sfx.pop();
          render();
        }
      }, { className: "geo-btn-sky" }),
      ctx.btn("×2 Double", () => {
        const i = sideCounts.indexOf(n);
        if (i < sideCounts.length - 1) {
          n = sideCounts[i + 1];
          sideChips.setValue(n);
          ctx.sfx[n === 96 ? "win" : "pop"]();
          render();
        }
      }, { className: "geo-btn-mint" }),
    ]);
    ctrlRow(ctx, [
      ctx.btn("🔍 Rim Zoom Lens", (e) => {
        showLens = !showLens;
        e.currentTarget.setAttribute("aria-pressed", String(showLens));
        ctx.sfx.pop();
        render();
      }, { pressed: showLens, className: "geo-btn-violet" }),
    ]);

    render();
  }

  // 18. UG: Triangle Centers & Euler Line
  function mountTriangleCentersEuler(ctx) {
    const svg = ctx.svg("Triangle centers I, O, G, H and the Euler line", "0 0 640 400");
    ctx.stage.append(svg);

    const defs = ctx.shape(svg, "defs", {});
    const stageClip = ctx.shape(defs, "clipPath", { id: "tri-euler-clip" });
    ctx.shape(stageClip, "rect", { x: 8, y: 8, width: 624, height: 384, rx: 12 });

    const drawLayer = ctx.shape(svg, "g", { "clip-path": "url(#tri-euler-clip)" });
    const overlayLayer = ctx.shape(svg, "g", {});
    const handlesLayer = ctx.shape(svg, "g", {});

    let A = [164, 304];
    let B = [488, 304];
    let C = [264, 92];

    let showI = true;
    let showO = true;
    let showG = true;
    let showH = true;
    let showEuler = true;

    const hVerts = [A, B, C].map((pt, i) =>
      ctx.handle(handlesLayer, pt[0], pt[1], {
        color: "#0f6e56",
        r: 12,
        label: ["A", "B", "C"][i],
        pulse: i === 2,
        attrs: { "aria-label": `Vertex ${["A", "B", "C"][i]}` },
        onDrag: (px, py) => {
          const clamped = [clamp(px, 44, 596), clamp(py, 40, 360)];
          if (i === 0) A = clamped;
          else if (i === 1) B = clamped;
          else C = clamped;
          render();
        },
      }),
    );

    const inBounds = ([x, y]) =>
      Number.isFinite(x) && Number.isFinite(y) && x >= 18 && x <= 622 && y >= 18 && y <= 382;

    function drawCenterMarkers(parent, items) {
      const candidates = [
        [14, -12],
        [-16, -12],
        [14, 18],
        [-16, 18],
        [0, -18],
        [0, 22],
        [20, 4],
        [-20, 4],
      ];
      const placed = [];
      for (const { pt, color } of items) {
        ctx.shape(parent, "circle", {
          cx: pt[0],
          cy: pt[1],
          r: 6.5,
          fill: color,
          stroke: "var(--surface-lowest)",
          "stroke-width": 2,
        });
      }
      for (const { pt, color, label } of items) {
        let bestPos = [clamp(pt[0] + 14, 22, 616), clamp(pt[1] - 12, 22, 384)];
        let bestScore = -1;
        for (const [dx, dy] of candidates) {
          const lx = clamp(pt[0] + dx, 22, 616);
          const ly = clamp(pt[1] + dy, 22, 384);
          let minDist = Infinity;
          for (const prev of placed) {
            minDist = Math.min(minDist, Math.hypot(lx - prev[0], ly - prev[1]));
          }
          for (const v of [A, B, C]) {
            minDist = Math.min(minDist, Math.hypot(lx - v[0], ly - v[1]) * 0.85);
          }
          if (minDist >= 24) {
            bestPos = [lx, ly];
            bestScore = minDist;
            break;
          }
          if (minDist > bestScore) {
            bestScore = minDist;
            bestPos = [lx, ly];
          }
        }
        placed.push(bestPos);
        ctx.shape(
          parent,
          "text",
          {
            x: bestPos[0],
            y: bestPos[1],
            "text-anchor": "middle",
            "font-size": 13,
            "font-weight": 800,
            fill: color,
          },
          label,
        );
      }
    }

    function render() {
      drawLayer.replaceChildren();
      overlayLayer.replaceChildren();

      const a = Math.hypot(B[0] - C[0], B[1] - C[1]);
      const b = Math.hypot(A[0] - C[0], A[1] - C[1]);
      const c = Math.hypot(A[0] - B[0], A[1] - B[1]);
      const perim = a + b + c;

      const det2 = (B[0] - A[0]) * (C[1] - A[1]) - (B[1] - A[1]) * (C[0] - A[0]);
      const area = Math.abs(det2) / 2;
      const EPS_AREA = 140;
      const collinear = area < EPS_AREA || perim < 1;

      ctx.shape(drawLayer, "polygon", {
        points: `${A[0]},${A[1]} ${B[0]},${B[1]} ${C[0]},${C[1]}`,
        fill: collinear ? "var(--geo-svg-collinear-fill)" : "var(--geo-svg-cream-fill)",
        "fill-opacity": 0.72,
        stroke: "var(--geo-svg-green)",
        "stroke-width": 3,
        "stroke-linejoin": "round",
      });

      const G = [(A[0] + B[0] + C[0]) / 3, (A[1] + B[1] + C[1]) / 3];

      let I = null;
      let rIn = 0;
      let O = null;
      let R = Infinity;
      let H = null;
      const visibleCenters = [];

      if (!collinear) {
        I = [
          (a * A[0] + b * B[0] + c * C[0]) / perim,
          (a * A[1] + b * B[1] + c * C[1]) / perim,
        ];
        rIn = (2 * area) / perim;

        const D = 2 * (A[0] * (B[1] - C[1]) + B[0] * (C[1] - A[1]) + C[0] * (A[1] - B[1]));
        const a2 = A[0] * A[0] + A[1] * A[1];
        const b2 = B[0] * B[0] + B[1] * B[1];
        const c2 = C[0] * C[0] + C[1] * C[1];
        const Ox = (a2 * (B[1] - C[1]) + b2 * (C[1] - A[1]) + c2 * (A[1] - B[1])) / D;
        const Oy = (a2 * (C[0] - B[0]) + b2 * (A[0] - C[0]) + c2 * (B[0] - A[0])) / D;
        O = [Ox, Oy];
        R = Math.hypot(Ox - A[0], Oy - A[1]);
        H = [A[0] + B[0] + C[0] - 2 * Ox, A[1] + B[1] + C[1] - 2 * Oy];

        if (showO && Number.isFinite(R) && R < 3500) {
          ctx.shape(drawLayer, "circle", {
            cx: Ox,
            cy: Oy,
            r: R,
            fill: "none",
            stroke: "var(--geo-svg-blue)",
            "stroke-width": 2,
            "stroke-dasharray": "6 4",
            opacity: 0.72,
          });
        }
        if (showI && Number.isFinite(rIn) && rIn > 1) {
          ctx.shape(drawLayer, "circle", {
            cx: I[0],
            cy: I[1],
            r: rIn,
            fill: "var(--geo-svg-green-fill)",
            "fill-opacity": 0.45,
            stroke: "var(--geo-svg-green)",
            "stroke-width": 2,
          });
        }
        if (showG) {
          const mBC = [(B[0] + C[0]) / 2, (B[1] + C[1]) / 2];
          const mAC = [(A[0] + C[0]) / 2, (A[1] + C[1]) / 2];
          const mAB = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2];
          for (const [v, m] of [[A, mBC], [B, mAC], [C, mAB]]) {
            ctx.shape(drawLayer, "line", { x1: v[0], y1: v[1], x2: m[0], y2: m[1], stroke: "var(--geo-svg-amber)", "stroke-width": 1.6, "stroke-dasharray": "4 4", opacity: 0.7 });
          }
        }
        if (showH) {
          const foot = (P, P1, P2) => {
            const dx = P2[0] - P1[0];
            const dy = P2[1] - P1[1];
            const len2 = dx * dx + dy * dy || 1;
            const u = ((P[0] - P1[0]) * dx + (P[1] - P1[1]) * dy) / len2;
            return [P1[0] + u * dx, P1[1] + u * dy];
          };
          for (const [v, p1, p2] of [[A, B, C], [B, A, C], [C, A, B]]) {
            const f = foot(v, p1, p2);
            ctx.shape(drawLayer, "line", { x1: v[0], y1: v[1], x2: f[0], y2: f[1], stroke: "var(--geo-svg-violet)", "stroke-width": 1.6, "stroke-dasharray": "3 3", opacity: 0.68 });
          }
        }

        const distOH = Math.hypot(H[0] - O[0], H[1] - O[1]);
        if (showEuler && distOH > 1.5 && Number.isFinite(distOH)) {
          const ux = (H[0] - O[0]) / distOH;
          const uy = (H[1] - O[1]) / distOH;
          ctx.shape(drawLayer, "line", {
            x1: O[0] - ux * 900,
            y1: O[1] - uy * 900,
            x2: O[0] + ux * 900,
            y2: O[1] + uy * 900,
            stroke: "#dc5434",
            "stroke-width": 3,
            opacity: 0.85,
          });
        }

        if (showO && inBounds(O)) visibleCenters.push({ pt: O, color: "var(--geo-svg-blue)", label: "O" });
        if (showI && inBounds(I)) visibleCenters.push({ pt: I, color: "var(--geo-svg-green)", label: "I" });
        if (showH && inBounds(H)) visibleCenters.push({ pt: H, color: "var(--geo-svg-violet)", label: "H" });
      }

      if (showG && inBounds(G)) visibleCenters.push({ pt: G, color: "var(--geo-svg-amber)", label: "G" });
      drawCenterMarkers(overlayLayer, visibleCenters);

      moveHandle(hVerts[0], A[0], A[1]);
      moveHandle(hVerts[1], B[0], B[1]);
      moveHandle(hVerts[2], C[0], C[1]);

      if (collinear) {
        ctx.status("⚠️ Collinear vertices (area ≈ 0) — O and H fly to ∞! Drag a corner off the line.", "warn");
        addReadout(ctx, [
          ["Triangle Area", `${area.toFixed(0)} px² (Flat)`],
          ["Circumradius R", "∞ (Collinear)"],
          ["Euler Ratio HG:GO", "Undefined (Collinear)"],
        ]);
      } else {
        const og = Math.hypot(G[0] - O[0], G[1] - O[1]);
        const gh = Math.hypot(H[0] - G[0], H[1] - G[1]);
        const isEqui = og < 1.2;
        ctx.status(
          isEqui
            ? "🌟 Equilateral symmetry: O = G = H = I all meet at one point!"
            : "Notice O, G, and H always line up on the coral Euler line with HG = 2·GO!",
          "good",
        );
        addReadout(ctx, [
          ["Inradius / Circumradius", `${rIn.toFixed(1)} / ${R.toFixed(1)}`],
          ["Euler Ratio HG : GO", isEqui ? "0 : 0 (Coincident)" : `${(gh / og).toFixed(2)} : 1`],
          ["Off-screen Centers", `${!inBounds(O) || !inBounds(H) ? "Clipped cleanly" : "All in view"}`],
        ]);
      }
    }

    ctrlRow(ctx, [
      ctx.btn("I Incircle", (e) => {
        showI = !showI;
        e.currentTarget.setAttribute("aria-pressed", String(showI));
        ctx.sfx.pop();
        render();
      }, { pressed: showI, className: "geo-btn-mint" }),
      ctx.btn("O Circum", (e) => {
        showO = !showO;
        e.currentTarget.setAttribute("aria-pressed", String(showO));
        ctx.sfx.pop();
        render();
      }, { pressed: showO, className: "geo-btn-sky" }),
      ctx.btn("G Centroid", (e) => {
        showG = !showG;
        e.currentTarget.setAttribute("aria-pressed", String(showG));
        ctx.sfx.pop();
        render();
      }, { pressed: showG, className: "geo-btn-amber" }),
      ctx.btn("H Ortho", (e) => {
        showH = !showH;
        e.currentTarget.setAttribute("aria-pressed", String(showH));
        ctx.sfx.pop();
        render();
      }, { pressed: showH, className: "geo-btn-violet" }),
      ctx.btn("Euler Line", (e) => {
        showEuler = !showEuler;
        e.currentTarget.setAttribute("aria-pressed", String(showEuler));
        ctx.sfx.pop();
        render();
      }, { pressed: showEuler }),
    ]);
    ctrlRow(ctx, [
      ctx.btn("Acute", () => {
        A = [164, 304];
        B = [488, 304];
        C = [264, 92];
        ctx.sfx.pop();
        render();
      }),
      ctx.btn("Right", () => {
        A = [170, 304];
        B = [470, 304];
        C = [170, 108];
        ctx.sfx.pop();
        render();
      }),
      ctx.btn("Obtuse", () => {
        A = [210, 304];
        B = [490, 304];
        C = [125, 134];
        ctx.sfx.pop();
        render();
      }),
    ]);

    render();
  }

  // 19. MS: Monte Carlo π Dartboard
  function mountMonteCarloPi(ctx) {
    const svg = ctx.svg("Toss darts at a unit square and quarter circle to estimate π", "0 0 640 400");
    ctx.stage.append(svg);

    const bx = 42;
    const by = 44;
    const bSize = 258;
    const pxPlot = 342;
    const pyPlot = 44;
    const pwPlot = 264;
    const phPlot = 258;
    const MAX_DOTS = 300;
    const MAX_HIST = 160;

    let total = 0;
    let inside = 0;
    let dots = [];
    let history = [];
    let lastSprayTs = 0;

    const boardLayer = ctx.shape(svg, "g", {});
    const dotsLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const chartLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const hitRect = ctx.shape(svg, "rect", {
      x: bx,
      y: by,
      width: bSize,
      height: bSize,
      fill: "transparent",
      style: "cursor: crosshair",
    });

    function recordHistory() {
      const est = (4 * inside) / total;
      history.push([total, est]);
      if (history.length > MAX_HIST) {
        const compacted = [];
        for (let i = 0; i < history.length; i += 2) compacted.push(history[i]);
        if (compacted[compacted.length - 1] !== history[history.length - 1]) {
          compacted.push(history[history.length - 1]);
        }
        history = compacted;
      }
    }

    function tossOne(u, v, skipHistory = false) {
      const isIn = u * u + v * v <= 1;
      total++;
      if (isIn) inside++;
      dots.push({ u, v, isIn });
      if (dots.length > MAX_DOTS) dots.shift();
      if (!skipHistory && (total <= 120 || total % Math.max(1, Math.floor(total / 120)) === 0)) {
        recordHistory();
      }
    }

    function tossMany(count) {
      const step = count > 20 ? Math.max(1, Math.floor(count / 25)) : 1;
      for (let i = 0; i < count; i++) {
        const skipHistory = count > 20 && i % step !== 0 && i !== count - 1;
        tossOne(Math.random(), Math.random(), skipHistory);
      }
      recordHistory();
      ctx.sfx[count >= 100 ? "chime" : "pop"]();
      render();
    }

    function tossAtPointer(px, py) {
      const u = clamp((px - bx) / bSize, 0, 1);
      const v = clamp((by + bSize - py) / bSize, 0, 1);
      tossOne(u, v);
      render();
    }

    ctx.drag(hitRect, {
      onStart: (px, py) => {
        ctx.sfx.pop();
        tossAtPointer(px, py);
      },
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

      // Unit square & quarter circle
      ctx.shape(boardLayer, "rect", {
        x: bx,
        y: by,
        width: bSize,
        height: bSize,
        rx: 6,
        fill: "var(--geo-svg-square-fill)",
        stroke: "var(--ink)",
        "stroke-width": 2.4,
      });
      ctx.shape(boardLayer, "path", {
        d: `M ${bx} ${by + bSize} L ${bx} ${by} A ${bSize} ${bSize} 0 0 1 ${bx + bSize} ${by + bSize} Z`,
        fill: "var(--geo-svg-green-fill)",
        "fill-opacity": 0.75,
        stroke: "var(--geo-svg-green)",
        "stroke-width": 2.5,
      });
      ctx.shape(
        boardLayer,
        "text",
        { x: bx + bSize / 2, y: by - 12, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--ink)" },
        "Tap or drag here to toss darts!",
      );
      ctx.shape(
        boardLayer,
        "text",
        { x: bx + 12, y: by + bSize - 12, "font-size": 12, "font-weight": 800, fill: "var(--geo-svg-green)" },
        "r = 1  (Area = π/4)",
      );

      // Capped visual dart dots
      for (const d of dots) {
        ctx.shape(dotsLayer, "circle", {
          cx: (bx + d.u * bSize).toFixed(1),
          cy: (by + bSize - d.v * bSize).toFixed(1),
          r: 2.8,
          fill: d.isIn ? "var(--geo-svg-green)" : "var(--geo-svg-red)",
          opacity: 0.86,
        });
      }

      // Convergence chart on right
      ctx.shape(chartLayer, "rect", {
        x: pxPlot,
        y: pyPlot,
        width: pwPlot,
        height: phPlot,
        rx: 12,
        fill: "var(--surface-low)",
        stroke: "var(--line)",
      });
      ctx.shape(
        chartLayer,
        "text",
        { x: pxPlot + pwPlot / 2, y: pyPlot - 12, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--ink)" },
        "Convergence of 4·N_in / N → π",
      );

      const yMin = 2.0;
      const yMax = 4.2;
      const mapY = (val) => pyPlot + phPlot - (clamp(val, yMin, yMax) - yMin) / (yMax - yMin) * phPlot;
      const yPi = mapY(Math.PI);

      ctx.shape(chartLayer, "line", {
        x1: pxPlot + 8,
        y1: yPi,
        x2: pxPlot + pwPlot - 8,
        y2: yPi,
        stroke: "var(--geo-svg-blue)",
        "stroke-width": 2,
        "stroke-dasharray": "5 4",
      });
      ctx.shape(
        chartLayer,
        "text",
        { x: pxPlot + pwPlot - 12, y: yPi - 7, "text-anchor": "end", "font-size": 11.5, "font-weight": 800, fill: "var(--geo-svg-blue)" },
        "π ≈ 3.14159",
      );

      if (history.length >= 2) {
        const maxN = Math.max(1, total);
        const ptsStr = history
          .map(([nVal, est]) => {
            const x = pxPlot + 10 + (nVal / maxN) * (pwPlot - 20);
            const y = mapY(est);
            return `${x.toFixed(1)},${y.toFixed(1)}`;
          })
          .join(" ");
        ctx.shape(chartLayer, "polyline", {
          points: ptsStr,
          fill: "none",
          stroke: "var(--geo-svg-violet)",
          "stroke-width": 2.4,
          "stroke-linejoin": "round",
        });
      }

      // Bottom area-ratio gauge
      const estPi = total > 0 ? (4 * inside) / total : null;
      const err = estPi !== null ? Math.abs(estPi - Math.PI) : null;
      ctx.shape(chartLayer, "rect", { x: 42, y: 332, width: 564, height: 34, rx: 12, fill: "var(--surface-low)", stroke: "var(--line)" });
      if (total > 0) {
        const hitFrac = inside / total;
        ctx.shape(chartLayer, "rect", {
          x: 42,
          y: 332,
          width: clamp(hitFrac * 564, 6, 564),
          height: 34,
          rx: 12,
          fill: "var(--geo-svg-green-fill)",
          "fill-opacity": 0.72,
        });
        const targetX = 42 + (Math.PI / 4) * 564;
        ctx.shape(chartLayer, "line", { x1: targetX, y1: 326, x2: targetX, y2: 372, stroke: "var(--geo-svg-blue)", "stroke-width": 2.5 });
      }
      ctx.shape(
        chartLayer,
        "text",
        { x: 324, y: 354, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--ink)" },
        total > 0
          ? `Hit Fraction: ${(inside / total).toFixed(4)}  (Exact Quarter Circle π/4 ≈ 0.7854)`
          : "Toss darts to compare inside-circle hits to π / 4 ≈ 0.7854",
      );

      ctx.status(
        total === 0
          ? "Tap the square or press +10 / +100 to start tossing darts!"
          : `After ${total.toLocaleString()} darts: π̂ = ${estPi.toFixed(5)} (error ${err.toFixed(5)})`,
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
      ctx.btn("↺ Clear", () => {
        total = 0;
        inside = 0;
        dots = [];
        history = [];
        ctx.sfx.whoosh();
        render();
      }, { variant: "danger" }),
    ]);

    render();
  }

  S.create({
    id: "geometry",
    icon: "🔷",
    title: "Shape Studio",
    subtitle: "Build shapes, draw mirrors, bend space, and uncover hidden invariants.",
    help: "Drag dots on the canvas, tap edges to add corners, spin the ↻ turn handle, or draw straight on the mirror pad. Open any bigger idea if you want the math behind the play.",
    chapters: [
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
          summary:
            "Every simple polygon is built from corners (vertices) and straight sides (edges). Sliding or turning the whole shape keeps every side and angle the exact same size — mathematicians call those rigid motions!",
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
          summary:
            "Every round wheel carries a secret number along its rim. When you roll any wheel one full turn without slipping, its colored edge stretches out past three full widths (3d) and lands at 3.14159… diameters!",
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
          summary:
            "Imagine slicing a triangle into thin paper strips and sliding them gently sideways. Leaning the peak along a parallel track never stretches the base or changes the height, so half-of-base-times-height stays locked!",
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
          summary:
            "Butterfly wings and snowflakes repeat the same brushstroke across mirror lines. One-fold symmetry flips left-to-right, while four-fold and six-fold symmetry spin and reflect your drawing around the center.",
          formula: "Dihedral symmetry D_n has n mirrors and 2n matching copies",
          note: "Switch between 1, 2, 4, and 6 mirrors and pick fresh colors.",
        },
        mount: (ctx) => mountSymmetryMirror(wrapCtx(ctx)),
      },
      {
        id: "pi-pizza-wedges",
        tier: "7-12",
        icon: "🍕",
        title: "Pizza-Wedge Area A = πr²",
        prompt: "Slice the pizza finer and drag ⇄ to interlock the wedges into a πr × r rectangle!",
        speech: {
          en: "Cut the pizza into finer slices and unfold them into a neat rectangle of width pi r and height r!",
          fr: "Coupe la pizza en tranches plus fines et déplie-les en rectangle de largeur pi r et hauteur r !",
          zh: "把披萨切成更多小块，再交错拼成宽为 πr、高为 r 的长方形！",
          yue: "將薄餅切成更多細塊，再交錯砌成闊度係 πr、高度係 r 嘅長方形！",
        },
        biggerIdea: {
          summary:
            "Half the pizza's crusty edge forms the top of the row (πr) and the other half forms the bottom (πr), while each slice reaches r tall. As you slice finer and finer, the bumpy crusts flatten into an exact πr by r rectangle!",
          formula: "Area = (½ · 2πr) × r = πr²",
          note: "Compare N = 4 chunky wedges against N = 32 slender wedges.",
        },
        mount: (ctx) => mountPiPizzaWedges(wrapCtx(ctx)),
      },
      {
        id: "similar-triangles-shadow",
        tier: "7-12",
        icon: "🌳",
        title: "Similar Triangles & Shadow Height",
        prompt: "Move the sun and walk the hiker — match both shadow triangles to measure the redwood!",
        speech: {
          en: "Compare the hiker's shadow with the giant redwood's shadow to measure the tall tree without climbing!",
          fr: "Compare l'ombre du randonneur et celle du séquoia pour mesurer l'arbre sans grimper !",
          zh: "拖动太阳和徒步者，利用相似三角形的影子比例算出参天红杉的高度！",
          yue: "拉動太陽同遠足者，用相似三角形嘅影子比例計出紅杉樹嘅高度！",
        },
        biggerIdea: {
          summary:
            "Because the distant sun shines parallel rays at the exact same angle θ, both the tall tree and the hiker cast right triangles with identical angles. Knowing your own height and both shadows unlocks the tallest tree on Earth!",
          formula: "H / S = h / s = tan θ   ⇒   H = h · (S / s)",
          note: "Try Mystery H mode and compute H = h · S / s before revealing the answer!",
        },
        mount: (ctx) => mountSimilarTrianglesShadow(wrapCtx(ctx)),
      },
      {
        id: "polygon-diagonals",
        tier: "7-12",
        icon: "📐",
        title: "Polygon Diagonal Drawer",
        prompt: "Connect corners across the shape to slice it into triangles.",
        speech: {
          en: "Connect corners without crossing lines to split any polygon into triangles!",
          fr: "Relie les sommets sans croiser les traits pour découper le polygone en triangles !",
          zh: "连起不相邻的角，把多边形切成互不交叉的三角形！",
          yue: "連起唔相鄰嘅角，將多邊形切成唔交叉嘅三角形！",
        },
        biggerIdea: {
          summary:
            "Any n-sided polygon can be sliced cleanly into (n − 2) triangles using (n − 3) non-crossing diagonals. Because every flat triangle's corners total 180°, the polygon's total angles must equal (n − 2) × 180°.",
          formula: "Diagonals = n − 3  ·  Triangles = n − 2  ·  Sum = (n − 2)·180°",
          note: "Try drawing diagonals that zigzag instead of fanning from one corner!",
        },
        mount: (ctx) => mountPolygonDiagonals(wrapCtx(ctx)),
      },
      {
        id: "pythagoras-shear",
        tier: "7-12",
        icon: "🧱",
        title: "Pythagorean Shear Proof",
        prompt: "Slide the ⇄ handle to pour squares a² and b² right into c².",
        speech: {
          en: "Watch the two smaller squares shear and slide straight into the big square!",
          fr: "Regarde les deux petits carrés glisser pile dans le grand carré !",
          zh: "拖动滑块，看两个小正方形怎样变形并严丝合缝地装进大正方形！",
          yue: "拉動滑塊，睇下兩個細正方形點樣變形再啱啱好裝入大正方形！",
        },
        biggerIdea: {
          summary:
            "Shearing a rectangle sideways like a deck of cards preserves its base and height, so its area never changes. Two quick shears prove a² + b² = c² without a single equation!",
          formula: "Area(a²) + Area(b²) = Area(c²)",
          note: "Drag the triangle's top corner to see the proof work for ANY right triangle.",
        },
        mount: (ctx) => mountPythagorasShear(wrapCtx(ctx)),
      },
      {
        id: "archimedes-pi-squeeze",
        tier: "hs",
        icon: "📐",
        title: "Archimedes Polygon Squeeze",
        prompt: "Double the polygon sides up to 96 and zoom the rim to pinch π from both sides!",
        speech: {
          en: "Double the inner and outer polygon sides to squeeze pi into a tiny gap!",
          fr: "Double les côtés des polygones inscrit et circonscrit pour coincer pi dans un minuscule intervalle !",
          zh: "把圆内接和外切多边形的边数不断翻倍到九十六边形，从两侧夹逼出圆周率！",
          yue: "將圓內接同外切多邊形嘅邊數翻倍到九十六邊形，由兩邊夾逼出圓周率！",
        },
        biggerIdea: {
          summary:
            "Archimedes trapped the circle between an inner polygon that falls just short and an outer polygon that reaches just past. Doubling from 6 to 96 sides squeezed π into 3 10/71 < π < 3 1/7 using pure geometry!",
          formula: "n · sin(π/n) < π < n · tan(π/n)   (n = 96 ⇒ 3.1410 < π < 3.1427)",
          note: "Drag the 🔍 handle around the rim to inspect the microscopic sliver at 96 sides.",
        },
        mount: (ctx) => mountArchimedesPiSqueeze(wrapCtx(ctx)),
      },
      {
        id: "compass-straightedge",
        tier: "hs",
        icon: "🧭",
        title: "Compass & Straightedge",
        prompt: "Construct an exact bisector or equilateral triangle using only circles and lines.",
        speech: {
          en: "Swing two equal compass arcs and connect their crossing points!",
          fr: "Trace deux arcs de même rayon et relie leurs intersections !",
          zh: "用圆规画出两段等长圆弧，再用直尺连接交点！",
          yue: "用圓規畫兩段一樣半徑嘅圓弧，再用直尺連起交點！",
        },
        biggerIdea: {
          summary:
            "For over two thousand years, geometers built exact shapes with just a collapsible compass and an unmarked straightedge. Equal radii guarantee every crossing point is the exact same distance from A and B.",
          formula: "|PA| = |PB| = r  ⇒  P lies on the perpendicular bisector",
          note: "Drag A, B, or radius r, then tap the glowing intersection dots.",
        },
        mount: (ctx) => mountCompassStraightedge(wrapCtx(ctx)),
      },
      {
        id: "thales-ssa",
        tier: "hs",
        icon: "🌓",
        title: "Thales Semicircle & SSA",
        prompt: "Slide C onto the semicircle for 90°, then test why SSA isn't enough!",
        speech: {
          en: "Every point on a semicircle makes a crisp right angle!",
          fr: "Chaque point sur un demi-cercle forme un angle droit parfait !",
          zh: "半圆上的每一个点与直径连起来，都会变成九十度直角！",
          yue: "半圓上面每一點連埋直徑，都會變成九十度直角！",
        },
        biggerIdea: {
          summary:
            "Thales noticed that any triangle inscribed over a circle's diameter forms a 90° corner. Flip to SSA Swinger to see why Side-Side-Angle can swing across the ray twice and create two different triangles!",
          formula: "OA = OB = OC = R  ⇒  ∠ACB = 90°",
          note: "In SSA mode, look for lengths a where h < a < c.",
        },
        mount: (ctx) => mountThalesSsa(wrapCtx(ctx)),
      },
      {
        id: "triangle-centers-euler",
        tier: "ug",
        icon: "🧭",
        title: "Triangle Centers & Euler Line",
        prompt: "Pull corners A, B, C and watch O, G, and H march together along the Euler line!",
        speech: {
          en: "Drag any corner of the triangle and watch the circumcenter, centroid, and orthocenter stay on one straight line!",
          fr: "Déplace les sommets et observe le centre circonscrit, le centroïde et l'orthocentre rester alignés sur la droite d'Euler !",
          zh: "拖动三角形的三个顶点，看看外心、重心和垂心如何永远共线在欧拉线上！",
          yue: "拉動三角形嘅三個頂點，睇下外心、重心同垂心點樣永遠排喺同一條歐拉線上面！",
        },
        biggerIdea: {
          summary:
            "A triangle hides four distinct centers: the incenter I balances edges, the centroid G balances area, the circumcenter O reaches every corner equally, and the orthocenter H meets the altitudes. Amazingly, O, G, and H always share one straight line!",
          formula: "H − G = 2(G − O)   ⇒   HG : GO = 2 : 1",
          note: "Try dragging vertices onto a straight line — watch O and H race toward infinity safely guarded!",
        },
        mount: (ctx) => mountTriangleCentersEuler(wrapCtx(ctx)),
      },
      {
        id: "poincare-disk",
        tier: "ug",
        icon: "🌀",
        title: "Poincaré Disk Geodesics",
        prompt: "Drag A and B inside the hyperbolic universe where straight lines curve!",
        speech: {
          en: "In hyperbolic space, shortest paths bend away from the edge and parallels multiply!",
          fr: "Dans le disque hyperbolique, les plus courts chemins s'incurvent et les parallèles se multiplient !",
          zh: "在双曲庞加莱圆盘里，两点间的最短路径是一条垂直于边界的圆弧！",
          yue: "喺雙曲龐加萊圓盤入面，最短路徑係垂直於邊界嘅圓弧，平行線仲有無限條！",
        },
        biggerIdea: {
          summary:
            "In Poincaré's disk model of hyperbolic geometry (curvature K = −1), distances explode near the boundary rim. Geodesics are circular arcs orthogonal to the edge, and infinitely many lines through P never meet AB.",
          formula: "d_H(A,B) = arcosh(1 + 2|A−B|² / ((1−|A|²)(1−|B|²)))",
          note: "Drag A and B close to the boundary circle to watch d_H grow fast.",
        },
        mount: (ctx) => mountPoincareDisk(wrapCtx(ctx)),
      },
      {
        id: "projective-cross-ratio",
        tier: "ug",
        icon: "🛤️",
        title: "Projective Cross-Ratio",
        prompt: "Tilt the camera plane and move the eye — watch the cross-ratio stay untouched.",
        speech: {
          en: "Perspective stretches lengths, yet the cross-ratio of four points never changes!",
          fr: "La perspective déforme les longueurs, mais le birapport reste intact !",
          zh: "透视投影会改变线段长度，但四个点的交比却永远保持不变！",
          yue: "透視投影會拉長或者縮短線段，但四點嘅交比永遠唔會變！",
        },
        biggerIdea: {
          summary:
            "When railroad tracks vanish toward the horizon, lengths and simple midpoints distort completely. Yet Projective Geometry's cross-ratio (A,B;C,D) balances two opposite ratios so perspective cancels out.",
          formula: "(A, B; C, D) = (AC · BD) / (AD · BC) = (A′, B′; C′, D′)",
          note: "Drag the orange eye O or blue tilt handle ∠ and compare the readout.",
        },
        mount: (ctx) => mountProjectiveCrossRatio(wrapCtx(ctx)),
      },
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
          summary:
            "Even pure randomness can measure π! Since a quarter-circle of radius 1 fills π/4 of a 1×1 square, four times the fraction of darts landing inside the arc steadily converges toward π at rate O(1/√N).",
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
          summary:
            "A flat triangle always adds up to 180°, but a triangle on a sphere bulges outward. Gauss-Bonnet reveals that the extra angle (α + β + γ − π) equals the total Gaussian curvature inside the triangle.",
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
          summary:
            "Even when a vector stays strictly parallel at every tiny step (covariant derivative ∇_v u = 0), walking around a closed loop on a curved manifold rotates it by the holonomy angle — the exact basis of Foucault's pendulum and gauge theory.",
          formula: "Δθ = ∮_γ κ_g ds = ∬_D K dA",
          note: "Drag Δλ wider or narrower to control the enclosed curvature.",
        },
        mount: (ctx) => mountParallelTransport(wrapCtx(ctx)),
      },
      {
        id: "vietoris-rips",
        tier: "phd",
        icon: "🕸️",
        title: "Persistent Homology",
        prompt: "Grow ε-balls around data points to uncover persistent loops in the barcode.",
        speech: {
          en: "Inflate balls around each point to watch topological holes be born and filled!",
          fr: "Fais grandir les boules autour des points pour voir naître et disparaître les trous !",
          zh: "放大每个数据点周围的圆球，在条形码里观察拓扑孔洞何时诞生与消失！",
          yue: "放大每個數據點周圍嘅圓球，喺條形碼入面睇到拓撲窿幾時出現同消失！",
        },
        biggerIdea: {
          summary:
            "Topological Data Analysis sweeps a scale radius ε to build Vietoris-Rips simplices. Short-lived bars are noise, while long H₁ bars reveal genuine loops in high-dimensional data.",
          formula: "β_k = dim(ker ∂_k) − dim(im ∂_{k+1})  over  𝔽₂",
          note: "Drag the ε slider or pull points closer together to close the loop early.",
        },
        mount: (ctx) => mountVietorisRips(wrapCtx(ctx)),
      },
      {
        id: "euler-genus",
        tier: "phd",
        icon: "🍩",
        title: "Euler Characteristic & Genus",
        prompt: "Subdivide faces and add donut handles to watch V − E + F track the genus!",
        speech: {
          en: "Count vertices, edges, and faces — no matter how you slice a torus, V minus E plus F stays zero!",
          fr: "Compte sommets, arêtes et faces : pour un tore, V moins E plus F vaut toujours zéro !",
          zh: "无论怎样细分表面，顶点数减棱数加面数永远只取决于洞的数量！",
          yue: "無論點樣細分表面，頂點數減邊數加面數永遠只取決於有幾多個窿！",
        },
        biggerIdea: {
          summary:
            "Subdividing a mesh adds vertices, edges, and faces in lockstep so χ = V − E + F never budges. Only punching a new tunnel (increasing genus g by 1) drops χ by 2.",
          formula: "χ(Σ_g) = V − E + F = 2 − 2g",
          note: "Drag the ↻ handle to spin the 3D surface and inspect its tunnels.",
        },
        mount: (ctx) => mountEulerGenus(wrapCtx(ctx)),
      },
    ],
  });

  document.title = "Shape Studio · Geometry Lab · Baby Apps";
})();
