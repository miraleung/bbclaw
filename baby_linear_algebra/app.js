/* Linear Algebra · Shape Machine — 12 interactive chapters from Ages 3–6 to PhD. */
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
    const row = ctx.E("div", { class: "la-ctrl-row" }, nodes);
    ctx.controls.append(row);
    return row;
  }

  function pathFromPoints(pts) {
    if (!pts.length) return "";
    return pts
      .map((p, i) => (i === 0 ? "M " : "L ") + p[0].toFixed(1) + " " + p[1].toFixed(1))
      .join(" ");
  }

  // 1. 3-6: Shape Machine (2x2 House Transform — preserves .drag-handle + "✨ Mirror")
  function mountShapeMachine(ctx) {
    const svg = ctx.svg("Original and transformed house shape machine", "0 0 640 400");
    ctx.stage.append(svg);

    let mode = "stretch"; // stretch | turn | mirror | shear
    let mirrorAxis = 0;
    let sx = 1.5;
    let sy = 1.0;
    let angle = 45;
    let k = 0.5;

    const mirrorAxes = [
      { name: "vertical mirror", m: [-1, 0, 0, 1], line: [0, -2.4, 0, 2.4] },
      { name: "horizontal mirror", m: [1, 0, 0, -1], line: [-3.4, 0, 3.4, 0] },
      { name: "diagonal mirror", m: [0, 1, 1, 0], line: [-2.4, -2.4, 2.4, 2.4] },
    ];

    const ox = 320;
    const oy = 200;
    const sc = 56;
    const toPx = (x) => ox + x * sc;
    const toPy = (y) => oy - y * sc;

    const house = [
      [0, 0],
      [1.5, 0],
      [1.5, 1],
      [0.75, 1.5],
      [0, 1],
    ];

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    function currentMatrix() {
      const th = (angle * Math.PI) / 180;
      if (mode === "stretch") return [sx, 0, 0, sy];
      if (mode === "turn") return [Math.cos(th), -Math.sin(th), Math.sin(th), Math.cos(th)];
      if (mode === "mirror") return mirrorAxes[mirrorAxis].m;
      return [1, k, 0, 1];
    }

    const mainHandle = ctx.handle(handleLayer, toPx(1.5 * sx), toPy(1 * sy), {
      color: "#0f6e56",
      r: 13,
      label: "✦",
      pulse: true,
      className: "drag-handle",
      attrs: { "aria-label": "Drag transform handle on the house" },
      onDrag: {
        onMove: (px, py) => {
          if (mode === "stretch") {
            sx = clamp(Math.round(((px - ox) / (1.5 * sc)) * 10) / 10, 0, 2.2);
            sy = clamp(Math.round(((oy - py) / sc) * 10) / 10, 0, 2.2);
          } else if (mode === "turn") {
            angle = Math.round((((Math.atan2(oy - py, px - ox) * 180) / Math.PI + 360) % 360) / 15) * 15;
          } else if (mode === "shear") {
            k = clamp(Math.round(((px - ox - 1.5 * sc) / sc) * 10) / 10, -1.2, 1.2);
          }
          ctx.sfx.tone(240 + (Math.abs(sx) + Math.abs(sy)) * 60, 0.05);
          render();
        },
      },
    });

    svg.addEventListener("click", (e) => {
      if (mode === "mirror" && !e.target.closest?.(".stem-handle")) {
        mirrorAxis = (mirrorAxis + 1) % mirrorAxes.length;
        ctx.sfx.whoosh();
        render();
      }
    });

    let modeBtns = {};
    function setMode(next) {
      mode = next;
      for (const [key, b] of Object.entries(modeBtns)) {
        b.setAttribute("aria-pressed", String(key === mode));
        b.classList.toggle("is-active", key === mode);
      }
      ctx.sfx.pop();
      render();
    }

    function render() {
      drawLayer.replaceChildren();
      const [a, b, c, d] = currentMatrix();

      // Axes & grid
      for (let i = -4; i <= 4; i++) {
        ctx.shape(drawLayer, "line", { x1: toPx(i), y1: 42, x2: toPx(i), y2: 358, stroke: "var(--line)", "stroke-width": 1 });
      }
      for (let i = -2; i <= 2; i++) {
        ctx.shape(drawLayer, "line", { x1: 68, y1: toPy(i), x2: 572, y2: toPy(i), stroke: "var(--line)", "stroke-width": 1 });
      }
      ctx.shape(drawLayer, "line", { x1: 68, y1: oy, x2: 572, y2: oy, stroke: "var(--ink)", "stroke-width": 2 });
      ctx.shape(drawLayer, "line", { x1: ox, y1: 42, x2: ox, y2: 358, stroke: "var(--ink)", "stroke-width": 2 });

      // Ghost input house
      ctx.shape(drawLayer, "polygon", {
        points: house.map(([x, y]) => `${toPx(x)},${toPy(y)}`).join(" "),
        fill: "none",
        stroke: "#64748b",
        "stroke-width": 2.5,
        "stroke-dasharray": "7 5",
      });

      // Transformed output house
      const det = a * d - b * c;
      ctx.shape(drawLayer, "polygon", {
        points: house.map(([x, y]) => `${toPx(a * x + b * y)},${toPy(c * x + d * y)}`).join(" "),
        fill: det < -0.01 ? "#fecaca" : "#a7f3d0",
        "fill-opacity": 0.78,
        stroke: det < -0.01 ? "#dc2626" : "#0f6e56",
        "stroke-width": 3.5,
      });

      if (mode === "mirror") {
        const [lx1, ly1, lx2, ly2] = mirrorAxes[mirrorAxis].line;
        ctx.shape(drawLayer, "line", {
          x1: toPx(lx1),
          y1: toPy(ly1),
          x2: toPx(lx2),
          y2: toPy(ly2),
          stroke: "#6d28d9",
          "stroke-width": 4,
          "stroke-dasharray": "9 6",
        });
        moveHandle(mainHandle, toPx(a * 1.5 + b * 1), toPy(c * 1.5 + d * 1), "#6d28d9");
      } else if (mode === "stretch") {
        moveHandle(mainHandle, toPx(1.5 * sx), toPy(1 * sy), "#0f6e56");
      } else if (mode === "turn") {
        const th = (angle * Math.PI) / 180;
        moveHandle(mainHandle, toPx(1.5 * Math.cos(th)), toPy(1.5 * Math.sin(th)), "#0284c7");
      } else {
        moveHandle(mainHandle, toPx(1.5 + k), toPy(1), "#d97706");
      }

      ctx.status(
        mode === "mirror"
          ? `Tap the canvas to flip the ${mirrorAxes[mirrorAxis].name}!`
          : mode === "turn"
            ? `Rotated by ${angle}° — house area stays exactly ${fmt(Math.abs(det), 2)}×!`
            : mode === "shear"
              ? `Slant k = ${fmt(k, 1)}: sliding sideways keeps area unchanged (det = 1.00)!`
              : `Drag the handle to stretch across (${fmt(sx, 1)}) and up (${fmt(sy, 1)})!`,
      );

      addReadout(ctx, [
        ["Mode", mode === "mirror" ? mirrorAxes[mirrorAxis].name : mode],
        ["Matrix", `[${fmt(a)}, ${fmt(b)}; ${fmt(c)}, ${fmt(d)}]`],
        ["Determinant", fmt(det, 2), det < -0.01 ? "#dc2626" : "#0f6e56"],
        ["Area Scale", `${fmt(Math.abs(det), 2)}×`],
      ]);
    }

    const bStretch = ctx.btn("↔ Stretch", () => setMode("stretch"), { pressed: true, active: true, className: "la-btn-mint" });
    const bTurn = ctx.btn("↻ Turn", () => setMode("turn"), { pressed: false, className: "la-btn-sky" });
    const bMirror = ctx.btn("✨ Mirror", () => setMode("mirror"), { pressed: false, className: "la-btn-violet" });
    const bShear = ctx.btn("🌬 Slant", () => setMode("shear"), { pressed: false, className: "la-btn-amber" });
    modeBtns = { stretch: bStretch, turn: bTurn, mirror: bMirror, shear: bShear };

    ctrlRow(ctx, [bStretch, bTurn]);
    ctrlRow(ctx, [bMirror, bShear]);

    render();
  }

  // 2. 3-6: Arrow Scaling & Reflection
  function mountArrowScaling(ctx) {
    const svg = ctx.svg("Vector arrow scaling and negative reflection", "0 0 640 400");
    ctx.stage.append(svg);

    let v = [1.8, 1.1];
    let scalar = 1.5;

    const ox = 320;
    const oy = 200;
    const sc = 56;
    const toPx = (x) => ox + x * sc;
    const toPy = (y) => oy - y * sc;

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const vHandle = ctx.handle(handleLayer, toPx(v[0]), toPy(v[1]), {
      color: "#0284c7",
      r: 13,
      label: "v",
      pulse: true,
      attrs: { "aria-label": "Drag blue arrow tip v" },
      onDrag: {
        onMove: (px, py) => {
          v = [
            clamp(Math.round(((px - ox) / sc) * 10) / 10, -2.2, 2.2),
            clamp(Math.round(((oy - py) / sc) * 10) / 10, -1.6, 1.6),
          ];
          ctx.sfx.tone(260 + Math.hypot(v[0], v[1]) * 60, 0.05);
          render();
        },
      },
    });

    function drawArrow(x1, y1, x2, y2, color, width, label) {
      ctx.shape(drawLayer, "line", { x1, y1, x2, y2, stroke: color, "stroke-width": width, "stroke-linecap": "round" });
      const ang = (Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI;
      if (Math.hypot(x2 - x1, y2 - y1) > 10) {
        ctx.shape(drawLayer, "polygon", {
          points: "10,0 -6,-6 -6,6",
          fill: color,
          transform: `translate(${x2.toFixed(1)}, ${y2.toFixed(1)}) rotate(${ang.toFixed(1)})`,
        });
      }
      if (label) {
        ctx.shape(drawLayer, "text", { x: x2 + 12, y: y2 - 10, "font-size": 14, "font-weight": 900, fill: color }, label);
      }
    }

    function render() {
      drawLayer.replaceChildren();
      ctx.shape(drawLayer, "line", { x1: 68, y1: oy, x2: 572, y2: oy, stroke: "var(--line-strong)", "stroke-width": 1.6 });
      ctx.shape(drawLayer, "line", { x1: ox, y1: 42, x2: ox, y2: 358, stroke: "var(--line-strong)", "stroke-width": 1.6 });

      const sv = [v[0] * scalar, v[1] * scalar];
      // Dashed span line
      const len = Math.hypot(v[0], v[1]) || 1;
      const ux = (v[0] / len) * 4.5;
      const uy = (v[1] / len) * 4.5;
      ctx.shape(drawLayer, "line", { x1: toPx(-ux), y1: toPy(-uy), x2: toPx(ux), y2: toPy(uy), stroke: "var(--line-strong)", "stroke-width": 2, "stroke-dasharray": "6 6" });

      drawArrow(ox, oy, toPx(sv[0]), toPy(sv[1]), scalar < 0 ? "#dc2626" : "#d97706", 5.5, `${fmt(scalar, 1)}·v`);
      drawArrow(ox, oy, toPx(v[0]), toPy(v[1]), "#0284c7", 3.5, "v");

      moveHandle(vHandle, toPx(v[0]), toPy(v[1]));

      ctx.status(
        scalar < 0
          ? `🔄 Negative scalar (${fmt(scalar, 1)}) flips the arrow backward along the same line!`
          : scalar === 0
            ? `Zero scalar crushes the arrow right back to (0, 0)!`
            : `Scaling by ${fmt(scalar, 1)} stretches along the arrow's direction!`,
      );
      addReadout(ctx, [
        ["Base Arrow v", `(${fmt(v[0], 1)}, ${fmt(v[1], 1)})`, "#0284c7"],
        ["Scalar c", fmt(scalar, 1), scalar < 0 ? "#dc2626" : "#d97706"],
        ["Result c·v", `(${fmt(sv[0], 1)}, ${fmt(sv[1], 1)})`],
      ]);
    }

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "-1.5", label: "× (−1.5)" },
          { value: "-1", label: "× (−1)" },
          { value: "0", label: "× 0" },
          { value: "1", label: "× 1" },
          { value: "2", label: "× 2" },
        ],
        String(scalar),
        (val) => {
          scalar = Number(val);
          ctx.sfx.whoosh();
          render();
        },
      ),
    ]);

    render();
  }

  // 3. 7-12: Determinant Signed Area Tile
  function mountDeterminantTile(ctx) {
    const svg = ctx.svg("Determinant signed area parallelogram formed by columns e1 and e2", "0 0 640 400");
    ctx.stage.append(svg);

    let e1 = [2.0, 0.4];
    let e2 = [0.5, 1.8];

    const ox = 280;
    const oy = 250;
    const sc = 58;
    const toPx = (x) => ox + x * sc;
    const toPy = (y) => oy - y * sc;

    const tileLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const h1 = ctx.handle(handleLayer, toPx(e1[0]), toPy(e1[1]), {
      color: "#0284c7",
      r: 13,
      label: "e₁",
      pulse: true,
      attrs: { "aria-label": "Drag first basis column e1" },
      onDrag: {
        onMove: (px, py) => {
          e1 = [
            clamp(Math.round(((px - ox) / sc) * 10) / 10, -2.8, 3.6),
            clamp(Math.round(((oy - py) / sc) * 10) / 10, -1.5, 2.8),
          ];
          ctx.sfx.tone(240 + Math.abs(e1[0] * e2[1] - e1[1] * e2[0]) * 30, 0.05);
          render();
        },
      },
    });

    const h2 = ctx.handle(handleLayer, toPx(e2[0]), toPy(e2[1]), {
      color: "#d97706",
      r: 13,
      label: "e₂",
      pulse: true,
      attrs: { "aria-label": "Drag second basis column e2" },
      onDrag: {
        onMove: (px, py) => {
          e2 = [
            clamp(Math.round(((px - ox) / sc) * 10) / 10, -2.8, 3.6),
            clamp(Math.round(((oy - py) / sc) * 10) / 10, -1.5, 2.8),
          ];
          ctx.sfx.tone(240 + Math.abs(e1[0] * e2[1] - e1[1] * e2[0]) * 30, 0.05);
          render();
        },
      },
    });

    function render() {
      tileLayer.replaceChildren();
      ctx.shape(tileLayer, "line", { x1: 68, y1: oy, x2: 572, y2: oy, stroke: "var(--line-strong)", "stroke-width": 1.6 });
      ctx.shape(tileLayer, "line", { x1: ox, y1: 42, x2: ox, y2: 358, stroke: "var(--line-strong)", "stroke-width": 1.6 });

      // Unit square reference
      ctx.shape(tileLayer, "rect", {
        x: toPx(0),
        y: toPy(1),
        width: sc,
        height: sc,
        fill: "none",
        stroke: "#64748b",
        "stroke-width": 2,
        "stroke-dasharray": "5 5",
      });

      const det = e1[0] * e2[1] - e1[1] * e2[0];
      const pos = det > 0.05;
      const neg = det < -0.05;
      const fill = pos ? "#a7f3d0" : neg ? "#fecaca" : "#fde68a";
      const stroke = pos ? "#0f6e56" : neg ? "#dc2626" : "#d97706";

      const p0 = [toPx(0), toPy(0)];
      const p1 = [toPx(e1[0]), toPy(e1[1])];
      const p12 = [toPx(e1[0] + e2[0]), toPy(e1[1] + e2[1])];
      const p2 = [toPx(e2[0]), toPy(e2[1])];

      ctx.shape(tileLayer, "polygon", {
        points: [p0, p1, p12, p2].map((p) => p.join(",")).join(" "),
        fill,
        "fill-opacity": 0.78,
        stroke,
        "stroke-width": 3,
      });

      ctx.shape(tileLayer, "line", { x1: p0[0], y1: p0[1], x2: p1[0], y2: p1[1], stroke: "#0284c7", "stroke-width": 4.5 });
      ctx.shape(tileLayer, "line", { x1: p0[0], y1: p0[1], x2: p2[0], y2: p2[1], stroke: "#d97706", "stroke-width": 4.5 });
      ctx.shape(tileLayer, "text", { x: (p0[0] + p12[0]) / 2, y: (p0[1] + p12[1]) / 2 + 6, "text-anchor": "middle", "font-size": 17, "font-weight": 900, fill: stroke }, `det = ${fmt(det, 2)}`);

      moveHandle(h1, p1[0], p1[1]);
      moveHandle(h2, p2[0], p2[1]);

      ctx.status(
        pos
          ? `Emerald (+): area ${fmt(det, 2)}× with normal orientation!`
          : neg
            ? `Coral (−): orientation flipped inside-out (det = ${fmt(det, 2)})!`
            : `Flat collapse (det ≈ 0): e₁ and e₂ point along the same line!`,
        pos ? "good" : neg ? "warn" : "",
      );

      addReadout(ctx, [
        ["Column e₁", `(${fmt(e1[0], 1)}, ${fmt(e1[1], 1)})`, "#0284c7"],
        ["Column e₂", `(${fmt(e2[0], 1)}, ${fmt(e2[1], 1)})`, "#d97706"],
        ["Signed det(A)", fmt(det, 2), stroke],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("⇄ Swap e₁ ↔ e₂", () => {
        const tmp = e1;
        e1 = e2;
        e2 = tmp;
        ctx.sfx.whoosh();
        render();
      }, { className: "la-btn-amber" }),
      ctx.btn("Collapse Line", () => {
        e2 = [e1[0] * 0.8, e1[1] * 0.8];
        ctx.sfx.pop();
        render();
      }, { className: "la-btn-violet" }),
      ctx.btn("Reset I", () => {
        e1 = [1, 0];
        e2 = [0, 1];
        ctx.sfx.chime();
        render();
      }, { className: "la-btn-mint" }),
    ]);

    render();
  }

  // 4. 7-12: 2D Linear Span & Collinearity
  function mountLinearSpan(ctx) {
    const svg = ctx.svg("2D linear span lattice and collinear collapse", "0 0 640 400");
    ctx.stage.append(svg);

    let v1 = [1.4, 0.4];
    let v2 = [0.3, 1.3];
    let c1 = 1.2;
    let c2 = 1.0;

    const ox = 320;
    const oy = 215;
    const sc = 48;
    const toPx = (x) => ox + x * sc;
    const toPy = (y) => oy - y * sc;

    const spanLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const h2 = ctx.handle(handleLayer, toPx(v2[0]), toPy(v2[1]), {
      color: "#d97706",
      r: 13,
      label: "v₂",
      pulse: true,
      attrs: { "aria-label": "Drag vector v2 to test collinearity" },
      onDrag: {
        onMove: (px, py) => {
          v2 = [
            clamp(Math.round(((px - ox) / sc) * 10) / 10, -2.6, 2.6),
            clamp(Math.round(((oy - py) / sc) * 10) / 10, -2.0, 2.0),
          ];
          ctx.sfx.tone(240 + Math.abs(v1[0] * v2[1] - v1[1] * v2[0]) * 50, 0.05);
          render();
        },
      },
    });

    const hTarget = ctx.handle(handleLayer, toPx(c1 * v1[0] + c2 * v2[0]), toPy(c1 * v1[1] + c2 * v2[1]), {
      color: "#6d28d9",
      r: 12,
      label: "★",
      attrs: { "aria-label": "Drag linear combination c1*v1 + c2*v2" },
      onDrag: {
        onMove: (px, py) => {
          const tx = (px - ox) / sc;
          const ty = (oy - py) / sc;
          const det = v1[0] * v2[1] - v1[1] * v2[0];
          if (Math.abs(det) > 0.15) {
            c1 = clamp(Math.round(((tx * v2[1] - ty * v2[0]) / det) * 10) / 10, -2.5, 2.5);
            c2 = clamp(Math.round(((v1[0] * ty - v1[1] * tx) / det) * 10) / 10, -2.5, 2.5);
          } else {
            const normSq = v1[0] * v1[0] + v1[1] * v1[1] || 1;
            c1 = clamp(Math.round(((tx * v1[0] + ty * v1[1]) / normSq) * 10) / 10, -2.5, 2.5);
            c2 = 0;
          }
          ctx.sfx.tone(320 + c1 * 30, 0.04);
          render();
        },
      },
    });

    function render() {
      spanLayer.replaceChildren();
      const det = v1[0] * v2[1] - v1[1] * v2[0];
      const collinear = Math.abs(det) < 0.18;

      // Span lattice dots (c1, c2 in -2..2)
      for (let i = -2; i <= 2; i++) {
        for (let j = -2; j <= 2; j++) {
          const gx = i * v1[0] + j * v2[0];
          const gy = i * v1[1] + j * v2[1];
          const px = toPx(gx);
          const py = toPy(gy);
          if (px >= 56 && px <= 584 && py >= 42 && py <= 358) {
            ctx.shape(spanLayer, "circle", { cx: px, cy: py, r: 4, fill: collinear ? "#dc2626" : "#0f6e56", opacity: 0.45 });
          }
        }
      }

      ctx.shape(spanLayer, "line", { x1: ox, y1: oy, x2: toPx(v1[0]), y2: toPy(v1[1]), stroke: "#0284c7", "stroke-width": 4.5 });
      ctx.shape(spanLayer, "line", { x1: ox, y1: oy, x2: toPx(v2[0]), y2: toPy(v2[1]), stroke: "#d97706", "stroke-width": 4.5 });

      // Sum vector
      const sx = c1 * v1[0] + c2 * v2[0];
      const sy = c1 * v1[1] + c2 * v2[1];
      ctx.shape(spanLayer, "line", { x1: ox, y1: oy, x2: toPx(c1 * v1[0]), y2: toPy(c1 * v1[1]), stroke: "#0284c7", "stroke-width": 2, "stroke-dasharray": "5 4" });
      ctx.shape(spanLayer, "line", { x1: toPx(c1 * v1[0]), y1: toPy(c1 * v1[1]), x2: toPx(sx), y2: toPy(sy), stroke: "#d97706", "stroke-width": 2, "stroke-dasharray": "5 4" });
      ctx.shape(spanLayer, "line", { x1: ox, y1: oy, x2: toPx(sx), y2: toPy(sy), stroke: "#6d28d9", "stroke-width": 4 });

      moveHandle(h2, toPx(v2[0]), toPy(v2[1]));
      moveHandle(hTarget, toPx(sx), toPy(sy));
      ctx.shape(
        spanLayer,
        "text",
        {
          x: clamp(toPx(sx) + 28, 60, 568),
          y: clamp(toPy(sy) + 4, 24, 376),
          "text-anchor": "start",
          "font-size": 12.5,
          "font-weight": 800,
          fill: "#6d28d9",
        },
        "sum",
      );

      ctx.status(
        collinear
          ? "⚠️ Collinear! v₁ & v₂ share a line, collapsing span to 1D!"
          : "Independent vectors span 2D — every point is reachable!",
        collinear ? "warn" : "good",
      );

      addReadout(ctx, [
        ["Span Dimension", collinear ? "1D (Line!)" : "2D (Whole Plane)", collinear ? "#dc2626" : "#0f6e56"],
        ["Combination", `${fmt(c1, 1)}·v₁ + ${fmt(c2, 1)}·v₂`],
        ["Target Sum", `(${fmt(sx, 1)}, ${fmt(sy, 1)})`, "#6d28d9"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Collapse v₂ onto v₁", () => {
        v2 = [v1[0] * 1.3, v1[1] * 1.3];
        ctx.sfx.boing();
        render();
      }, { className: "la-btn-amber" }),
      ctx.btn("Independent Basis", () => {
        v1 = [1.4, 0.4];
        v2 = [0.3, 1.3];
        ctx.sfx.chime();
        render();
      }, { className: "la-btn-mint" }),
    ]);

    render();
  }

  // 5. HS: Dot Product Shadow & Orthogonality
  function mountDotProductShadow(ctx) {
    const svg = ctx.svg("Dot product orthogonal projection shadow and 90 degree snap", "0 0 640 400");
    ctx.stage.append(svg);

    const a = [2.6, 0.0];
    let deg = 45;
    const bLen = 2.4;

    const ox = 250;
    const oy = 252;
    const sc = 72;
    const toPx = (x) => ox + x * sc;
    const toPy = (y) => oy - y * sc;

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const bHandle = ctx.handle(handleLayer, ox, oy, {
      color: "#d97706",
      r: 13,
      label: "b",
      pulse: true,
      attrs: { "aria-label": "Sweep vector b angle" },
      onDrag: {
        onMove: (px, py) => {
          let raw = Math.round(((Math.atan2(oy - py, px - ox) * 180) / Math.PI + 360) % 360);
          if (Math.abs(raw - 90) <= 5) raw = 90;
          if (Math.abs(raw - 270) <= 5) raw = 270;
          deg = raw;
          if (deg === 90 || deg === 270) ctx.sfx.win();
          else ctx.sfx.tone(240 + Math.abs(Math.cos((deg * Math.PI) / 180)) * 160, 0.05);
          render();
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      const rad = (deg * Math.PI) / 180;
      const b = [bLen * Math.cos(rad), bLen * Math.sin(rad)];
      const dot = a[0] * b[0] + a[1] * b[1];
      const projX = dot / (a[0] * a[0] + a[1] * a[1]) * a[0];
      const ortho = Math.abs(dot) < 0.15;

      ctx.shape(drawLayer, "line", { x1: 68, y1: oy, x2: 572, y2: oy, stroke: "var(--line-strong)", "stroke-width": 1.6 });
      ctx.shape(drawLayer, "line", { x1: ox, y1: 42, x2: ox, y2: 358, stroke: "var(--line-strong)", "stroke-width": 1.6 });

      // Vector a
      ctx.shape(drawLayer, "line", { x1: ox, y1: oy, x2: toPx(a[0]), y2: toPy(a[1]), stroke: "#0f6e56", "stroke-width": 5, "stroke-linecap": "round" });
      ctx.shape(drawLayer, "text", { x: toPx(a[0]) + 10, y: oy + 20, "font-size": 14, "font-weight": 900, fill: "#0f6e56" }, "a = (2.6, 0)");

      // Projection shadow along x-axis
      ctx.shape(drawLayer, "line", { x1: ox, y1: oy, x2: toPx(projX), y2: oy, stroke: ortho ? "#d97706" : "#0284c7", "stroke-width": 9, "stroke-linecap": "round", opacity: 0.75 });

      // Drop perpendicular dashed line from b to shadow
      ctx.shape(drawLayer, "line", { x1: toPx(b[0]), y1: toPy(b[1]), x2: toPx(projX), y2: oy, stroke: "#64748b", "stroke-width": 2, "stroke-dasharray": "5 4" });
      ctx.shape(drawLayer, "line", { x1: ox, y1: oy, x2: toPx(b[0]), y2: toPy(b[1]), stroke: "#d97706", "stroke-width": 4.5, "stroke-linecap": "round" });

      if (ortho) {
        ctx.shape(drawLayer, "rect", { x: ox, y: oy - 18, width: 18, height: 18, fill: "none", stroke: "#d97706", "stroke-width": 2.5 });
      }

      moveHandle(bHandle, toPx(b[0]), toPy(b[1]));

      ctx.status(
        ortho
          ? "✨ 90° Orthogonal! Shadow vanishes and a · b = 0!"
          : `Sweep vector b to 90° — watch the blue shadow shrink to 0!`,
        ortho ? "good" : "",
      );
      addReadout(ctx, [
        ["Angle θ", `${deg}°`, ortho ? "#15803d" : "#d97706"],
        ["Dot Product a · b", fmt(dot, 2), ortho ? "#15803d" : "#0284c7"],
        ["Shadow Length", fmt(projX, 2), "#0284c7"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Align (0°)", () => {
        deg = 0;
        ctx.sfx.pop();
        render();
      }, { className: "la-btn-mint" }),
      ctx.btn("90° Orthogonal!", () => {
        deg = 90;
        ctx.sfx.win();
        render();
      }, { primary: true }),
      ctx.btn("Opposite (180°)", () => {
        deg = 180;
        ctx.sfx.pop();
        render();
      }, { className: "la-btn-amber" }),
    ]);

    render();
  }

  // 6. HS: Rank, Nullspace & Collapse
  function mountRankNullspace(ctx) {
    const svg = ctx.svg("Matrix rank 2 versus rank 1 nullspace collapse", "0 0 640 400");
    ctx.stage.append(svg);

    let rankMode = "rank1"; // rank2 | rank1 | rank0
    let v = [1.4, 1.4];

    // Rank 1 matrix [[1, -1], [0.5, -0.5]] -> nullspace is x = y (45 deg ray)
    const matrices = {
      rank2: { label: "Rank 2 (Full 2D)", m: [1.2, 0.2, 0.1, 1.1] },
      rank1: { label: "Rank 1 (Squashed to Line)", m: [1.0, -1.0, 0.5, -0.5] },
      rank0: { label: "Rank 0 (Crushed to Origin)", m: [0, 0, 0, 0] },
    };

    const ox = 320;
    const oy = 200;
    const sc = 56;
    const toPx = (x) => ox + x * sc;
    const toPy = (y) => oy - y * sc;

    const plotLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const vHandle = ctx.handle(handleLayer, toPx(v[0]), toPy(v[1]), {
      color: "#0284c7",
      r: 13,
      label: "v",
      pulse: true,
      attrs: { "aria-label": "Drag input vector v to test the nullspace" },
      onDrag: {
        onMove: (px, py) => {
          v = [
            clamp(Math.round(((px - ox) / sc) * 10) / 10, -2.5, 2.5),
            clamp(Math.round(((oy - py) / sc) * 10) / 10, -2.0, 2.0),
          ];
          // Snap slightly onto nullspace x=y in rank1
          if (rankMode === "rank1" && Math.abs(v[0] - v[1]) < 0.18) {
            v[1] = v[0];
          }
          ctx.sfx.tone(240 + Math.hypot(v[0], v[1]) * 50, 0.05);
          render();
        },
      },
    });

    function render() {
      plotLayer.replaceChildren();
      const [a, b, c, d] = matrices[rankMode].m;

      ctx.shape(plotLayer, "line", { x1: 68, y1: oy, x2: 572, y2: oy, stroke: "var(--line-strong)", "stroke-width": 1.6 });
      ctx.shape(plotLayer, "line", { x1: ox, y1: 42, x2: ox, y2: 358, stroke: "var(--line-strong)", "stroke-width": 1.6 });

      // Show mapped grid of sample points
      for (let gx = -2; gx <= 2; gx++) {
        for (let gy = -2; gy <= 2; gy++) {
          const mx = a * gx + b * gy;
          const my = c * gx + d * gy;
          ctx.shape(plotLayer, "circle", { cx: toPx(mx), cy: toPy(my), r: 4.5, fill: "#0f6e56", opacity: 0.5 });
        }
      }

      if (rankMode === "rank1") {
        // Nullspace ray x = y
        ctx.shape(plotLayer, "line", { x1: toPx(-2.6), y1: toPy(-2.6), x2: toPx(2.6), y2: toPy(2.6), stroke: "#6d28d9", "stroke-width": 4, "stroke-dasharray": "7 5" });
        ctx.shape(plotLayer, "text", { x: toPx(2.1), y: toPy(2.3), "font-size": 13, "font-weight": 900, fill: "#6d28d9" }, "Nullspace Av = 0");
      }

      const av = [a * v[0] + b * v[1], c * v[0] + d * v[1]];
      const inNull = Math.hypot(av[0], av[1]) < 0.08;

      ctx.shape(plotLayer, "line", { x1: ox, y1: oy, x2: toPx(v[0]), y2: toPy(v[1]), stroke: "#0284c7", "stroke-width": 4 });
      ctx.shape(plotLayer, "line", { x1: ox, y1: oy, x2: toPx(av[0]), y2: toPy(av[1]), stroke: "#d97706", "stroke-width": 5 });
      ctx.shape(plotLayer, "circle", { cx: toPx(av[0]), cy: toPy(av[1]), r: 7, fill: inNull ? "#6d28d9" : "#d97706" });

      moveHandle(vHandle, toPx(v[0]), toPy(v[1]));

      const rank = rankMode === "rank2" ? 2 : rankMode === "rank1" ? 1 : 0;
      const nullity = 2 - rank;

      ctx.status(
        inNull
          ? "✨ Bullseye! Vector v sits inside the purple Nullspace, so Av collapses straight to (0,0)!"
          : `Rank ${rank} + Nullity ${nullity} = 2! Drag v onto the purple ray to crush Av to zero.`,
        inNull ? "good" : "",
      );

      addReadout(ctx, [
        ["Rank / Nullity", `Rank ${rank} · Nullity ${nullity}`, "#6d28d9"],
        ["Input v", `(${fmt(v[0], 1)}, ${fmt(v[1], 1)})`, "#0284c7"],
        ["Output Av", `(${fmt(av[0], 2)}, ${fmt(av[1], 2)})`, inNull ? "#6d28d9" : "#d97706"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "rank2", label: "Rank 2 (Plane)" },
          { value: "rank1", label: "Rank 1 (Line)" },
          { value: "rank0", label: "Rank 0 (Point)" },
        ],
        rankMode,
        (m) => {
          rankMode = m;
          render();
        },
      ),
    ]);

    render();
  }

  // 6b. HS: Matrix Composition Machine (AB vs BA)
  function mountMatrixComposeMachine(ctx) {
    const svg = ctx.svg("Matrix composition AB versus BA order comparison", "0 0 640 400");
    ctx.stage.append(svg);

    let A = [1.0, 0.8, 0.0, 1.0]; // Shear right
    let B = [0.0, -1.0, 1.0, 0.0]; // Rotate 90 deg CCW
    let order = "both"; // BA | AB | both
    let editTarget = "A"; // A | B

    const ox = 320;
    const oy = 204;
    const sc = 44;
    const toPx = (x) => ox + x * sc;
    const toPy = (y) => oy - y * sc;

    // Asymmetric house with right-side chimney so rotations vs reflections are unmistakable
    const house = [
      [0, 0],
      [1.15, 0],
      [1.15, 0.72],
      [0.82, 0.72],
      [0.82, 1.08],
      [0.54, 1.18],
      [0, 0.76],
    ];

    function mulMat(M2, M1) {
      return [
        M2[0] * M1[0] + M2[1] * M1[2],
        M2[0] * M1[1] + M2[1] * M1[3],
        M2[2] * M1[0] + M2[3] * M1[2],
        M2[2] * M1[1] + M2[3] * M1[3],
      ];
    }

    function applyMat(M, pts) {
      return pts.map(([x, y]) => [
        clamp(M[0] * x + M[1] * y, -6.2, 6.2),
        clamp(M[2] * x + M[3] * y, -3.8, 3.8),
      ]);
    }

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    function activeMat() {
      return editTarget === "A" ? A : B;
    }

    const h1 = ctx.handle(handleLayer, toPx(A[0]), toPy(A[2]), {
      color: "var(--la-svg-blue)",
      r: 12,
      hitR: 26,
      label: "e₁",
      pulse: true,
      attrs: { "aria-label": "Drag first column e1 of active matrix" },
      onDrag: {
        onMove: (px, py) => {
          const nx = clamp(Math.round(((px - ox) / sc) * 10) / 10, -1.5, 1.5);
          const ny = clamp(Math.round(((oy - py) / sc) * 10) / 10, -1.5, 1.5);
          const M = activeMat();
          M[0] = nx;
          M[2] = ny;
          ctx.sfx.tone(240 + Math.hypot(nx, ny) * 65, 0.05);
          render();
        },
      },
    });

    const h2 = ctx.handle(handleLayer, toPx(A[1]), toPy(A[3]), {
      color: "var(--la-svg-amber)",
      r: 12,
      hitR: 26,
      label: "e₂",
      pulse: true,
      attrs: { "aria-label": "Drag second column e2 of active matrix" },
      onDrag: {
        onMove: (px, py) => {
          const nx = clamp(Math.round(((px - ox) / sc) * 10) / 10, -1.5, 1.5);
          const ny = clamp(Math.round(((oy - py) / sc) * 10) / 10, -1.5, 1.5);
          const M = activeMat();
          M[1] = nx;
          M[3] = ny;
          ctx.sfx.tone(260 + Math.hypot(nx, ny) * 65, 0.05);
          render();
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();

      // Grid
      for (let i = -5; i <= 5; i++) {
        ctx.shape(drawLayer, "line", { x1: toPx(i), y1: 36, x2: toPx(i), y2: 368, stroke: "var(--la-svg-grid)", "stroke-width": 1 });
      }
      for (let i = -3; i <= 3; i++) {
        ctx.shape(drawLayer, "line", { x1: 64, y1: toPy(i), x2: 576, y2: toPy(i), stroke: "var(--la-svg-grid)", "stroke-width": 1 });
      }
      ctx.shape(drawLayer, "line", { x1: 64, y1: oy, x2: 576, y2: oy, stroke: "var(--la-svg-muted)", "stroke-width": 1.8 });
      ctx.shape(drawLayer, "line", { x1: ox, y1: 36, x2: ox, y2: 368, stroke: "var(--la-svg-muted)", "stroke-width": 1.8 });

      // Ghost original house
      ctx.shape(drawLayer, "polygon", {
        points: house.map(([x, y]) => `${toPx(x).toFixed(1)},${toPy(y).toFixed(1)}`).join(" "),
        fill: "none",
        stroke: "var(--la-svg-muted)",
        "stroke-width": 2,
        "stroke-dasharray": "5 4",
      });

      const BA = mulMat(B, A); // A then B
      const AB = mulMat(A, B); // B then A
      const diff = Math.hypot(AB[0] - BA[0], AB[1] - BA[1], AB[2] - BA[2], AB[3] - BA[3]);
      const commutes = diff < 0.05;

      const ptsBA = applyMat(BA, house);
      const ptsAB = applyMat(AB, house);

      if (order === "BA") {
        // Show subtle intermediate A(house)
        const midA = applyMat(A, house);
        ctx.shape(drawLayer, "polygon", {
          points: midA.map(([x, y]) => `${toPx(x).toFixed(1)},${toPy(y).toFixed(1)}`).join(" "),
          fill: "none",
          stroke: "var(--la-svg-blue)",
          "stroke-width": 2,
          "stroke-dasharray": "4 4",
          opacity: 0.7,
        });
        ctx.shape(drawLayer, "polygon", {
          points: ptsBA.map(([x, y]) => `${toPx(x).toFixed(1)},${toPy(y).toFixed(1)}`).join(" "),
          fill: "var(--la-svg-mint-fill)",
          stroke: "var(--la-svg-mint)",
          "stroke-width": 3.5,
        });
      } else if (order === "AB") {
        const midB = applyMat(B, house);
        ctx.shape(drawLayer, "polygon", {
          points: midB.map(([x, y]) => `${toPx(x).toFixed(1)},${toPy(y).toFixed(1)}`).join(" "),
          fill: "none",
          stroke: "var(--la-svg-blue)",
          "stroke-width": 2,
          "stroke-dasharray": "4 4",
          opacity: 0.7,
        });
        ctx.shape(drawLayer, "polygon", {
          points: ptsAB.map(([x, y]) => `${toPx(x).toFixed(1)},${toPy(y).toFixed(1)}`).join(" "),
          fill: "var(--la-svg-amber-fill)",
          stroke: "var(--la-svg-amber)",
          "stroke-width": 3.5,
        });
      } else {
        // Compare Both: solid BA + dashed ghost AB
        ctx.shape(drawLayer, "polygon", {
          points: ptsBA.map(([x, y]) => `${toPx(x).toFixed(1)},${toPy(y).toFixed(1)}`).join(" "),
          fill: "var(--la-svg-mint-fill)",
          stroke: "var(--la-svg-mint)",
          "stroke-width": 3.5,
        });
        ctx.shape(drawLayer, "polygon", {
          points: ptsAB.map(([x, y]) => `${toPx(x).toFixed(1)},${toPy(y).toFixed(1)}`).join(" "),
          fill: "var(--la-svg-amber-fill)",
          stroke: "var(--la-svg-amber)",
          "stroke-width": 3,
          "stroke-dasharray": "7 5",
        });
      }

      // Active edited matrix basis arrows
      const M = activeMat();
      ctx.shape(drawLayer, "line", { x1: ox, y1: oy, x2: toPx(M[0]), y2: toPy(M[2]), stroke: "var(--la-svg-blue)", "stroke-width": 3.5, "stroke-linecap": "round" });
      ctx.shape(drawLayer, "line", { x1: ox, y1: oy, x2: toPx(M[1]), y2: toPy(M[3]), stroke: "var(--la-svg-amber)", "stroke-width": 3.5, "stroke-linecap": "round" });
      moveHandle(h1, toPx(M[0]), toPy(M[2]));
      moveHandle(h2, toPx(M[1]), toPy(M[3]));

      // Clean legend cards top-left & top-right
      ctx.shape(drawLayer, "rect", { x: 22, y: 18, width: 198, height: 52, rx: 12, fill: "var(--la-svg-panel)", stroke: "var(--la-svg-panel-stroke)", "stroke-width": 1.5 });
      ctx.shape(drawLayer, "text", { x: 34, y: 39, "font-size": 12.5, "font-weight": 900, fill: "var(--la-svg-mint)" }, "■ A then B = B·A");
      ctx.shape(drawLayer, "text", { x: 34, y: 58, "font-size": 12.5, "font-weight": 900, fill: "var(--la-svg-amber)" }, "┄ B then A = A·B");

      ctx.shape(drawLayer, "rect", { x: 422, y: 18, width: 196, height: 52, rx: 12, fill: "var(--la-svg-panel)", stroke: "var(--la-svg-panel-stroke)", "stroke-width": 1.5 });
      ctx.shape(drawLayer, "text", { x: 434, y: 39, "font-size": 12, "font-weight": 800, fill: "var(--la-svg-ink)" }, `Editing ${editTarget}: drag e₁, e₂`);
      ctx.shape(
        drawLayer,
        "text",
        { x: 434, y: 58, "font-size": 12, "font-weight": 800, fill: commutes ? "var(--la-svg-mint)" : "var(--la-svg-coral)" },
        commutes ? "AB = BA (Commutes!)" : `‖AB − BA‖ = ${fmt(diff, 2)}`,
      );

      ctx.status(
        commutes
          ? "✨ AB = BA here! Order gave the exact same house."
          : order === "both"
            ? "Solid B·A vs dashed A·B — order changes the shape!"
            : order === "BA"
              ? "A warps first (dotted), then B finishes B·A (mint)!"
              : "B warps first (dotted), then A finishes A·B (amber)!",
        commutes ? "good" : "",
      );

      const activeProd = order === "AB" ? AB : BA;
      addReadout(ctx, [
        ["Matrix A", `[${fmt(A[0], 1)}, ${fmt(A[1], 1)}; ${fmt(A[2], 1)}, ${fmt(A[3], 1)}]`, "var(--la-svg-blue)"],
        ["Matrix B", `[${fmt(B[0], 1)}, ${fmt(B[1], 1)}; ${fmt(B[2], 1)}, ${fmt(B[3], 1)}]`, "var(--la-svg-violet)"],
        [order === "AB" ? "Product AB" : "Product BA", `[${fmt(activeProd[0], 2)}, ${fmt(activeProd[1], 2)}; ${fmt(activeProd[2], 2)}, ${fmt(activeProd[3], 2)}]`, "var(--la-svg-mint)"],
        ["Gap ‖AB−BA‖", commutes ? "0.00 (Same!)" : fmt(diff, 2), commutes ? "var(--la-svg-mint)" : "var(--la-svg-coral)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "BA", label: "A→B (BA)" },
          { value: "AB", label: "B→A (AB)" },
          { value: "both", label: "Compare" },
        ],
        order,
        (v) => {
          order = v;
          ctx.sfx.whoosh();
          render();
        },
      ),
    ]);

    const editGroup = ctx.chipGroup(
      [
        { value: "A", label: "Drag A" },
        { value: "B", label: "Drag B" },
      ],
      editTarget,
      (v) => {
        editTarget = v;
        render();
      },
    );
    ctrlRow(ctx, [editGroup]);

    ctrlRow(ctx, [
      ctx.btn("Shear + 90°", () => {
        A = [1.0, 0.8, 0.0, 1.0];
        B = [0.0, -1.0, 1.0, 0.0];
        ctx.sfx.chime();
        render();
      }, { className: "la-btn-mint" }),
      ctx.btn("Stretch + Mirror", () => {
        A = [1.4, 0.0, 0.0, 0.7];
        B = [0.0, 1.0, 1.0, 0.0];
        ctx.sfx.chime();
        render();
      }, { className: "la-btn-amber" }),
      ctx.btn("Commute Pair", () => {
        const s = 0.7071;
        A = [1.2, 0.0, 0.0, 1.2];
        B = [s, -s, s, s];
        ctx.sfx.win();
        render();
      }, { className: "la-btn-sky" }),
    ]);

    render();
  }

  // 7. UG: Eigenvector Hunt (Av = λv)
  function mountEigenvectorHunt(ctx) {
    const svg = ctx.svg("Eigenvector hunt finding directions where Av aligns with v", "0 0 640 400");
    ctx.stage.append(svg);

    // Symmetric matrix [[1.6, 0.6], [0.6, 1.0]] -> eigenvalues ~ 1.97 (at ~31 deg) and ~ 0.63 (at ~121 deg)
    const A = [1.6, 0.6, 0.6, 1.0];
    let deg = 65;

    const ox = 320;
    const oy = 200;
    const sc = 86;
    const toPx = (x) => ox + x * sc;
    const toPy = (y) => oy - y * sc;

    const plotLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const vHandle = ctx.handle(handleLayer, ox + sc, oy, {
      color: "#0284c7",
      r: 13,
      label: "v",
      pulse: true,
      attrs: { "aria-label": "Rotate unit vector v to hunt for eigenvectors" },
      onDrag: {
        onMove: (px, py) => {
          deg = Math.round(((Math.atan2(oy - py, px - ox) * 180) / Math.PI + 360) % 360);
          render();
        },
      },
    });

    function render() {
      plotLayer.replaceChildren();
      ctx.shape(plotLayer, "circle", { cx: ox, cy: oy, r: sc, fill: "none", stroke: "var(--line-strong)", "stroke-width": 1.6, "stroke-dasharray": "5 5" });
      ctx.shape(plotLayer, "line", { x1: 68, y1: oy, x2: 572, y2: oy, stroke: "var(--line)", "stroke-width": 1.4 });
      ctx.shape(plotLayer, "line", { x1: ox, y1: 42, x2: ox, y2: 358, stroke: "var(--line)", "stroke-width": 1.4 });

      const th = (deg * Math.PI) / 180;
      const vx = Math.cos(th);
      const vy = Math.sin(th);
      const avx = A[0] * vx + A[1] * vy;
      const avy = A[2] * vx + A[3] * vy;

      // Collinearity measure |v x Av|
      const cross = vx * avy - vy * avx;
      const lambda = vx * avx + vy * avy;
      const aligned = Math.abs(cross) < 0.06;

      if (aligned) ctx.sfx.win();

      // Span ray of v
      ctx.shape(plotLayer, "line", { x1: toPx(-2.4 * vx), y1: toPy(-2.4 * vy), x2: toPx(2.4 * vx), y2: toPy(2.4 * vy), stroke: aligned ? "#15803d" : "var(--line-strong)", "stroke-width": aligned ? 2.5 : 1.5, "stroke-dasharray": "6 4" });

      ctx.shape(plotLayer, "line", { x1: ox, y1: oy, x2: toPx(avx), y2: toPy(avy), stroke: aligned ? "#15803d" : "#d97706", "stroke-width": 6, "stroke-linecap": "round" });
      ctx.shape(plotLayer, "line", { x1: ox, y1: oy, x2: toPx(vx), y2: toPy(vy), stroke: "#0284c7", "stroke-width": 4, "stroke-linecap": "round" });
      ctx.shape(plotLayer, "circle", { cx: toPx(avx), cy: toPy(avy), r: 6.5, fill: aligned ? "#15803d" : "#d97706" });

      moveHandle(vHandle, toPx(vx), toPy(vy));

      ctx.status(
        aligned
          ? `🎯 Eigenvector locked at ${deg}°! Av = ${fmt(lambda, 2)}·v (no twist, pure stretch)!`
          : `Rotate blue v until orange Av lines up on the exact same ray!`,
        aligned ? "good" : "",
      );

      addReadout(ctx, [
        ["Angle θ", `${deg}°`],
        ["Rayleigh Ratio λ", fmt(lambda, 3), aligned ? "#15803d" : "#0284c7"],
        ["Twist |v × Av|", fmt(Math.abs(cross), 3), aligned ? "#15803d" : "#dc2626"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Snap v₁ (32°)", () => {
        deg = 32;
        ctx.sfx.win();
        render();
      }, { primary: true }),
      ctx.btn("Snap v₂ (122°)", () => {
        deg = 122;
        ctx.sfx.win();
        render();
      }, { className: "la-btn-sky" }),
    ]);

    render();
  }

  // 8. UG: Gaussian Elimination & RREF Pivoter
  function mountRrefPivoter(ctx) {
    const svg = ctx.svg("Gaussian elimination row operations reducing 2x2 matrix to identity", "0 0 640 400");
    ctx.stage.append(svg);

    let step = 0;
    const states = [
      { label: "Start: 2×2 Matrix A", m: [[2, 4], [1, 5]], note: "Target: reduce A to Identity I = [[1,0],[0,1]]." },
      { label: "Step 1: R₁ ← ½ R₁ (Pivot = 1)", m: [[1, 2], [1, 5]], note: "Scale row 1 so top-left pivot becomes 1." },
      { label: "Step 2: R₂ ← R₂ − R₁ (Clear below)", m: [[1, 2], [0, 3]], note: "Eliminate the entry below pivot 1." },
      { label: "Step 3: R₂ ← ⅓ R₂ (Second pivot = 1)", m: [[1, 2], [0, 1]], note: "Normalize row 2 so second pivot becomes 1." },
      { label: "Step 4: R₁ ← R₁ − 2 R₂ (RREF = I!)", m: [[1, 0], [0, 1]], note: "Back-substitute above pivot 2 to reach Identity I!" },
    ];

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });

    function render() {
      drawLayer.replaceChildren();
      const s = states[step];
      const [[a, b], [c, d]] = s.m;

      // Left: Large live 2x2 Matrix bracket display
      ctx.shape(drawLayer, "rect", { x: 56, y: 68, width: 236, height: 220, rx: 18, fill: "var(--surface-lowest)", stroke: step === 4 ? "#15803d" : "#0284c7", "stroke-width": 2.5 });
      ctx.shape(drawLayer, "text", { x: 174, y: 100, "text-anchor": "middle", "font-size": 14, "font-weight": 900, fill: "var(--muted)" }, s.label);

      const vals = [
        [a, 124, 166],
        [b, 224, 166],
        [c, 124, 238],
        [d, 224, 238],
      ];
      for (const [val, vx, vy] of vals) {
        ctx.shape(drawLayer, "rect", { x: vx - 36, y: vy - 28, width: 72, height: 48, rx: 10, fill: step === 4 ? "#d4f3e5" : "#d9effd" });
        ctx.shape(drawLayer, "text", { x: vx, y: vy + 4, "text-anchor": "middle", "font-size": 22, "font-weight": 900, fill: "var(--ink)" }, fmt(val, val % 1 === 0 ? 0 : 1));
      }

      // Right: Row lines geometry (ax + by = 1 and cx + dy = 1 or row vectors)
      const ox = 446;
      const oy = 216;
      const sc = 24;
      ctx.shape(drawLayer, "rect", { x: 316, y: 68, width: 268, height: 220, rx: 18, fill: "var(--surface-lowest)", stroke: "var(--line-strong)" });
      ctx.shape(drawLayer, "line", { x1: 332, y1: oy, x2: 568, y2: oy, stroke: "var(--line-strong)", "stroke-width": 1.4 });
      ctx.shape(drawLayer, "line", { x1: ox, y1: 86, x2: ox, y2: 274, stroke: "var(--line-strong)", "stroke-width": 1.4 });

      // Row 1 vector & Row 2 vector
      ctx.shape(drawLayer, "line", { x1: ox, y1: oy, x2: ox + a * sc, y2: oy - b * sc, stroke: "#0284c7", "stroke-width": 4.5, "stroke-linecap": "round" });
      ctx.shape(drawLayer, "circle", { cx: ox + a * sc, cy: oy - b * sc, r: 6, fill: "#0284c7" });
      ctx.shape(drawLayer, "line", { x1: ox, y1: oy, x2: ox + c * sc, y2: oy - d * sc, stroke: "#d97706", "stroke-width": 4.5, "stroke-linecap": "round" });
      ctx.shape(drawLayer, "circle", { cx: ox + c * sc, cy: oy - d * sc, r: 6, fill: "#d97706" });
      ctx.shape(drawLayer, "text", { x: 450, y: 316, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--muted)" }, "Row Vectors (Blue = R₁, Gold = R₂)");

      ctx.status(s.note, step === 4 ? "good" : "");
      addReadout(ctx, [
        ["RREF Progress", `${step} / 4`, step === 4 ? "#15803d" : "#0284c7"],
        ["Row 1", `[${fmt(a, 1)}, ${fmt(b, 1)}]`, "#0284c7"],
        ["Row 2", `[${fmt(c, 1)}, ${fmt(d, 1)}]`, "#d97706"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("◀ Undo Step", () => {
        step = Math.max(0, step - 1);
        ctx.sfx.pop();
        render();
      }, { className: "la-btn-sky" }),
      ctx.btn("Step RREF ▶", () => {
        step = Math.min(4, step + 1);
        if (step === 4) ctx.sfx.win();
        else ctx.sfx.chime();
        render();
      }, { primary: true }),
      ctx.btn("↺ Reset", () => {
        step = 0;
        ctx.sfx.pop();
        render();
      }),
    ]);

    render();
  }

  // 9. MS: Gram-Schmidt Orthogonalizer
  function mountGramSchmidt(ctx) {
    const svg = ctx.svg("Gram-Schmidt orthogonalization subtracting projection component", "0 0 640 400");
    ctx.stage.append(svg);

    const v1 = [2.2, 0.4];
    let v2 = [1.4, 1.9];
    let showOrthonormal = true;

    const ox = 240;
    const oy = 256;
    const sc = 68;
    const toPx = (x) => ox + x * sc;
    const toPy = (y) => oy - y * sc;

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const h2 = ctx.handle(handleLayer, toPx(v2[0]), toPy(v2[1]), {
      color: "#d97706",
      r: 13,
      label: "v₂",
      pulse: true,
      attrs: { "aria-label": "Drag skewed vector v2" },
      onDrag: {
        onMove: (px, py) => {
          v2 = [
            clamp(Math.round(((px - ox) / sc) * 10) / 10, -1.6, 3.0),
            clamp(Math.round(((oy - py) / sc) * 10) / 10, 0.4, 2.8),
          ];
          ctx.sfx.tone(280 + v2[1] * 60, 0.05);
          render();
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      ctx.shape(drawLayer, "line", { x1: 68, y1: oy, x2: 572, y2: oy, stroke: "var(--line-strong)", "stroke-width": 1.6 });
      ctx.shape(drawLayer, "line", { x1: ox, y1: 42, x2: ox, y2: 358, stroke: "var(--line-strong)", "stroke-width": 1.6 });

      const v1Norm = Math.hypot(v1[0], v1[1]);
      const q1 = [v1[0] / v1Norm, v1[1] / v1Norm];
      const dot = v2[0] * q1[0] + v2[1] * q1[1];
      const proj = [dot * q1[0], dot * q1[1]];
      const w2 = [v2[0] - proj[0], v2[1] - proj[1]];
      const w2Norm = Math.hypot(w2[0], w2[1]) || 1;
      const q2 = [w2[0] / w2Norm, w2[1] / w2Norm];

      // Draw v1, v2, projection, and orthogonal w2
      ctx.shape(drawLayer, "line", { x1: ox, y1: oy, x2: toPx(v1[0]), y2: toPy(v1[1]), stroke: "#0284c7", "stroke-width": 4 });
      ctx.shape(drawLayer, "line", { x1: ox, y1: oy, x2: toPx(v2[0]), y2: toPy(v2[1]), stroke: "#d97706", "stroke-width": 3.5, "stroke-dasharray": "6 4" });
      ctx.shape(drawLayer, "line", { x1: ox, y1: oy, x2: toPx(proj[0]), y2: toPy(proj[1]), stroke: "#94a3b8", "stroke-width": 5 });
      ctx.shape(drawLayer, "line", { x1: toPx(proj[0]), y1: toPy(proj[1]), x2: toPx(v2[0]), y2: toPy(v2[1]), stroke: "#dc2626", "stroke-width": 2, "stroke-dasharray": "4 4" });
      ctx.shape(drawLayer, "line", { x1: ox, y1: oy, x2: toPx(w2[0]), y2: toPy(w2[1]), stroke: "#0f6e56", "stroke-width": 4.5 });

      if (showOrthonormal) {
        // Unit square (q1, q2)
        const p0 = [toPx(0), toPy(0)];
        const p1 = [toPx(q1[0]), toPy(q1[1])];
        const p12 = [toPx(q1[0] + q2[0]), toPy(q1[1] + q2[1])];
        const p2 = [toPx(q2[0]), toPy(q2[1])];
        ctx.shape(drawLayer, "polygon", { points: [p0, p1, p12, p2].map((p) => p.join(",")).join(" "), fill: "#a7f3d0", "fill-opacity": 0.65, stroke: "#0f6e56", "stroke-width": 2.5 });
      }

      moveHandle(h2, toPx(v2[0]), toPy(v2[1]));

      ctx.status(`Subtract q₁ shadow to get orthogonal w₂ and unit (q₁, q₂)!`);
      addReadout(ctx, [
        ["Unit Basis q₁", `(${fmt(q1[0], 2)}, ${fmt(q1[1], 2)})`, "#0284c7"],
        ["Unit Basis q₂", `(${fmt(q2[0], 2)}, ${fmt(q2[1], 2)})`, "#0f6e56"],
        ["Check q₁ · q₂", fmt(q1[0] * q2[0] + q1[1] * q2[1], 3), "#15803d"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Toggle Unit Square", () => {
        showOrthonormal = !showOrthonormal;
        ctx.sfx.pop();
        render();
      }, { className: "la-btn-mint" }),
      ctx.btn("Reset Skewed v₂", () => {
        v2 = [1.4, 1.9];
        ctx.sfx.chime();
        render();
      }, { className: "la-btn-amber" }),
    ]);

    render();
  }

  // 10. MS: SVD 3-Stage Morph (V^T -> Σ -> U)
  function mountSvdMorph(ctx) {
    const svg = ctx.svg("SVD 3-stage geometric morph V^T then Sigma then U", "0 0 640 400");
    ctx.stage.append(svg);

    let stageIdx = 3; // 0: Input Circle, 1: V^T rotate, 2: Sigma stretch, 3: U rotate
    const thV = -0.55;
    const s1 = 1.9;
    const s2 = 0.75;
    const thU = 0.45;

    function rot(th) {
      return [Math.cos(th), -Math.sin(th), Math.sin(th), Math.cos(th)];
    }
    function mul(B, A) {
      return [
        B[0] * A[0] + B[1] * A[2],
        B[0] * A[1] + B[1] * A[3],
        B[2] * A[0] + B[3] * A[2],
        B[2] * A[1] + B[3] * A[3],
      ];
    }

    const Vt = rot(thV);
    const Sig = [s1, 0, 0, s2];
    const U = rot(thU);
    const stageMatrices = [
      { label: "0. Unit Circle (Input)", m: [1, 0, 0, 1], color: "#64748b" },
      { label: "1. Apply Vᵀ (Rotate Input)", m: Vt, color: "#0284c7" },
      { label: "2. Apply Σ (Stretch Axes)", m: mul(Sig, Vt), color: "#d97706" },
      { label: "3. Apply U (Rotate Output)", m: mul(U, mul(Sig, Vt)), color: "#0f6e56" },
    ];

    const ox = 320;
    const oy = 200;
    const sc = 76;
    const toPx = (x) => ox + x * sc;
    const toPy = (y) => oy - y * sc;

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });

    function render() {
      drawLayer.replaceChildren();
      ctx.shape(drawLayer, "line", { x1: 68, y1: oy, x2: 572, y2: oy, stroke: "var(--line-strong)", "stroke-width": 1.6 });
      ctx.shape(drawLayer, "line", { x1: ox, y1: 42, x2: ox, y2: 358, stroke: "var(--line-strong)", "stroke-width": 1.6 });

      const st = stageMatrices[stageIdx];
      const [a, b, c, d] = st.m;

      // Reference circle
      ctx.shape(drawLayer, "circle", { cx: ox, cy: oy, r: sc, fill: "none", stroke: "#94a3b8", "stroke-width": 1.6, "stroke-dasharray": "5 5" });

      // Ellipse / transformed circle
      const pts = [];
      for (let i = 0; i <= 72; i++) {
        const t = (i / 72) * Math.PI * 2;
        const x = Math.cos(t);
        const y = Math.sin(t);
        pts.push([toPx(a * x + b * y), toPy(c * x + d * y)]);
      }
      ctx.shape(drawLayer, "path", { d: pathFromPoints(pts) + " Z", fill: st.color, "fill-opacity": 0.22, stroke: st.color, "stroke-width": 4 });

      // Right singular input vectors mapped through current stage
      const v1 = [Math.cos(-thV), Math.sin(-thV)];
      const v2 = [-Math.sin(-thV), Math.cos(-thV)];
      const mv1 = [a * v1[0] + b * v1[1], c * v1[0] + d * v1[1]];
      const mv2 = [a * v2[0] + b * v2[1], c * v2[0] + d * v2[1]];

      ctx.shape(drawLayer, "line", { x1: ox, y1: oy, x2: toPx(mv1[0]), y2: toPy(mv1[1]), stroke: "#0284c7", "stroke-width": 4.5, "stroke-linecap": "round" });
      ctx.shape(drawLayer, "line", { x1: ox, y1: oy, x2: toPx(mv2[0]), y2: toPy(mv2[1]), stroke: "#d97706", "stroke-width": 4.5, "stroke-linecap": "round" });

      ctx.shape(drawLayer, "text", { x: 86, y: 68, "font-size": 15, "font-weight": 900, fill: st.color }, st.label);

      ctx.status(`SVD = Rotate (Vᵀ) → Stretch (Σ: ${s1}, ${s2}) → Rotate (U)!`);
      addReadout(ctx, [
        ["Active Stage", `${stageIdx} / 3`, st.color],
        ["Singular Values", `σ₁ = ${s1}, σ₂ = ${s2}`],
        ["Current Matrix", `[${fmt(a)}, ${fmt(b)}; ${fmt(c)}, ${fmt(d)}]`],
      ]);
    }

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "0", label: "0: Circle" },
          { value: "1", label: "1: Vᵀ" },
          { value: "2", label: "2: Σ·Vᵀ" },
          { value: "3", label: "3: U·Σ·Vᵀ" },
        ],
        String(stageIdx),
        (v) => {
          stageIdx = Number(v);
          ctx.sfx.whoosh();
          render();
        },
      ),
    ]);

    render();
  }

  // 10b. MS: Householder Mirror & QR R-Zeroing
  function mountQrHouseholder(ctx) {
    const svg = ctx.svg("Householder reflection hyperplane zeroing subdiagonal entry for QR factorization", "0 0 640 400");
    ctx.stage.append(svg);

    let x = [1.5, 1.4];
    const yCol = [0.7, 1.7]; // fixed 2nd column of A = [x y] to illustrate QR upper triangle
    let targetSign = 1; // +1 for +||x||e1, -1 for -||x||e1
    let autoMirror = true;
    let mirrorLineAng = Math.PI / 4; // angle of mirror hyperplane line when free-dragged
    let showV = true;

    const ox = 208;
    const oy = 204;
    const sc = 56;
    const toPx = (vx) => ox + vx * sc;
    const toPy = (vy) => oy - vy * sc;

    const plotLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    function clampX(nx, ny) {
      let cx = clamp(Math.round(nx * 10) / 10, -2.0, 2.0);
      let cy = clamp(Math.round(ny * 10) / 10, -1.8, 1.8);
      const len = Math.hypot(cx, cy);
      if (len < 0.4) {
        const ang = len > 1e-6 ? Math.atan2(cy, cx) : Math.PI / 4;
        cx = Math.round(0.4 * Math.cos(ang) * 10) / 10;
        cy = Math.round(0.4 * Math.sin(ang) * 10) / 10;
        if (Math.hypot(cx, cy) < 0.4) cx = cx >= 0 ? 0.4 : -0.4;
      }
      return [cx, cy];
    }

    const xHandle = ctx.handle(handleLayer, toPx(x[0]), toPy(x[1]), {
      color: "var(--la-svg-blue)",
      r: 13,
      hitR: 26,
      label: "x",
      pulse: true,
      attrs: { "aria-label": "Drag input vector x" },
      onDrag: {
        onMove: (px, py) => {
          x = clampX((px - ox) / sc, (oy - py) / sc);
          ctx.sfx.tone(240 + Math.hypot(x[0], x[1]) * 65, 0.05);
          render();
        },
      },
    });

    const mHandle = ctx.handle(handleLayer, ox + 100, oy - 60, {
      color: "var(--la-svg-violet)",
      r: 11,
      hitR: 24,
      label: "m",
      attrs: { "aria-label": "Drag reflection mirror hyperplane" },
      onDrag: {
        onMove: (px, py) => {
          autoMirror = false;
          mirrorLineAng = Math.atan2(oy - py, px - ox);
          ctx.sfx.tone(330, 0.04);
          render();
        },
      },
    });

    function render() {
      plotLayer.replaceChildren();
      const normX = Math.max(0.4, Math.hypot(x[0], x[1]));
      const target = [targetSign * normX, 0];

      // Compute mirror normal u and Householder matrix H = I - 2uu^T
      let v = [x[0] - target[0], x[1] - target[1]];
      let u = [0, 0];
      let vNorm = Math.hypot(v[0], v[1]);
      let H = [
        [1, 0],
        [0, 1],
      ];

      if (autoMirror) {
        if (vNorm >= 1e-6) {
          u = [v[0] / vNorm, v[1] / vNorm];
          H = [
            [1 - 2 * u[0] * u[0], -2 * u[0] * u[1]],
            [-2 * u[0] * u[1], 1 - 2 * u[1] * u[1]],
          ];
          mirrorLineAng = Math.atan2(u[0], -u[1]);
        } else {
          // x already equals target: mirror is along x1-axis (u = [0, 1]) and H = I
          u = [0, 1];
          mirrorLineAng = 0;
        }
      } else {
        // Free mirror angle: unit normal is perpendicular to mirror line
        u = [-Math.sin(mirrorLineAng), Math.cos(mirrorLineAng)];
        H = [
          [1 - 2 * u[0] * u[0], -2 * u[0] * u[1]],
          [-2 * u[0] * u[1], 1 - 2 * u[1] * u[1]],
        ];
        v = [u[0], u[1]];
        vNorm = 1;
      }

      const hx = [H[0][0] * x[0] + H[0][1] * x[1], H[1][0] * x[0] + H[1][1] * x[1]];
      const hy = [H[0][0] * yCol[0] + H[0][1] * yCol[1], H[1][0] * yCol[0] + H[1][1] * yCol[1]];
      const zeroed = Math.abs(hx[1]) < 0.03;

      // Left plane frame & axes
      ctx.shape(plotLayer, "rect", { x: 26, y: 26, width: 368, height: 348, rx: 18, fill: "var(--la-svg-panel)", stroke: "var(--la-svg-panel-stroke)", "stroke-width": 1.5 });
      ctx.shape(plotLayer, "line", { x1: 44, y1: oy, x2: 376, y2: oy, stroke: "var(--la-svg-grid)", "stroke-width": 1.8 });
      ctx.shape(plotLayer, "line", { x1: ox, y1: 42, x2: ox, y2: 360, stroke: "var(--la-svg-grid)", "stroke-width": 1.8 });

      // Norm preservation circle (radius ||x||, clamped inside plane)
      ctx.shape(plotLayer, "circle", { cx: ox, cy: oy, r: Math.min(156, normX * sc), fill: "none", stroke: "var(--la-svg-grid)", "stroke-width": 1.8, "stroke-dasharray": "5 5" });

      // Reflection hyperplane mirror line (clipped cleanly to radius 2.55)
      const mRad = 2.55;
      const mx = Math.cos(mirrorLineAng) * mRad;
      const my = Math.sin(mirrorLineAng) * mRad;
      ctx.shape(plotLayer, "line", {
        x1: clamp(toPx(-mx), 42, 378),
        y1: clamp(toPy(-my), 40, 360),
        x2: clamp(toPx(mx), 42, 378),
        y2: clamp(toPy(my), 40, 360),
        stroke: "var(--la-svg-violet)",
        "stroke-width": 4,
        "stroke-dasharray": "8 5",
      });

      // Target slot on x1 axis
      ctx.shape(plotLayer, "circle", { cx: toPx(target[0]), cy: toPy(0), r: 6.5, fill: "none", stroke: "var(--la-svg-mint)", "stroke-width": 2.5 });

      // Optional difference vector v = x - target & reflection bounce line x -> Hx
      if (showV && vNorm >= 1e-6 && autoMirror) {
        ctx.shape(plotLayer, "line", {
          x1: toPx(target[0]),
          y1: toPy(target[1]),
          x2: toPx(x[0]),
          y2: toPy(x[1]),
          stroke: "var(--la-svg-amber)",
          "stroke-width": 2.5,
          "stroke-dasharray": "5 4",
        });
      }
      ctx.shape(plotLayer, "line", {
        x1: toPx(x[0]),
        y1: toPy(x[1]),
        x2: toPx(hx[0]),
        y2: toPy(hx[1]),
        stroke: "var(--la-svg-muted)",
        "stroke-width": 1.8,
        "stroke-dasharray": "3 3",
      });

      // Vectors x (blue) and Hx (mint)
      ctx.shape(plotLayer, "line", { x1: ox, y1: oy, x2: toPx(x[0]), y2: toPy(x[1]), stroke: "var(--la-svg-blue)", "stroke-width": 4.5, "stroke-linecap": "round" });
      ctx.shape(plotLayer, "line", { x1: ox, y1: oy, x2: toPx(hx[0]), y2: toPy(hx[1]), stroke: "var(--la-svg-mint)", "stroke-width": 5, "stroke-linecap": "round" });
      ctx.shape(plotLayer, "circle", { cx: toPx(hx[0]), cy: toPy(hx[1]), r: 6, fill: "var(--la-svg-mint)" });

      // Labels for Hx and Mirror
      const hx1Clean = Math.abs(hx[1]) < 1e-6 ? 0 : hx[1];
      const hxLblX = clamp(toPx(hx[0]), 66, 352);
      const hxLblY = clamp(toPy(hx1Clean) + (hx1Clean >= 0 ? 22 : -14), 52, 354);
      ctx.shape(plotLayer, "text", { x: hxLblX, y: hxLblY, "text-anchor": "middle", "font-size": 12.5, "font-weight": 900, fill: "var(--la-svg-mint)" }, `Hx = (${fmt(hx[0], 1)}, ${fmt(hx1Clean, 1)})`);

      const mHandleX = clamp(toPx(Math.cos(mirrorLineAng) * 1.9), 50, 370);
      const mHandleY = clamp(toPy(Math.sin(mirrorLineAng) * 1.9), 48, 352);
      moveHandle(xHandle, toPx(x[0]), toPy(x[1]));
      moveHandle(mHandle, mHandleX, mHandleY);

      // Right card: H matrix & R = H*[x y] subdiagonal zeroing
      ctx.shape(plotLayer, "rect", { x: 406, y: 26, width: 208, height: 348, rx: 18, fill: "var(--la-svg-panel)", stroke: "var(--la-svg-panel-stroke)", "stroke-width": 1.5 });
      ctx.shape(plotLayer, "text", { x: 510, y: 54, "text-anchor": "middle", "font-size": 13.5, "font-weight": 900, fill: "var(--la-svg-ink)" }, "H = I − 2vvᵀ / ‖v‖²");

      const hCells = [
        [H[0][0], 462, 102],
        [H[0][1], 558, 102],
        [H[1][0], 462, 150],
        [H[1][1], 558, 150],
      ];
      for (const [val, cx, cy] of hCells) {
        ctx.shape(plotLayer, "rect", { x: cx - 38, y: cy - 22, width: 76, height: 38, rx: 9, fill: "var(--la-svg-violet-fill)" });
        ctx.shape(plotLayer, "text", { x: cx, y: cy + 3, "text-anchor": "middle", "font-size": 15, "font-weight": 900, fill: "var(--la-svg-ink)" }, fmt(val, 2));
      }

      ctx.shape(plotLayer, "text", { x: 510, y: 208, "text-anchor": "middle", "font-size": 13.5, "font-weight": 900, fill: "var(--la-svg-ink)" }, "R = H · [ x   y ]");
      const rCells = [
        [hx[0], 462, 256, "var(--la-svg-mint-fill)", "var(--la-svg-mint-ink)"],
        [hy[0], 558, 256, "var(--la-svg-blue-fill)", "var(--la-svg-ink)"],
        [hx1Clean, 462, 304, zeroed ? "var(--la-svg-mint-fill)" : "var(--la-svg-coral-fill)", zeroed ? "var(--la-svg-mint-ink)" : "var(--la-svg-coral-ink)"],
        [hy[1], 558, 304, "var(--la-svg-blue-fill)", "var(--la-svg-ink)"],
      ];
      for (const [val, cx, cy, bg, fg] of rCells) {
        ctx.shape(plotLayer, "rect", { x: cx - 38, y: cy - 22, width: 76, height: 38, rx: 9, fill: bg });
        ctx.shape(plotLayer, "text", { x: cx, y: cy + 3, "text-anchor": "middle", "font-size": 15, "font-weight": 900, fill: fg }, fmt(val, 2));
      }

      ctx.shape(
        plotLayer,
        "text",
        { x: 510, y: 356, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: zeroed ? "var(--la-svg-mint)" : "var(--la-svg-coral)" },
        zeroed ? "✓ Subdiagonal R₂₁ = 0.00!" : "R₂₁ ≠ 0 (tilt mirror to aim!)",
      );

      const isZeroV = autoMirror && vNorm < 1e-6;
      ctx.status(
        isZeroV
          ? "‖v‖ = 0: x is on target, so H = I cleanly (no 0/0)!"
          : zeroed
            ? `💎 Mirror maps x to (${fmt(hx[0], 1)}, 0) — R₂₁ = 0.00!`
            : `Free mirror: R₂₁ = ${fmt(hx[1], 2)}. Tap Snap Householder v!`,
        zeroed ? "good" : "warn",
      );

      addReadout(ctx, [
        ["Input x (‖x‖≥0.4)", `(${fmt(x[0], 1)}, ${fmt(x[1], 1)}) · ‖x‖=${fmt(normX, 2)}`, "var(--la-svg-blue)"],
        ["Reflected Hx", `(${fmt(hx[0], 2)}, ${fmt(hx[1], 2)})`, zeroed ? "var(--la-svg-mint)" : "var(--la-svg-coral)"],
        ["Mirror Mode", autoMirror ? (isZeroV ? "H = I (‖v‖=0)" : "Householder v") : "Free Tilt (m)", "var(--la-svg-violet)"],
      ]);
    }

    const signGroup = ctx.chipGroup(
      [
        { value: "1", label: "Target +‖x‖e₁" },
        { value: "-1", label: "Target −‖x‖e₁" },
      ],
      String(targetSign),
      (val) => {
        targetSign = Number(val);
        autoMirror = true;
        ctx.sfx.win();
        render();
      },
    );
    ctrlRow(ctx, [signGroup]);

    ctrlRow(ctx, [
      ctx.btn("Snap Householder v", () => {
        autoMirror = true;
        ctx.sfx.win();
        render();
      }, { primary: true }),
      ctx.btn("Toggle v", () => {
        showV = !showV;
        ctx.sfx.pop();
        render();
      }, { className: "la-btn-amber" }),
      ctx.btn("Test ‖v‖→0", () => {
        x = [1.6, 0.0];
        targetSign = 1;
        signGroup.setValue("1");
        autoMirror = true;
        ctx.sfx.chime();
        render();
      }, { className: "la-btn-violet" }),
    ]);

    render();
  }

  // 11. PhD: PCA Variance Ellipsoid
  function mountPcaEllipsoid(ctx) {
    const svg = ctx.svg("Principal Component Analysis projection maximizing variance", "0 0 640 400");
    ctx.stage.append(svg);

    // Deterministic tilted cloud
    const pts = [
      [-1.8, -1.1], [-1.5, -0.7], [-1.2, -0.9], [-0.9, -0.3], [-0.6, -0.6],
      [-0.3, -0.1], [0.1, 0.2], [0.4, 0.1], [0.7, 0.5], [1.0, 0.4],
      [1.3, 0.9], [1.6, 0.8], [1.9, 1.2], [-0.8, -0.8], [0.5, 0.7],
    ];
    let deg = 30; // optimal principal axis ~31 deg

    const ox = 320;
    const oy = 200;
    const sc = 76;
    const toPx = (x) => ox + x * sc;
    const toPy = (y) => oy - y * sc;

    const plotLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const axisHandle = ctx.handle(handleLayer, toPx(2.2), oy, {
      color: "#6d28d9",
      r: 13,
      label: "u",
      pulse: true,
      attrs: { "aria-label": "Rotate PCA projection axis u" },
      onDrag: {
        onMove: (px, py) => {
          deg = Math.round(((Math.atan2(oy - py, px - ox) * 180) / Math.PI + 360) % 360);
          render();
        },
      },
    });

    function render() {
      plotLayer.replaceChildren();
      const th = (deg * Math.PI) / 180;
      const ux = Math.cos(th);
      const uy = Math.sin(th);

      ctx.shape(plotLayer, "line", { x1: toPx(-2.6 * ux), y1: toPy(-2.6 * uy), x2: toPx(2.6 * ux), y2: toPy(2.6 * uy), stroke: "#6d28d9", "stroke-width": 4 });

      let varProj = 0;
      let resErr = 0;
      for (const [x, y] of pts) {
        const proj = x * ux + y * uy;
        const pxProj = proj * ux;
        const pyProj = proj * uy;
        varProj += proj * proj;
        resErr += (x - pxProj) ** 2 + (y - pyProj) ** 2;

        ctx.shape(plotLayer, "line", { x1: toPx(x), y1: toPy(y), x2: toPx(pxProj), y2: toPy(pyProj), stroke: "#dc2626", "stroke-width": 1.6, opacity: 0.55 });
        ctx.shape(plotLayer, "circle", { cx: toPx(pxProj), cy: toPy(pyProj), r: 4, fill: "#6d28d9" });
        ctx.shape(plotLayer, "circle", { cx: toPx(x), cy: toPy(y), r: 5.5, fill: "#0284c7" });
      }
      varProj /= pts.length;
      resErr /= pts.length;
      const totalVar = varProj + resErr;
      const capturePct = (varProj / (totalVar || 1)) * 100;

      moveHandle(axisHandle, toPx(2.3 * ux), toPy(2.3 * uy));

      ctx.status(
        capturePct > 94
          ? `✨ PC₁ found! Axis ${deg}° captures ${fmt(capturePct, 1)}% of all variance and minimizes red residuals!`
          : `Rotate purple axis u to maximize projected variance (${fmt(capturePct, 1)}%)!`,
        capturePct > 94 ? "good" : "",
      );

      addReadout(ctx, [
        ["Axis Angle", `${deg}°`, "#6d28d9"],
        ["Projected Variance", fmt(varProj, 3), "#0f6e56"],
        ["Residual Error", fmt(resErr, 3), "#dc2626"],
        ["Variance Kept", `${fmt(capturePct, 1)}%`, capturePct > 94 ? "#15803d" : "#0284c7"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Snap Principal PC₁ (31°)", () => {
        deg = 31;
        ctx.sfx.win();
        render();
      }, { primary: true }),
      ctx.btn("Orthogonal PC₂ (121°)", () => {
        deg = 121;
        ctx.sfx.pop();
        render();
      }, { className: "la-btn-amber" }),
    ]);

    render();
  }

  // 12. PhD: Markov Chain & PageRank Stationary Vector
  function mountMarkovPageRank(ctx) {
    const svg = ctx.svg("3-node Markov chain and PageRank stationary eigenvector convergence", "0 0 640 400");
    ctx.stage.append(svg);

    // Column-stochastic transition matrix P (j -> i)
    // Stationary π = [0.40, 0.35, 0.25] approx for this ergodic chain
    const P = [
      [0.5, 0.3, 0.4],
      [0.3, 0.5, 0.3],
      [0.2, 0.2, 0.3],
    ];
    let dist = [1.0, 0.0, 0.0];
    let stepCount = 0;

    const nodes = [
      { label: "A", x: 174, y: 112, color: "#0284c7" },
      { label: "B", x: 466, y: 112, color: "#0f6e56" },
      { label: "C", x: 320, y: 274, color: "#d97706" },
    ];

    const drawLayer = ctx.shape(svg, "g", {});

    function stepMarkov(times = 1) {
      for (let t = 0; t < times; t++) {
        const next = [0, 0, 0];
        for (let i = 0; i < 3; i++) {
          for (let j = 0; j < 3; j++) {
            next[i] += P[i][j] * dist[j];
          }
        }
        dist = next;
        stepCount++;
      }
      ctx.sfx.chime();
      render();
    }

    function render() {
      drawLayer.replaceChildren();
      // Edges between A, B, C
      const pairs = [
        [0, 1], [1, 0],
        [0, 2], [2, 0],
        [1, 2], [2, 1],
      ];
      for (const [j, i] of pairs) {
        const n1 = nodes[j];
        const n2 = nodes[i];
        const dx = n2.x - n1.x;
        const dy = n2.y - n1.y;
        const len = Math.hypot(dx, dy) || 1;
        const nx = -dy / len;
        const ny = dx / len;
        const x1 = n1.x + nx * 12;
        const y1 = n1.y + ny * 12;
        const x2 = n2.x + nx * 12;
        const y2 = n2.y + ny * 12;
        ctx.shape(drawLayer, "line", { x1, y1, x2, y2, stroke: "var(--line-strong)", "stroke-width": 2.2 });
      }

      // Draw clickable nodes whose radius scales with probability mass
      nodes.forEach((nd, idx) => {
        const p = dist[idx];
        const rad = 24 + p * 34;
        const g = ctx.shape(drawLayer, "g", {
          style: "cursor:pointer",
          role: "button",
          tabindex: 0,
          "aria-label": `Start 100% probability at Node ${nd.label}`,
        });
        ctx.shape(g, "circle", { cx: nd.x, cy: nd.y, r: rad, fill: nd.color, "fill-opacity": 0.25, stroke: nd.color, "stroke-width": 3.5 });
        ctx.shape(g, "text", { x: nd.x, y: nd.y - 4, "text-anchor": "middle", "font-size": 17, "font-weight": 900, fill: nd.color, "pointer-events": "none" }, nd.label);
        ctx.shape(g, "text", { x: nd.x, y: nd.y + 16, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800, fill: "var(--ink)", "pointer-events": "none" }, `${fmt(p * 100, 1)}%`);
        g.addEventListener("click", () => {
          dist = [idx === 0 ? 1 : 0, idx === 1 ? 1 : 0, idx === 2 ? 1 : 0];
          stepCount = 0;
          ctx.sfx.pop();
          render();
        });
      });

      // Bottom probability bar chart
      const barBase = 354;
      nodes.forEach((nd, idx) => {
        const bx = 134 + idx * 142;
        const w = 96;
        ctx.shape(drawLayer, "rect", { x: bx, y: barBase - 18, width: w, height: 14, rx: 7, fill: "var(--surface-low)", stroke: "var(--line)" });
        ctx.shape(drawLayer, "rect", { x: bx, y: barBase - 18, width: w * dist[idx], height: 14, rx: 7, fill: nd.color });
      });

      // Check distance from P*dist
      const next = [0, 1, 2].map((i) => P[i][0] * dist[0] + P[i][1] * dist[1] + P[i][2] * dist[2]);
      const diff = Math.hypot(next[0] - dist[0], next[1] - dist[1], next[2] - dist[2]);

      ctx.status(
        diff < 0.002
          ? `✨ Stationary eigenvector π = Pπ reached in ${stepCount} steps!`
          : `Tap "Step P·v" (or tap a node to restart there) to watch P^k v converge!`,
        diff < 0.002 ? "good" : "",
      );
      addReadout(ctx, [
        ["Steps k", String(stepCount), "#0284c7"],
        ["State v = Pᵏv₀", `[${fmt(dist[0], 2)}, ${fmt(dist[1], 2)}, ${fmt(dist[2], 2)}]`, "#0f6e56"],
        ["Residual ‖Pv−v‖", fmt(diff, 4), diff < 0.002 ? "#15803d" : "#d97706"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Step P·v", () => stepMarkov(1), { primary: true }),
      ctx.btn("×10 Steps", () => stepMarkov(10), { className: "la-btn-sky" }),
      ctx.btn("Reset [1,0,0]", () => {
        dist = [1, 0, 0];
        stepCount = 0;
        ctx.sfx.pop();
        render();
      }, { className: "la-btn-amber" }),
    ]);

    render();
  }

  StemStudio.create({
    id: "linear_algebra",
    title: "Linear Algebra · Shape Machine",
    icon: "🔮",
    subtitle: "From stretching houses and signed determinants to eigenvectors, SVD, and PageRank.",
    help: "Drag handles to stretch, shear, flip orientation, hunt eigenvectors, step through SVD, and converge Markov chains!",
    chapters: [
      {
        id: "shape-machine",
        tier: "3-6",
        icon: "🔮",
        title: "Shape Machine",
        prompt: "Stretch, turn, mirror, or slant the little house — every corner obeys the same 2×2 rule!",
        speech: {
          en: "Put the little house through the shape machine to stretch, turn, mirror, or slant every corner together!",
          fr: "Passe la petite maison dans la machine à formes pour l'étirer, la tourner, la refléter ou l'incliner !",
          zh: "把小房子送进形状魔法机，拉长、旋转、镜像或倾斜，每个角落都按同一个矩阵规则变化！",
          yue: "將間屋仔放落形狀機，拉長、轉動、照鏡或者斜推，每個角都跟同一個矩陣規則變！",
        },
        biggerIdea: {
          summary:
            "A 2×2 linear matrix transforms every point (x, y) in lockstep, keeping straight lines straight and the origin fixed.",
          formula: "[x', y']ᵀ = [[a, b], [c, d]] [x, y]ᵀ",
          note: "Choose ✨ Mirror and tap the canvas to cycle vertical, horizontal, and diagonal mirror lines!",
        },
        mount: (ctx) => mountShapeMachine(wrapCtx(ctx)),
      },
      {
        id: "arrow-scaling-reflection",
        tier: "3-6",
        icon: "🏹",
        title: "Arrow Scaling & Reflection",
        prompt: "Drag arrow v and flip negative scalars — watch negative numbers turn arrows backward!",
        speech: {
          en: "Stretch an arrow longer, shrink it down to zero, or multiply by a negative number to flip it backward!",
          fr: "Allonge une flèche, réduis-la à zéro ou multiplie par un nombre négatif pour la retourner !",
          zh: "把箭头拉长、缩成零，或者乘以负数让它掉转方向！",
          yue: "將箭咀拉長、縮到變零，或者乘以負數等佢調轉頭！",
        },
        biggerIdea: {
          summary:
            "Scalar multiplication c·v scales length by |c| along the exact same line; negative scalars flip orientation 180°.",
          formula: "c · (x, y) = (cx, cy)",
          note: "Multiplying by 0 always sends any arrow straight to (0, 0).",
        },
        mount: (ctx) => mountArrowScaling(wrapCtx(ctx)),
      },
      {
        id: "determinant-area",
        tier: "7-12",
        icon: "🟩",
        title: "Determinant Signed Area Tile",
        prompt: "Drag basis columns e₁ and e₂ — watch area turn red when orientation flips inside-out!",
        speech: {
          en: "Move the two basis arrows and watch the determinant measure signed parallelogram area!",
          fr: "Déplace les deux vecteurs de base et regarde le déterminant mesurer l'aire orientée !",
          zh: "拖动两个基向量，看行列式如何精准度量平行四边形的有向面积！",
          yue: "拖動兩個基向量，睇下行列式點樣量度平行四邊形嘅有向面積！",
        },
        biggerIdea: {
          summary:
            "The determinant det([e₁ e₂]) equals the signed area of the image of the unit square: positive for counter-clockwise, negative when flipped, zero when flattened.",
          formula: "det([[a, b], [c, d]]) = ad − bc",
          note: "Tap Swap e₁ ↔ e₂ to watch the determinant negate instantaneously!",
        },
        mount: (ctx) => mountDeterminantTile(wrapCtx(ctx)),
      },
      {
        id: "linear-span",
        tier: "7-12",
        icon: "🌐",
        title: "2D Linear Span & Collinearity",
        prompt: "Drag v₂ onto v₁ — watch a whole 2D grid of combinations collapse onto a single line!",
        speech: {
          en: "Combine two arrows to reach points across the whole plane — unless they line up and collapse to one line!",
          fr: "Combine deux flèches pour couvrir tout le plan, sauf si elles s'alignent sur une seule droite !",
          zh: "用两个不共线的向量可以组合出整个平面，一旦共线就立刻坍缩成一条直线！",
          yue: "用兩個唔共線嘅向量可以砌出成個平面，一旦排成一條線就會縮成一維！",
        },
        biggerIdea: {
          summary:
            "All combinations c₁v₁ + c₂v₂ form the span. Two independent vectors span 2D; two collinear vectors are redundant and only span a 1D line.",
          formula: "Span(v₁, v₂) = { c₁v₁ + c₂v₂ : c₁, c₂ ∈ ℝ }",
          note: "Drag the purple sum handle around to read the exact coordinates (c₁, c₂)!",
        },
        mount: (ctx) => mountLinearSpan(wrapCtx(ctx)),
      },
      {
        id: "dot-product-shadow",
        tier: "hs",
        icon: "🔦",
        title: "Dot Product & Orthogonality",
        prompt: "Sweep vector b to 90° — watch its blue shadow vanish as a · b hits zero!",
        speech: {
          en: "Shine a light straight down onto vector a and watch the shadow shrink to zero at ninety degrees!",
          fr: "Projette l'ombre orthogonale sur le vecteur a et regarde le produit scalaire s'annuler à 90 degrés !",
          zh: "把向量 b 旋转到垂直位置，投影长度和点积会同时归零！",
          yue: "將向量 b 轉到九十度垂直，投影影子同點積都會一齊變零！",
        },
        biggerIdea: {
          summary:
            "The dot product a · b = |a||b| cos θ measures how much two vectors point together. Perpendicular vectors always satisfy a · b = 0.",
          formula: "a · b = a₁b₁ + a₂b₂ = |a||b| cos θ",
          note: "Orthogonality (a · b = 0) powers projections, Fourier waves, and least squares!",
        },
        mount: (ctx) => mountDotProductShadow(wrapCtx(ctx)),
      },
      {
        id: "rank-nullspace",
        tier: "hs",
        icon: "🕳️",
        title: "Rank, Nullspace & Collapse",
        prompt: "Squash 2D space onto a 1D line — drag v onto the purple nullspace ray where Av = 0!",
        speech: {
          en: "Squash the plane onto a line and hunt for the hidden nullspace ray of vectors that crush to zero!",
          fr: "Écrase le plan sur une droite et trouve le noyau des vecteurs envoyés sur zéro !",
          zh: "把二维平面压扁到一维直线，找到那条被矩阵压缩成零向量的零空间射线！",
          yue: "將二維平面壓扁成一條線，搵出條會被矩陣壓成零嘅零空間射線！",
        },
        biggerIdea: {
          summary:
            "Rank is the output dimension (column space); Nullity is the dimension of inputs crushed to 0 (nullspace). Together they always add up to input dimension.",
          formula: "Rank(A) + Nullity(A) = n",
          note: "Here in Rank 1 mode, every point (t, t) on the diagonal maps straight to (0, 0)!",
        },
        mount: (ctx) => mountRankNullspace(wrapCtx(ctx)),
      },
      {
        id: "matrix-compose-machine",
        tier: "hs",
        icon: "⚙️",
        title: "Matrix Composition: AB vs BA",
        prompt: "Flip the order between A then B and B then A — watch the little house land in two different places!",
        speech: {
          en: "Run the little house through machine A then B, and compare it with B then A! Order changes everything!",
          fr: "Passe la petite maison dans la machine A puis B, et compare avec B puis A : l'ordre change tout !",
          zh: "让小房子先经过矩阵 A 再经过 B，和先 B 再 A 比一比，矩阵乘法顺序不同结果也不一样！",
          yue: "等間屋仔先經過矩陣 A 再經過 B，同先 B 再 A 比較下，次序唔同結果都唔同！",
        },
        biggerIdea: {
          summary:
            "Composing two geometric moves means multiplying their matrices right-to-left: A first then B is B·A, while B first then A is A·B. Unlike regular numbers, usually AB ≠ BA!",
          formula: "B(A x) = (B·A) x,   in general  AB ≠ BA",
          note: "Try 'Compare' mode with Shear + 90° Turn, or click 'Commute Pair' to see special matrices where AB = BA!",
        },
        mount: (ctx) => mountMatrixComposeMachine(wrapCtx(ctx)),
      },
      {
        id: "eigenvector-hunt",
        tier: "ug",
        icon: "🧭",
        title: "Eigenvector Hunt (Av = λv)",
        prompt: "Rotate v until Av snaps onto the exact same ray — pure stretch with zero twist!",
        speech: {
          en: "Spin vector v around the circle until matrix A only stretches it without twisting its direction!",
          fr: "Fais tourner v jusqu'à ce que la matrice A l'étire sans changer sa direction : c'est un vecteur propre !",
          zh: "转动单位向量 v，当矩阵变换后的 Av 与 v 完全共线时，你就找到了特征向量！",
          yue: "轉動向量 v，當矩陣變換後嘅 Av 同 v 排成同一條線，你就搵到特徵向量！",
        },
        biggerIdea: {
          summary:
            "Most vectors get rotated by A. Special eigenvectors v stay on their own line: Av = λv, scaled only by their eigenvalue λ.",
          formula: "A v = λ v",
          note: "Symmetric matrices always have perpendicular real eigenvectors (here 32° and 122°)!",
        },
        mount: (ctx) => mountEigenvectorHunt(wrapCtx(ctx)),
      },
      {
        id: "rref-pivoter",
        tier: "ug",
        icon: "🔢",
        title: "Gaussian Elimination & RREF",
        prompt: "Step through live row operations turning matrix A into the clean Identity matrix I!",
        speech: {
          en: "Scale and subtract rows step by step until the messy matrix turns into the clean identity matrix!",
          fr: "Échelonne et soustrais les lignes étape par étape pour réduire la matrice jusqu'à l'identité !",
          zh: "一步步做初等行变换，把复杂矩阵化简为干净的单位矩阵 I！",
          yue: "一步步做初等行變換，將複雜矩陣化簡成乾淨嘅單位矩陣 I！",
        },
        biggerIdea: {
          summary:
            "Elementary row operations preserve solution sets while eliminating off-diagonal entries down to Reduced Row Echelon Form (RREF).",
          formula: "A  ──(row ops)──▶  I",
          note: "Every invertible 2×2 matrix reduces all the way to I; singular ones reveal a zero row!",
        },
        mount: (ctx) => mountRrefPivoter(wrapCtx(ctx)),
      },
      {
        id: "gram-schmidt",
        tier: "ms",
        icon: "📐",
        title: "Gram-Schmidt Orthogonalizer",
        prompt: "Drag skewed v₂ — watch projection subtraction square it up into unit basis (q₁, q₂)!",
        speech: {
          en: "Subtract the shadow along the first arrow to square up any tilted pair into an orthonormal basis!",
          fr: "Soustrais la projection le long du premier vecteur pour construire une base orthonormée carrée !",
          zh: "减去沿第一个方向的投影分量，施密特正交化就把斜基掰正成标准正交基！",
          yue: "減走沿住第一個方向嘅投影分量，施密特正交化就將斜基變返正交單位方格！",
        },
        biggerIdea: {
          summary:
            "Gram-Schmidt orthogonalizes any basis cleanly: subtract the parallel component w₂ = v₂ − (v₂·q₁)q₁, then divide by length to build QR factorization.",
          formula: "w₂ = v₂ − (v₂ · q₁) q₁,   q₂ = w₂ / ‖w₂‖",
          note: "Notice the dot product q₁ · q₂ stays 0.000 no matter where you drag v₂!",
        },
        mount: (ctx) => mountGramSchmidt(wrapCtx(ctx)),
      },
      {
        id: "svd-morph",
        tier: "ms",
        icon: "🌀",
        title: "SVD 3-Stage Morph (Vᵀ → Σ → U)",
        prompt: "Scrub through Stage 0 → 1 → 2 → 3 — see any matrix factor into rotate, stretch, rotate!",
        speech: {
          en: "Watch Singular Value Decomposition break a matrix into three clean moves: rotate, stretch, and rotate!",
          fr: "Observe la SVD décomposer toute matrice en trois gestes : rotation Vᵀ, étirement Σ et rotation U !",
          zh: "分三步看懂奇异值分解：先旋转 Vᵀ，再沿坐标轴拉伸 Σ，最后再旋转 U！",
          yue: "分三步睇明奇異值分解：先旋轉 Vᵀ，再沿坐標軸拉長 Σ，最後再旋轉 U！",
        },
        biggerIdea: {
          summary:
            "Every matrix A = U Σ Vᵀ maps a perpendicular grid (Vᵀ) to perpendicular principal axes (U) stretched by nonnegative singular values σ₁ ≥ σ₂.",
          formula: "A = U Σ Vᵀ",
          note: "SVD works for rectangular, singular, and noisy data matrices alike!",
        },
        mount: (ctx) => mountSvdMorph(wrapCtx(ctx)),
      },
      {
        id: "qr-householder-reflector",
        tier: "ms",
        icon: "💎",
        title: "Householder Mirror & QR R-Zeroing",
        prompt: "Drag vector x and aim the violet mirror — bounce x cleanly onto the horizontal axis to zero out R₂₁!",
        speech: {
          en: "Drag arrow x and bounce it across the Householder mirror straight onto the flat axis to zero out the bottom entry!",
          fr: "Déplace le vecteur x et reflète-le dans le miroir de Householder sur l'axe horizontal pour annuler R₂₁ !",
          zh: "拖动列向量 x，通过豪斯霍尔德镜面反射把它折到横轴上，把矩阵下对角元素精确清零！",
          yue: "拖動列向量 x，經豪斯霍爾德鏡面反射將佢摺落橫軸，將矩陣下對角元素精確清零！",
        },
        biggerIdea: {
          summary:
            "A Householder reflector H = I − 2vvᵀ/‖v‖² acts like an exact crystal mirror across the hyperplane v⊥. Choosing v = x − (±‖x‖e₁) bounces all of x onto the first axis, carving upper-triangular R in QR factorization without losing length or orthogonality!",
          formula: "v = x − (±‖x‖ e₁),   H = I − 2 v vᵀ / ‖v‖²,   H x = (±‖x‖, 0)ᵀ",
          note: "In numerical linear algebra, choosing sign −sign(x₁) avoids catastrophic cancellation when x is nearly aligned with +e₁; if ‖v‖ = 0 we cleanly return H = I.",
        },
        mount: (ctx) => mountQrHouseholder(wrapCtx(ctx)),
      },
      {
        id: "pca-variance",
        tier: "phd",
        icon: "📡",
        title: "PCA Variance Ellipsoid",
        prompt: "Rotate projection axis u — maximize projected variance and crush orthogonal residuals!",
        speech: {
          en: "Spin the axis through the data cloud to capture the most spread and shrink the red error bars!",
          fr: "Fais pivoter l'axe dans le nuage de points pour maximiser la variance projetée et minimiser les résidus !",
          zh: "旋转投影主轴穿过数据点云，找到投影方差最大、残差平方和最小的第一主成分！",
          yue: "轉動投影主軸穿過數據點雲，搵出保留最多變異數、誤差最小嘅主成分方向！",
        },
        biggerIdea: {
          summary:
            "Maximizing projected variance uᵀ C u equals minimizing orthogonal reconstruction error — solved by the top eigenvector of covariance matrix C.",
          formula: "max_{‖u‖=1} uᵀ C u = λ₁",
          note: "Projected variance + Residual error always equals total data variance (Pythagoras in ℝⁿ)!",
        },
        mount: (ctx) => mountPcaEllipsoid(wrapCtx(ctx)),
      },
      {
        id: "markov-pagerank",
        tier: "phd",
        icon: "🕸️",
        title: "Markov Chain & PageRank",
        prompt: "Step P·v or tap any node — watch probability settle to the stationary eigenvector π!",
        speech: {
          en: "Click Step P·v to watch surfers hop between nodes until the rank shares stop changing!",
          fr: "Clique sur Étape P·v pour voir la distribution converger vers le vecteur propre stationnaire de PageRank !",
          zh: "不断点击矩阵步进，马尔可夫链的状态分布会自动收敛到不动点主特征向量！",
          yue: "不斷點擊矩陣步進，馬可夫鏈嘅分佈會自動收斂到不動點特徵向量！",
        },
        biggerIdea: {
          summary:
            "For an irreducible aperiodic Markov matrix P, repeated power iteration vₖ₊₁ = P vₖ converges to the unique λ = 1 stationary eigenvector π regardless of starting node!",
          formula: "P π = π   (λ₁ = 1)",
          note: "Tap node A, B, or C to restart from 100% mass on any node and watch it settle to the same stationary distribution!",
        },
        mount: (ctx) => mountMarkovPageRank(wrapCtx(ctx)),
      },
    ],
  });

  document.title = "Linear Algebra · Shape Machine · Baby Apps";
})();
