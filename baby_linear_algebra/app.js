/* Linear Algebra · Shape Machine — 68 interactive chapters across 8 units from Ages 3–6 to PhD + Extra Material. */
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
    if (ctx._laWrapped) return ctx;
    const origShape = ctx.shape;
    ctx.shape = (parent, tag, attrs, text) =>
      origShape(
        parent,
        tag,
        tag === "text" ? { fill: "var(--la-svg-ink)", ...(attrs || {}) } : attrs,
        text,
      );
    const origStatus = ctx.status;
    ctx.status = (msg, tone = "") => {
      const s = String(msg || "");
      origStatus(s.length > 74 ? s.slice(0, 73) + "…" : s, tone);
    };
    ctx._laWrapped = true;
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
    const row = ctx.E("div", { class: "la-ctrl-row" }, nodes);
    ctx.controls.append(row);
    return row;
  }

  function makeClip(ctx, svg, id, x = 26, y = 16, width = 588, height = 368, rx = 14) {
    const defs = ctx.shape(svg, "defs", {});
    const clip = ctx.shape(defs, "clipPath", { id });
    ctx.shape(clip, "rect", { x, y, width, height, rx });
    return `url(#${id})`;
  }

  function pathFromPoints(pts) {
    if (!pts.length) return "";
    return pts
      .map((p, i) => (i === 0 ? "M " : "L ") + p[0].toFixed(1) + " " + p[1].toFixed(1))
      .join(" ");
  }

  function drawGrid(ctx, parent, opts = {}) {
    const {
      ox = 320,
      oy = 200,
      sx = 44,
      sy = 44,
      xMin = -5,
      xMax = 5,
      yMin = -3,
      yMax = 3,
      showLabels = false,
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
        stroke: "var(--la-svg-grid)",
        "stroke-width": i === 0 ? 1.8 : 1,
      });
      if (showLabels && i !== 0 && i % 2 === 0) {
        ctx.shape(
          parent,
          "text",
          {
            x: ox + i * sx,
            y: oy + 16,
            "text-anchor": "middle",
            "font-size": 10.5,
            "font-weight": 700,
            fill: "var(--la-svg-muted)",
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
        stroke: "var(--la-svg-grid)",
        "stroke-width": j === 0 ? 1.8 : 1,
      });
      if (showLabels && j !== 0 && j % 2 === 0) {
        ctx.shape(
          parent,
          "text",
          {
            x: ox - 8,
            y: oy - j * sy + 4,
            "text-anchor": "end",
            "font-size": 10.5,
            "font-weight": 700,
            fill: "var(--la-svg-muted)",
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
      stroke: "var(--la-svg-muted)",
      "stroke-width": 1.8,
    });
    ctx.shape(parent, "line", {
      x1: ox,
      y1: top,
      x2: ox,
      y2: bottom,
      stroke: "var(--la-svg-muted)",
      "stroke-width": 1.8,
    });
  }

  function drawArrow(ctx, parent, x1, y1, x2, y2, color, opts = {}) {
    const { width = 4, dash = "", headSize = 12, opacity = 1 } = opts;
    if (!Number.isFinite(x1) || !Number.isFinite(y1) || !Number.isFinite(x2) || !Number.isFinite(y2)) return;
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len = Math.hypot(dx, dy);
    if (len < 2) {
      ctx.shape(parent, "circle", { cx: x1, cy: y1, r: 4.5, fill: color, opacity });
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
    ctx.shape(parent, "polygon", { points: `${p1} ${p2} ${p3}`, fill: color, opacity });
  }

  function placeLabel(ctx, parent, x, y, text, color, anchor = "middle", size = 12.5) {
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

  function callout(ctx, parent, x, y, text, opts = {}) {
    if (EC?.callout) {
      return EC.callout(ctx, parent, x, y, text, {
        bg: "var(--la-svg-panel)",
        stroke: "var(--la-svg-panel-stroke)",
        color: "var(--la-svg-ink)",
        ...opts,
      });
    }
    placeLabel(ctx, parent, x, y, text, opts.color || "var(--la-svg-ink)");
    return null;
  }

  function drawMatrixCard(ctx, parent, x, y, w, h, title, rows, opts = {}) {
    const { digits = 2, accent = "var(--la-svg-blue)", cellBg = "var(--la-svg-blue-fill)" } = opts;
    ctx.shape(parent, "rect", {
      x,
      y,
      width: w,
      height: h,
      rx: 14,
      class: "la-svg-panel",
      "stroke-width": 1.5,
    });
    if (title) {
      placeLabel(ctx, parent, x + w * 0.5, y + 22, title, accent, "middle", 12.5);
    }
    const nR = rows.length || 1;
    const nC = rows[0]?.length || 1;
    const padX = 14;
    const topY = title ? y + 32 : y + 12;
    const availW = w - padX * 2;
    const availH = h - (topY - y) - 12;
    const cellW = Math.max(24, (availW - (nC - 1) * 6) / nC);
    const cellH = Math.max(22, (availH - (nR - 1) * 6) / nR);
    for (let r = 0; r < nR; r++) {
      for (let c = 0; c < nC; c++) {
        const cx = x + padX + c * (cellW + 6);
        const cy = topY + r * (cellH + 6);
        const v = rows[r][c];
        const bg = opts.cellColorFn ? opts.cellColorFn(r, c, v) : cellBg;
        const fg = opts.textColorFn ? opts.textColorFn(r, c, v) : "var(--la-svg-ink)";
        ctx.shape(parent, "rect", { x: cx, y: cy, width: cellW, height: cellH, rx: 8, fill: bg });
        ctx.shape(
          parent,
          "text",
          {
            x: cx + cellW * 0.5,
            y: cy + cellH * 0.5 + 5,
            "text-anchor": "middle",
            "font-size": cellW < 42 ? 12 : 14,
            "font-weight": 800,
            fill: fg,
          },
          typeof v === "string" ? v : fmt(v, digits),
        );
      }
    }
  }

  function mul2(B, A) {
    return [
      B[0] * A[0] + B[1] * A[2],
      B[0] * A[1] + B[1] * A[3],
      B[2] * A[0] + B[3] * A[2],
      B[2] * A[1] + B[3] * A[3],
    ];
  }

  function det2(M) {
    return M[0] * M[3] - M[1] * M[2];
  }

  function inv2(M) {
    const d = det2(M);
    if (Math.abs(d) < 1e-7) return null;
    return [M[3] / d, -M[1] / d, -M[2] / d, M[0] / d];
  }

  window.BabyLAKit = {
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
    pathFromPoints,
    drawGrid,
    drawArrow,
    placeLabel,
    callout,
    drawMatrixCard,
    mul2,
    det2,
    inv2,
  };

  // =========================================================================
  // UNIT 1 (3–6 · Ages 3–6): Shape Machine & Playful Grids (Synchronous)
  // =========================================================================

  // 1.1 (Preserved Ch. 0): Shape Machine (2x2 House Transform — preserves .drag-handle + "✨ Mirror")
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
      color: "var(--la-svg-mint)",
      r: 13,
      hitR: 26,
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

      for (let i = -4; i <= 4; i++) {
        ctx.shape(drawLayer, "line", { x1: toPx(i), y1: 42, x2: toPx(i), y2: 358, stroke: "var(--la-svg-grid)", "stroke-width": 1 });
      }
      for (let i = -2; i <= 2; i++) {
        ctx.shape(drawLayer, "line", { x1: 68, y1: toPy(i), x2: 572, y2: toPy(i), stroke: "var(--la-svg-grid)", "stroke-width": 1 });
      }
      ctx.shape(drawLayer, "line", { x1: 68, y1: oy, x2: 572, y2: oy, stroke: "var(--la-svg-muted)", "stroke-width": 2 });
      ctx.shape(drawLayer, "line", { x1: ox, y1: 42, x2: ox, y2: 358, stroke: "var(--la-svg-muted)", "stroke-width": 2 });

      ctx.shape(drawLayer, "polygon", {
        points: house.map(([x, y]) => `${toPx(x)},${toPy(y)}`).join(" "),
        fill: "none",
        stroke: "var(--la-svg-muted)",
        "stroke-width": 2.5,
        "stroke-dasharray": "7 5",
      });

      const det = a * d - b * c;
      ctx.shape(drawLayer, "polygon", {
        points: house.map(([x, y]) => `${toPx(a * x + b * y)},${toPy(c * x + d * y)}`).join(" "),
        fill: det < -0.01 ? "var(--la-svg-coral-fill)" : "var(--la-svg-mint-fill)",
        stroke: det < -0.01 ? "var(--la-svg-coral)" : "var(--la-svg-mint)",
        "stroke-width": 3.5,
      });

      if (mode === "mirror") {
        const [lx1, ly1, lx2, ly2] = mirrorAxes[mirrorAxis].line;
        ctx.shape(drawLayer, "line", {
          x1: toPx(lx1),
          y1: toPy(ly1),
          x2: toPx(lx2),
          y2: toPy(ly2),
          stroke: "var(--la-svg-violet)",
          "stroke-width": 4,
          "stroke-dasharray": "9 6",
        });
        moveHandle(mainHandle, toPx(a * 1.5 + b * 1), toPy(c * 1.5 + d * 1), "var(--la-svg-violet)");
      } else if (mode === "stretch") {
        moveHandle(mainHandle, toPx(1.5 * sx), toPy(1 * sy), "var(--la-svg-mint)");
      } else if (mode === "turn") {
        const th = (angle * Math.PI) / 180;
        moveHandle(mainHandle, toPx(1.5 * Math.cos(th)), toPy(1.5 * Math.sin(th)), "var(--la-svg-blue)");
      } else {
        moveHandle(mainHandle, toPx(1.5 + k), toPy(1), "var(--la-svg-amber)");
      }

      ctx.status(
        mode === "mirror"
          ? `Tap the canvas to flip the ${mirrorAxes[mirrorAxis].name}!`
          : mode === "turn"
            ? `Rotated by ${angle}° — house area stays ${fmt(Math.abs(det), 2)}×!`
            : mode === "shear"
              ? `Slant k = ${fmt(k, 1)}: sliding sideways keeps area 1.00×!`
              : `Drag handle to stretch across (${fmt(sx, 1)}) and up (${fmt(sy, 1)})!`,
      );

      addReadout(ctx, [
        ["Mode", mode === "mirror" ? mirrorAxes[mirrorAxis].name : mode],
        ["Matrix", `[${fmt(a)}, ${fmt(b)}; ${fmt(c)}, ${fmt(d)}]`],
        ["Determinant", fmt(det, 2), det < -0.01 ? "var(--la-svg-coral)" : "var(--la-svg-mint)"],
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

  // 1.2 (Preserved): Arrow Scaling & Reflection (with Zero Collapse)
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
      color: "var(--la-svg-blue)",
      r: 13,
      hitR: 26,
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

    function render() {
      drawLayer.replaceChildren();
      drawGrid(ctx, drawLayer, { ox, oy, sx: sc, sy: sc, xMin: -4, xMax: 4, yMin: -2, yMax: 2 });

      const sv = [v[0] * scalar, v[1] * scalar];
      const len = Math.hypot(v[0], v[1]) || 1;
      const ux = (v[0] / len) * 4.5;
      const uy = (v[1] / len) * 4.5;
      ctx.shape(drawLayer, "line", { x1: toPx(-ux), y1: toPy(-uy), x2: toPx(ux), y2: toPy(uy), stroke: "var(--la-svg-muted)", "stroke-width": 2, "stroke-dasharray": "6 6", opacity: 0.65 });

      drawArrow(ctx, drawLayer, ox, oy, toPx(sv[0]), toPy(sv[1]), scalar < 0 ? "var(--la-svg-coral)" : "var(--la-svg-amber)", { width: 5.5 });
      drawArrow(ctx, drawLayer, ox, oy, toPx(v[0]), toPy(v[1]), "var(--la-svg-blue)", { width: 3.5 });
      placeLabel(ctx, drawLayer, toPx(sv[0]) + 14, toPy(sv[1]) - 12, `${fmt(scalar, 1)}·v`, scalar < 0 ? "var(--la-svg-coral)" : "var(--la-svg-amber)", "start");
      placeLabel(ctx, drawLayer, toPx(v[0]) + 12, toPy(v[1]) + 16, "v", "var(--la-svg-blue)", "start");

      moveHandle(vHandle, toPx(v[0]), toPy(v[1]));

      ctx.status(
        scalar < 0
          ? `Negative scalar (${fmt(scalar, 1)}) flips the arrow backward!`
          : scalar === 0
            ? `Zero-flat collapse! × 0 crushes any arrow straight to (0, 0)!`
            : `Scaling by ${fmt(scalar, 1)} stretches along the arrow's direction!`,
        scalar === 0 ? "warn" : "",
      );
      addReadout(ctx, [
        ["Base Arrow v", `(${fmt(v[0], 1)}, ${fmt(v[1], 1)})`, "var(--la-svg-blue)"],
        ["Scalar c", fmt(scalar, 1), scalar < 0 ? "var(--la-svg-coral)" : "var(--la-svg-amber)"],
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

  // 1.3: Mirror Flip Matrices (Butterfly Corners)
  function mountMirrorFlipMatrices(ctx) {
    const svg = ctx.svg("Mirror flip matrices reflecting a kite shape across mirror lines", "0 0 640 400");
    ctx.stage.append(svg);

    let pt = [1.8, 1.3];
    let axis = "y"; // y | x | diag | both

    const axesMap = {
      y: { name: "Left-Right Mirror", m: [-1, 0, 0, 1], line: [0, -2.5, 0, 2.5], color: "var(--la-svg-violet)" },
      x: { name: "Up-Down Mirror", m: [1, 0, 0, -1], line: [-3.8, 0, 3.8, 0], color: "var(--la-svg-blue)" },
      diag: { name: "Swap Mirror (x↔y)", m: [0, 1, 1, 0], line: [-2.5, -2.5, 2.5, 2.5], color: "var(--la-svg-amber)" },
      both: { name: "Double Flip (−I)", m: [-1, 0, 0, -1], line: null, color: "var(--la-svg-coral)" },
    };

    const ox = 320, oy = 200, sc = 56;
    const toPx = (x) => ox + x * sc;
    const toPy = (y) => oy - y * sc;

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const hPt = ctx.handle(handleLayer, toPx(pt[0]), toPy(pt[1]), {
      color: "var(--la-svg-mint)",
      r: 13,
      hitR: 26,
      label: "★",
      pulse: true,
      attrs: { "aria-label": "Drag kite wing corner" },
      onDrag: {
        onMove: (px, py) => {
          pt = [
            clamp(Math.round(((px - ox) / sc) * 10) / 10, -2.8, 2.8),
            clamp(Math.round(((oy - py) / sc) * 10) / 10, -2.2, 2.2),
          ];
          ctx.sfx.tone(280 + (pt[0] + pt[1]) * 30, 0.04);
          render();
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      drawGrid(ctx, drawLayer, { ox, oy, sx: sc, sy: sc, xMin: -4, xMax: 4, yMin: -2, yMax: 2 });

      const cfg = axesMap[axis];
      const [a, b, c, d] = cfg.m;

      if (cfg.line) {
        ctx.shape(drawLayer, "line", {
          x1: toPx(cfg.line[0]),
          y1: toPy(cfg.line[1]),
          x2: toPx(cfg.line[2]),
          y2: toPy(cfg.line[3]),
          stroke: cfg.color,
          "stroke-width": 4,
          "stroke-dasharray": "8 6",
        });
      } else {
        ctx.shape(drawLayer, "circle", { cx: ox, cy: oy, r: 9, fill: cfg.color });
      }

      // Asymmetric pennant shape around pt
      const poly = [
        [pt[0], pt[1]],
        [pt[0] * 0.45, pt[1] + 0.55],
        [pt[0] * 0.25, pt[1] * 0.2],
        [pt[0] * 0.65, pt[1] - 0.4],
      ];
      const mirrored = poly.map(([x, y]) => [a * x + b * y, c * x + d * y]);
      const mp = [a * pt[0] + b * pt[1], c * pt[0] + d * pt[1]];

      ctx.shape(drawLayer, "polygon", {
        points: poly.map(([x, y]) => `${toPx(x)},${toPy(y)}`).join(" "),
        fill: "var(--la-svg-mint-fill)",
        stroke: "var(--la-svg-mint)",
        "stroke-width": 3,
      });
      ctx.shape(drawLayer, "polygon", {
        points: mirrored.map(([x, y]) => `${toPx(x)},${toPy(y)}`).join(" "),
        fill: "var(--la-svg-violet-fill)",
        stroke: cfg.color,
        "stroke-width": 3,
      });

      ctx.shape(drawLayer, "line", {
        x1: toPx(pt[0]),
        y1: toPy(pt[1]),
        x2: toPx(mp[0]),
        y2: toPy(mp[1]),
        stroke: "var(--la-svg-muted)",
        "stroke-width": 1.8,
        "stroke-dasharray": "4 4",
      });
      ctx.shape(drawLayer, "circle", { cx: toPx(mp[0]), cy: toPy(mp[1]), r: 6.5, fill: cfg.color });

      moveHandle(hPt, toPx(pt[0]), toPy(pt[1]));
      drawMatrixCard(ctx, drawLayer, 20, 20, 126, 98, "Flip Rule", [[a, b], [c, d]], { digits: 0, accent: cfg.color });

      ctx.status(`${cfg.name}: (${fmt(pt[0], 1)}, ${fmt(pt[1], 1)}) → (${fmt(mp[0], 1)}, ${fmt(mp[1], 1)})`);
      addReadout(ctx, [
        ["Original", `(${fmt(pt[0], 1)}, ${fmt(pt[1], 1)})`, "var(--la-svg-mint)"],
        ["Flipped", `(${fmt(mp[0], 1)}, ${fmt(mp[1], 1)})`, cfg.color],
        ["Mirror", cfg.name],
      ]);
    }

    const chips = ctx.chipGroup(
      [
        { value: "y", label: "Left↔Right" },
        { value: "x", label: "Up↕Down" },
        { value: "diag", label: "Diagonal" },
        { value: "both", label: "180° Spin" },
      ],
      axis,
      (v) => {
        axis = v;
        ctx.sfx.whoosh();
        render();
      },
    );
    ctrlRow(ctx, [chips]);
    render();
  }

  // 1.4: Spinning Shapes (Rotation Wheel)
  function mountSpinningShapes(ctx) {
    const svg = ctx.svg("Rotation matrix spinning a flag around the origin", "0 0 640 400");
    ctx.stage.append(svg);

    let deg = 45;
    const ox = 270, oy = 200, sc = 64;
    const toPx = (x) => ox + x * sc;
    const toPy = (y) => oy - y * sc;

    const flag = [
      [0, 0],
      [1.7, 0],
      [1.7, 0.45],
      [1.15, 0.45],
      [1.15, 1.0],
      [0.7, 0.72],
      [0, 0.35],
    ];

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const hSpin = ctx.handle(handleLayer, toPx(1.8), oy, {
      color: "var(--la-svg-blue)",
      r: 13,
      hitR: 26,
      label: "↻",
      pulse: true,
      attrs: { "aria-label": "Spin the flag around the wheel" },
      onDrag: {
        onMove: (px, py) => {
          deg = Math.round((((Math.atan2(oy - py, px - ox) * 180) / Math.PI + 360) % 360) / 15) * 15;
          ctx.sfx.tone(240 + deg * 0.8, 0.04);
          render();
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      drawGrid(ctx, drawLayer, { ox, oy, sx: sc, sy: sc, xMin: -3, xMax: 3, yMin: -2, yMax: 2 });
      ctx.shape(drawLayer, "circle", { cx: ox, cy: oy, r: 1.7 * sc, fill: "none", stroke: "var(--la-svg-grid)", "stroke-width": 2, "stroke-dasharray": "5 4" });

      const rad = (deg * Math.PI) / 180;
      const c = Math.cos(rad);
      const s = Math.sin(rad);

      ctx.shape(drawLayer, "polygon", {
        points: flag.map(([x, y]) => `${toPx(x)},${toPy(y)}`).join(" "),
        fill: "none",
        stroke: "var(--la-svg-muted)",
        "stroke-width": 2,
        "stroke-dasharray": "5 4",
      });

      ctx.shape(drawLayer, "polygon", {
        points: flag.map(([x, y]) => `${toPx(c * x - s * y)},${toPy(s * x + c * y)}`).join(" "),
        fill: "var(--la-svg-blue-fill)",
        stroke: "var(--la-svg-blue)",
        "stroke-width": 3.5,
      });

      moveHandle(hSpin, toPx(1.8 * c), toPy(1.8 * s));
      drawMatrixCard(ctx, drawLayer, 472, 30, 146, 112, `Turn ${deg}°`, [[c, -s], [s, c]], { digits: 2, accent: "var(--la-svg-blue)" });

      ctx.status(`Spinning by ${deg}° keeps every edge length and angle identical!`, deg % 90 === 0 ? "good" : "");
      addReadout(ctx, [
        ["Turn Angle", `${deg}°`, "var(--la-svg-blue)"],
        ["cos θ / sin θ", `${fmt(c, 2)} / ${fmt(s, 2)}`],
        ["Area Scale", "1.00× (Rigid!)", "var(--la-svg-mint)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("0°", () => { deg = 0; ctx.sfx.pop(); render(); }),
      ctx.btn("90° Turn", () => { deg = 90; ctx.sfx.chime(); render(); }, { className: "la-btn-sky" }),
      ctx.btn("180° Half", () => { deg = 180; ctx.sfx.chime(); render(); }, { className: "la-btn-violet" }),
      ctx.btn("270°", () => { deg = 270; ctx.sfx.chime(); render(); }, { className: "la-btn-amber" }),
    ]);
    render();
  }

  // 1.5: Shear Slide (Slanted Book Stack)
  function mountShearSlide(ctx) {
    const svg = ctx.svg("Shear transformation sliding a stack of blocks sideways with constant area", "0 0 640 400");
    ctx.stage.append(svg);

    let k = 0.8;
    const ox = 280, oy = 290, sc = 78;
    const toPx = (x) => ox + x * sc;
    const toPy = (y) => oy - y * sc;

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const hSlide = ctx.handle(handleLayer, toPx(0.8 + k * 2), toPy(2), {
      color: "var(--la-svg-amber)",
      r: 13,
      hitR: 26,
      label: "⇄",
      pulse: true,
      attrs: { "aria-label": "Slide the top of the block stack left or right" },
      onDrag: {
        onMove: (px) => {
          k = clamp(Math.round(((px - ox - 0.8 * sc) / (2 * sc)) * 10) / 10, -1.2, 1.2);
          ctx.sfx.tone(250 + Math.abs(k) * 120, 0.04);
          render();
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      drawGrid(ctx, drawLayer, { ox, oy, sx: sc, sy: sc, xMin: -2, xMax: 3, yMin: 0, yMax: 3 });

      const colors = ["var(--la-svg-mint)", "var(--la-svg-blue)", "var(--la-svg-amber)", "var(--la-svg-violet)"];
      const fills = ["var(--la-svg-mint-fill)", "var(--la-svg-blue-fill)", "var(--la-svg-amber-fill)", "var(--la-svg-violet-fill)"];

      // Ghost upright rectangle
      ctx.shape(drawLayer, "rect", {
        x: toPx(0),
        y: toPy(2),
        width: 1.6 * sc,
        height: 2 * sc,
        fill: "none",
        stroke: "var(--la-svg-muted)",
        "stroke-width": 2,
        "stroke-dasharray": "6 4",
      });

      // 4 sliding book slices
      for (let i = 0; i < 4; i++) {
        const y0 = i * 0.5;
        const y1 = (i + 1) * 0.5;
        const pts = [
          [k * y0, y0],
          [1.6 + k * y0, y0],
          [1.6 + k * y1, y1],
          [k * y1, y1],
        ];
        ctx.shape(drawLayer, "polygon", {
          points: pts.map(([x, y]) => `${toPx(x)},${toPy(y)}`).join(" "),
          fill: fills[i],
          stroke: colors[i],
          "stroke-width": 2.6,
        });
      }

      moveHandle(hSlide, toPx(0.8 + k * 2), toPy(2));
      drawMatrixCard(ctx, drawLayer, 20, 22, 134, 102, "Shear Matrix", [[1, k], [0, 1]], { digits: 1, accent: "var(--la-svg-amber)" });

      ctx.status(`Slant k = ${fmt(k, 1)} — sliding slices sideways never changes total area (3.20)!`, "good");
      addReadout(ctx, [
        ["Slant k", fmt(k, 1), "var(--la-svg-amber)"],
        ["Area (b×h)", "1.6 × 2.0 = 3.20", "var(--la-svg-mint)"],
        ["det(S_k)", "1.00 (Same!)", "var(--la-svg-mint)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("◀ Lean Left", () => { k = -0.9; ctx.sfx.whoosh(); render(); }, { className: "la-btn-sky" }),
      ctx.btn("Upright Stack", () => { k = 0; ctx.sfx.chime(); render(); }, { className: "la-btn-mint" }),
      ctx.btn("Lean Right ▶", () => { k = 0.9; ctx.sfx.whoosh(); render(); }, { className: "la-btn-amber" }),
    ]);
    render();
  }

  // 1.6: Row-Column Tile Swaps (Quilt Transpose & Swapper)
  function mountRowColumnTileSwaps(ctx) {
    const svg = ctx.svg("Interactive 3x3 colored tile grid for row swaps, column swaps, and transpose", "0 0 640 400");
    ctx.stage.append(svg);

    const palette = [
      { bg: "#0a5c47", fg: "#ffffff" },
      { bg: "#035c8f", fg: "#ffffff" },
      { bg: "#92400e", fg: "#ffffff" },
      { bg: "#5b21b6", fg: "#ffffff" },
      { bg: "#9f1239", fg: "#ffffff" },
      { bg: "#0e7490", fg: "#ffffff" },
      { bg: "#047857", fg: "#ffffff" },
      { bg: "#1d4ed8", fg: "#ffffff" },
      { bg: "#6d28d9", fg: "#ffffff" },
    ];
    let grid = [
      [1, 2, 3],
      [4, 5, 6],
      [7, 8, 9],
    ];
    let selectedTile = null;
    let lastOp = "Tap any 2 tiles or swap rows/cols!";

    const drawLayer = ctx.shape(svg, "g", {});

    function swapRows(r1, r2) {
      [grid[r1], grid[r2]] = [grid[r2], grid[r1]];
      lastOp = `Swapped Row ${r1 + 1} ↔ Row ${r2 + 1}`;
      ctx.sfx.whoosh();
      render();
    }

    function swapCols(c1, c2) {
      for (let r = 0; r < 3; r++) {
        [grid[r][c1], grid[r][c2]] = [grid[r][c2], grid[r][c1]];
      }
      lastOp = `Swapped Col ${c1 + 1} ↔ Col ${c2 + 1}`;
      ctx.sfx.whoosh();
      render();
    }

    function transposeGrid() {
      const next = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
      for (let r = 0; r < 3; r++) {
        for (let c = 0; c < 3; c++) next[c][r] = grid[r][c];
      }
      grid = next;
      lastOp = "Transposed Aᵀ (flipped rows into columns!)";
      ctx.sfx.win();
      render();
    }

    function render() {
      drawLayer.replaceChildren();
      const bx = 185, by = 68, cell = 84, gap = 10;

      // Diagonal transpose mirror line
      ctx.shape(drawLayer, "line", {
        x1: bx - 14,
        y1: by - 14,
        x2: bx + 3 * cell + 2 * gap + 14,
        y2: by + 3 * cell + 2 * gap + 14,
        stroke: "var(--la-svg-violet)",
        "stroke-width": 3,
        "stroke-dasharray": "7 5",
        opacity: 0.65,
      });

      for (let r = 0; r < 3; r++) {
        placeLabel(ctx, drawLayer, bx - 22, by + r * (cell + gap) + cell * 0.5 + 5, `R${r + 1}`, "var(--la-svg-muted)", "end", 13);
        for (let c = 0; c < 3; c++) {
          if (r === 0) {
            placeLabel(ctx, drawLayer, bx + c * (cell + gap) + cell * 0.5, by - 16, `C${c + 1}`, "var(--la-svg-muted)", "middle", 13);
          }
          const val = grid[r][c];
          const isSel = selectedTile && selectedTile[0] === r && selectedTile[1] === c;
          const x = bx + c * (cell + gap);
          const y = by + r * (cell + gap);
          const g = ctx.shape(drawLayer, "g", {
            class: "la-clickable",
            role: "button",
            tabindex: 0,
            "aria-label": `Tile row ${r + 1} column ${c + 1} value ${val}`,
          });
          const swatch = palette[(val - 1) % palette.length];
          ctx.shape(g, "rect", {
            x,
            y,
            width: cell,
            height: cell,
            rx: 16,
            fill: swatch.bg,
            opacity: 1,
            stroke: isSel ? "var(--la-svg-ink)" : "var(--la-svg-panel)",
            "stroke-width": isSel ? 4 : 2.5,
          });
          ctx.shape(g, "text", {
            x: x + cell * 0.5,
            y: y + cell * 0.5 + 9,
            "text-anchor": "middle",
            "font-size": 26,
            "font-weight": 900,
            fill: swatch.fg,
            "pointer-events": "none",
          }, String(val));

          const activate = () => {
            if (!selectedTile) {
              selectedTile = [r, c];
              ctx.sfx.pop();
            } else {
              const [sr, sc0] = selectedTile;
              const tmp = grid[sr][sc0];
              grid[sr][sc0] = grid[r][c];
              grid[r][c] = tmp;
              lastOp = `Swapped tile (${sr + 1},${sc0 + 1}) ↔ (${r + 1},${c + 1})`;
              selectedTile = null;
              ctx.sfx.chime();
            }
            render();
          };
          g.addEventListener("click", activate);
          g.addEventListener("keydown", (e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              activate();
            }
          });
        }
      }

      ctx.status(lastOp);
      addReadout(ctx, [
        ["Row 1", `[${grid[0].join(", ")}]`, "var(--la-svg-mint)"],
        ["Row 2", `[${grid[1].join(", ")}]`, "var(--la-svg-blue)"],
        ["Row 3", `[${grid[2].join(", ")}]`, "var(--la-svg-amber)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Swap R1↔R2", () => swapRows(0, 1), { className: "la-btn-mint" }),
      ctx.btn("Swap C1↔C3", () => swapCols(0, 2), { className: "la-btn-sky" }),
      ctx.btn("Flip Rows↔Cols (Aᵀ)", transposeGrid, { primary: true }),
      ctx.btn("↺ Reset", () => {
        grid = [[1, 2, 3], [4, 5, 6], [7, 8, 9]];
        selectedTile = null;
        lastOp = "Reset to 1..9 quilt!";
        ctx.sfx.pop();
        render();
      }),
    ]);
    render();
  }

  // 1.7: Dot-Product Shadows (Flashlight Bug)
  function mountDotProductShadows(ctx) {
    const svg = ctx.svg("Playful flashlight shadow measuring alignment along the ground track", "0 0 640 400");
    ctx.stage.append(svg);

    let deg = 35;
    let len = 2.4;
    const ox = 250, oy = 278, sc = 76;
    const toPx = (x) => ox + x * sc;
    const toPy = (y) => oy - y * sc;

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const bugPos = () => {
      const r = (deg * Math.PI) / 180;
      return [len * Math.cos(r), len * Math.sin(r)];
    };

    const hBug = ctx.handle(handleLayer, ...(() => { const p = bugPos(); return [toPx(p[0]), toPy(p[1])]; })(), {
      color: "var(--la-svg-amber)",
      r: 14,
      hitR: 26,
      label: "🐞",
      pulse: true,
      attrs: { "aria-label": "Drag the sunbeam bug" },
      onDrag: {
        onMove: (px, py) => {
          const dx = (px - ox) / sc;
          const dy = Math.max(0.05, (oy - py) / sc);
          len = clamp(Math.hypot(dx, dy), 0.9, 2.7);
          deg = Math.round(((Math.atan2(dy, dx) * 180) / Math.PI + 360) % 360);
          if (Math.abs(deg - 90) <= 5) deg = 90;
          if (deg === 90) ctx.sfx.win();
          else ctx.sfx.tone(240 + Math.abs(Math.cos((deg * Math.PI) / 180)) * 180, 0.04);
          render();
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      const [bx, by] = bugPos();
      const shadow = bx;
      const zeroShadow = Math.abs(shadow) < 0.14;

      // Ground track
      ctx.shape(drawLayer, "line", { x1: 60, y1: oy, x2: 580, y2: oy, stroke: "var(--la-svg-muted)", "stroke-width": 3 });
      // Sun rays
      for (let gx = -2; gx <= 2.5; gx += 0.9) {
        ctx.shape(drawLayer, "line", { x1: toPx(gx), y1: 38, x2: toPx(gx), y2: oy - 6, stroke: "var(--la-svg-amber)", "stroke-width": 1.2, "stroke-dasharray": "4 6", opacity: 0.35 });
      }
      ctx.shape(drawLayer, "text", { x: toPx(bx), y: 40, "text-anchor": "middle", "font-size": 24 }, "☀️");

      // Shadow bar along floor
      ctx.shape(drawLayer, "line", {
        x1: ox,
        y1: oy,
        x2: toPx(shadow),
        y2: oy,
        stroke: zeroShadow ? "var(--la-svg-violet)" : "var(--la-svg-blue)",
        "stroke-width": 12,
        "stroke-linecap": "round",
        opacity: 0.85,
      });
      ctx.shape(drawLayer, "line", {
        x1: toPx(bx),
        y1: toPy(by),
        x2: toPx(shadow),
        y2: oy,
        stroke: "var(--la-svg-muted)",
        "stroke-width": 2,
        "stroke-dasharray": "5 4",
      });
      drawArrow(ctx, drawLayer, ox, oy, toPx(bx), toPy(by), "var(--la-svg-amber)", { width: 5 });

      if (zeroShadow) {
        ctx.shape(drawLayer, "rect", { x: ox, y: oy - 20, width: 20, height: 20, fill: "none", stroke: "var(--la-svg-violet)", "stroke-width": 2.5 });
      }

      moveHandle(hBug, toPx(bx), toPy(by));

      ctx.status(
        zeroShadow
          ? "90° straight up! The shadow shrinks to ZERO!"
          : `Shadow length = ${fmt(shadow, 2)} (${shadow < 0 ? "pointing left!" : "pointing right!"})`,
        zeroShadow ? "good" : "",
      );
      addReadout(ctx, [
        ["Sun Angle", `${deg}°`, zeroShadow ? "var(--la-svg-violet)" : "var(--la-svg-amber)"],
        ["Shadow Length", fmt(shadow, 2), "var(--la-svg-blue)"],
        ["Zero at 90°?", zeroShadow ? "Yes! (0.00)" : "Keep swinging", zeroShadow ? "var(--la-svg-mint)" : "var(--la-svg-muted)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Forward (15°)", () => { deg = 15; ctx.sfx.pop(); render(); }, { className: "la-btn-sky" }),
      ctx.btn("Straight Up (90°)", () => { deg = 90; ctx.sfx.win(); render(); }, { primary: true }),
      ctx.btn("Backward (150°)", () => { deg = 150; ctx.sfx.pop(); render(); }, { className: "la-btn-amber" }),
    ]);
    render();
  }

  // 1.8: Balancing Scales (2x2 Block Puzzle)
  function mountBalancingScales(ctx) {
    const svg = ctx.svg("Two balance scales solving mystery weights x and y", "0 0 640 400");
    ctx.stage.append(svg);

    // Target solution: circle = 3, square = 2
    // Scale 1: 2*c + s = 8
    // Scale 2: c + 2*s = 7
    let cVal = 2;
    let sVal = 3;

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const hC = ctx.handle(handleLayer, 140 + cVal * 52, 344, {
      color: "var(--la-svg-blue)",
      r: 13,
      hitR: 26,
      label: "●",
      pulse: true,
      attrs: { "aria-label": "Drag blue circle weight from 1 to 5" },
      onDrag: {
        onMove: (px) => {
          const nv = clamp(Math.round((px - 140) / 52), 1, 5);
          if (nv !== cVal) {
            cVal = nv;
            ctx.sfx.pop();
            render();
          }
        },
      },
    });

    const hS = ctx.handle(handleLayer, 370 + sVal * 52, 344, {
      color: "var(--la-svg-amber)",
      r: 13,
      hitR: 26,
      label: "■",
      attrs: { "aria-label": "Drag gold square weight from 1 to 5" },
      onDrag: {
        onMove: (px) => {
          const nv = clamp(Math.round((px - 370) / 52), 1, 5);
          if (nv !== sVal) {
            sVal = nv;
            ctx.sfx.pop();
            render();
          }
        },
      },
    });

    function drawScale(cx, cy, leftSum, targetSum, leftBlocks) {
      const diff = clamp(leftSum - targetSum, -4, 4);
      const tilt = diff * 4.2;
      const rad = (tilt * Math.PI) / 180;
      const dx = 94 * Math.cos(rad);
      const dy = 94 * Math.sin(rad);
      const balanced = leftSum === targetSum;

      // Stand
      ctx.shape(drawLayer, "polygon", {
        points: `${cx},${cy} ${cx - 18},${cy + 58} ${cx + 18},${cy + 58}`,
        fill: balanced ? "var(--la-svg-mint-fill)" : "var(--la-svg-grid)",
        stroke: balanced ? "var(--la-svg-mint)" : "var(--la-svg-muted)",
        "stroke-width": 2,
      });
      // Beam
      ctx.shape(drawLayer, "line", {
        x1: cx - dx,
        y1: cy - dy,
        x2: cx + dx,
        y2: cy + dy,
        stroke: balanced ? "var(--la-svg-mint)" : "var(--la-svg-ink)",
        "stroke-width": 5,
        "stroke-linecap": "round",
      });
      // Left pan
      const lx = cx - dx, ly = cy - dy;
      ctx.shape(drawLayer, "rect", { x: lx - 48, y: ly - 32, width: 96, height: 26, rx: 10, class: "la-svg-panel", "stroke-width": 1.6 });
      leftBlocks.forEach((kind, i) => {
        const bx = lx - 28 + i * 28;
        if (kind === "c") ctx.shape(drawLayer, "circle", { cx: bx, cy: ly - 19, r: 9, fill: "var(--la-svg-blue)" });
        else ctx.shape(drawLayer, "rect", { x: bx - 8, y: ly - 27, width: 16, height: 16, rx: 4, fill: "var(--la-svg-amber)" });
      });
      placeLabel(ctx, drawLayer, lx, ly - 40, `Left = ${leftSum}`, "var(--la-svg-ink)", "middle", 12);

      // Right pan
      const rx = cx + dx, ry = cy + dy;
      ctx.shape(drawLayer, "rect", { x: rx - 42, y: ry - 32, width: 84, height: 26, rx: 10, fill: "var(--la-svg-mint-fill)", stroke: "var(--la-svg-mint)", "stroke-width": 1.8 });
      placeLabel(ctx, drawLayer, rx, ry - 15, `Target ${targetSum}`, "var(--la-svg-mint-ink)", "middle", 12);
    }

    function render() {
      drawLayer.replaceChildren();
      const s1 = 2 * cVal + sVal;
      const s2 = cVal + 2 * sVal;
      const solved = s1 === 8 && s2 === 7;
      if (solved) ctx.sfx.win();

      drawScale(175, 165, s1, 8, ["c", "c", "s"]);
      drawScale(465, 165, s2, 7, ["c", "s", "s"]);

      // Bottom weight rails
      ctx.shape(drawLayer, "rect", { x: 46, y: 292, width: 256, height: 78, rx: 14, class: "la-svg-panel", "stroke-width": 1.4 });
      placeLabel(ctx, drawLayer, 174, 314, `Blue ● Weight = ${cVal}`, "var(--la-svg-blue)", "middle", 13);
      ctx.shape(drawLayer, "line", { x1: 192, y1: 344, x2: 400 - 110, y2: 344, stroke: "var(--la-svg-grid)", "stroke-width": 5, "stroke-linecap": "round" });
      ctx.shape(drawLayer, "line", { x1: 192, y1: 344, x2: 140 + 5 * 52, y2: 344, stroke: "var(--la-svg-grid)", "stroke-width": 5, "stroke-linecap": "round" });

      ctx.shape(drawLayer, "rect", { x: 336, y: 292, width: 258, height: 78, rx: 14, class: "la-svg-panel", "stroke-width": 1.4 });
      placeLabel(ctx, drawLayer, 465, 314, `Gold ■ Weight = ${sVal}`, "var(--la-svg-amber)", "middle", 13);
      ctx.shape(drawLayer, "line", { x1: 422, y1: 344, x2: 370 + 5 * 52, y2: 344, stroke: "var(--la-svg-grid)", "stroke-width": 5, "stroke-linecap": "round" });

      moveHandle(hC, 140 + cVal * 52, 344);
      moveHandle(hS, 370 + sVal * 52, 344);

      ctx.status(
        solved
          ? "Both scales leveled! ● = 3 and ■ = 2 solve 2●+■=8 & ●+2■=7!"
          : `Level both scales: Scale 1 is ${s1}/8, Scale 2 is ${s2}/7!`,
        solved ? "good" : "",
      );
      addReadout(ctx, [
        ["Blue ● / Gold ■", `${cVal} / ${sVal}`, "var(--la-svg-blue)"],
        ["Scale 1 (2●+■)", `${s1} vs 8`, s1 === 8 ? "var(--la-svg-mint)" : "var(--la-svg-coral)"],
        ["Scale 2 (●+2■)", `${s2} vs 7`, s2 === 7 ? "var(--la-svg-mint)" : "var(--la-svg-coral)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("● −1", () => { cVal = clamp(cVal - 1, 1, 5); ctx.sfx.pop(); render(); }, { className: "la-btn-sky" }),
      ctx.btn("● +1", () => { cVal = clamp(cVal + 1, 1, 5); ctx.sfx.pop(); render(); }, { className: "la-btn-sky" }),
      ctx.btn("■ −1", () => { sVal = clamp(sVal - 1, 1, 5); ctx.sfx.pop(); render(); }, { className: "la-btn-amber" }),
      ctx.btn("■ +1", () => { sVal = clamp(sVal + 1, 1, 5); ctx.sfx.pop(); render(); }, { className: "la-btn-amber" }),
    ]);
    render();
  }

  const unit1Chapters = [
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
        summary: "A 2×2 linear matrix transforms every point (x, y) in lockstep, keeping straight lines straight and the origin fixed.",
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
      prompt: "Drag arrow v and flip negative scalars — watch × 0 collapse it to a dot and negatives flip backward!",
      speech: {
        en: "Stretch an arrow longer, crush it down to zero, or multiply by a negative number to flip it backward!",
        fr: "Allonge une flèche, réduis-la à zéro ou multiplie par un nombre négatif pour la retourner !",
        zh: "把箭头拉长、缩成零，或者乘以负数让它掉转方向！",
        yue: "將箭咀拉長、縮到變零，或者乘以負數等佢調轉頭！",
      },
      biggerIdea: {
        summary: "Scalar multiplication c·v scales length by |c| along the exact same line; c = 0 crushes space to (0, 0), and negative scalars flip orientation 180°.",
        formula: "c · (x, y) = (cx, cy)",
        note: "Multiplying by 0 always produces a zero-flat collapse straight to the origin (0, 0).",
      },
      mount: (ctx) => mountArrowScaling(wrapCtx(ctx)),
    },
    {
      id: "mirror-flip-matrices",
      tier: "3-6",
      icon: "🦋",
      title: "Mirror Flip Matrices",
      prompt: "Drag the bright kite corner across four mirror rules — watch how x and y swap signs!",
      speech: {
        en: "Flip the kite across left-right, up-down, and diagonal mirrors to see mirror matrices in action!",
        fr: "Reflète le cerf-volant dans les miroirs gauche-droite, haut-bas et diagonal !",
        zh: "沿着左右、上下和对角镜面翻转风筝，看看镜像矩阵怎么调换正负号！",
        yue: "沿住左右、上下同對角鏡面反轉隻風箏，睇下鏡像矩陣點樣調換正負號！",
      },
      biggerIdea: {
        summary: "A mirror matrix reflects every shape cleanly across a line without changing its size—only its handedness flips!",
        formula: "M_x = [[1,0],[0,−1]],  M_y = [[−1,0],[0,1]],  M_diag = [[0,1],[1,0]]",
        note: "Reflections have determinant −1, whereas two flips in a row (180° spin) have determinant +1.",
      },
      mount: (ctx) => mountMirrorFlipMatrices(wrapCtx(ctx)),
    },
    {
      id: "spinning-shapes",
      tier: "3-6",
      icon: "🎡",
      title: "Spinning Shapes",
      prompt: "Grab the blue wheel handle and spin the flag around — watch all four matrix numbers dance in circles!",
      speech: {
        en: "Spin the flag around the wheel to see how rotation matrices turn shapes without stretching them!",
        fr: "Fais tourner le drapeau sur la roue pour voir la matrice de rotation tourner sans déformer !",
        zh: "转动轮盘上的小旗子，看看旋转矩阵怎样转动物体而不改变它的大小！",
        yue: "轉動輪盤上嘅小旗仔，睇下旋轉矩陣點樣轉動物體而唔會拉扁佢！",
      },
      biggerIdea: {
        summary: "Rotation matrices turn every corner by the same angle θ around (0, 0), keeping lengths, angles, and area 100% preserved.",
        formula: "R(θ) = [[cos θ, −sin θ], [sin θ, cos θ]]",
        note: "Spinning 90° sends (1, 0) to (0, 1) and (0, 1) to (−1, 0).",
      },
      mount: (ctx) => mountSpinningShapes(wrapCtx(ctx)),
    },
    {
      id: "shear-slide",
      tier: "3-6",
      icon: "📚",
      title: "Shear Slide",
      prompt: "Push the top of the book stack sideways — it leans like a tilted tower, yet keeps the exact same area!",
      speech: {
        en: "Slide the top slices of the stack sideways and notice the total area never changes!",
        fr: "Fais glisser le haut de la pile sur le côté : la forme s'incline mais son aire reste identique !",
        zh: "把书堆的顶层往旁边推斜，每片滑动但总面积一点也没有变！",
        yue: "將疊書嘅頂層向旁邊推斜，每層滑開但總面積一啲都無變！",
      },
      biggerIdea: {
        summary: "A shear slides each horizontal layer proportionally to its height y while keeping base and height fixed—so area never changes.",
        formula: "S_k = [[1, k], [0, 1]],   det(S_k) = 1",
        note: "Just like pushing a deck of cards sideways, volume and area stay constant under shear.",
      },
      mount: (ctx) => mountShearSlide(wrapCtx(ctx)),
    },
    {
      id: "row-column-tile-swaps",
      tier: "3-6",
      icon: "🧩",
      title: "Row-Column Tile Swaps",
      prompt: "Tap any two colored tiles to swap them, or flip the whole quilt across the purple diagonal!",
      speech: {
        en: "Swap rows, swap columns, or flip the whole tile quilt across its diagonal mirror!",
        fr: "Échange des lignes, des colonnes ou retourne tout le tapis de tuiles le long de sa diagonale !",
        zh: "交换行、交换列，或者沿着对角线把整块彩色方格矩阵翻转过来！",
        yue: "調換行、調換列，或者沿住對角線將成塊彩色方格矩陣反轉！",
      },
      biggerIdea: {
        summary: "Swapping rows, swapping columns, and transposing rows into columns (Aᵀ) are the neat building blocks of matrix sorting.",
        formula: "(Aᵀ)_{ij} = A_{ji}",
        note: "Doing transpose twice brings every single tile right back to its starting spot: (Aᵀ)ᵀ = A!",
      },
      mount: (ctx) => mountRowColumnTileSwaps(wrapCtx(ctx)),
    },
    {
      id: "dot-product-shadows",
      tier: "3-6",
      icon: "🐞",
      title: "Dot-Product Shadows",
      prompt: "Fly the little bug under the bright sun — watch its ground shadow vanish when it hovers straight overhead!",
      speech: {
        en: "Move the bug across the sky and watch its floor shadow shrink to zero straight overhead at ninety degrees!",
        fr: "Déplace la coccinelle dans le ciel et regarde son ombre disparaître à la verticale à 90 degrés !",
        zh: "在阳光下移动小瓢虫，飞到正上方九十度时，地面上的影子就完全消失了！",
        yue: "喺陽光下移動小瓢蟲，飛到正上方九十度時，地下個影就會完全消失！",
      },
      biggerIdea: {
        summary: "Shining a light straight down measures how far an arrow travels along the floor—a sideways-only trip casts a shadow of length zero!",
        formula: "shadow = r · cos θ",
        note: "This floor-shadow measurement is the heart of the dot product used across geometry and AI.",
      },
      mount: (ctx) => mountDotProductShadows(wrapCtx(ctx)),
    },
    {
      id: "balancing-scales",
      tier: "3-6",
      icon: "⚖️",
      title: "Balancing Scales",
      prompt: "Pick weights for the blue circle ● and gold square ■ until both scales sit completely flat!",
      speech: {
        en: "Choose weights for the blue circle and gold square so both balance scales sit flat at once!",
        fr: "Choisis les poids du cercle bleu et du carré doré pour équilibrer les deux balances en même temps !",
        zh: "调整蓝色圆圈和金色方块代表的数字，让两台天平同时保持水平平衡！",
        yue: "調校藍色圓圈同金色方塊代表嘅數字，等兩部天平一齊保持水平平衡！",
      },
      biggerIdea: {
        summary: "Two balance puzzles with two mystery shapes form a 2×2 linear system—only one pair of weights levels both scales at the same time!",
        formula: "2● + ■ = 8,   ● + 2■ = 7   ⇒   (●, ■) = (3, 2)",
        note: "Solving two scales simultaneously is the childhood gateway to Ax = b!",
      },
      mount: (ctx) => mountBalancingScales(wrapCtx(ctx)),
    },
  ];

  window.BabyLAUnit1Chapters = unit1Chapters;

  const units = [
    {
      id: "u1-early-shapes",
      level: "3-6",
      course: "Early Shape Machines",
      title: "Unit 1 · Shape Machines & Grids",
      shortTitle: "Unit 1 · Shapes",
      icon: "🔮",
      script: "units/u1-early-shapes.js",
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
      id: "u2-matrices-determinants",
      level: "7-12",
      course: "2×2 Matrices & Geometry",
      title: "Unit 2 · Grids, Determinants & Inverses",
      shortTitle: "Unit 2 · 2×2 Grids",
      icon: "🟩",
      script: "units/u2-matrices-determinants.js",
      chapters: [
        { id: "linear-span", tier: "7-12", title: "2D Linear Span & Collinearity", icon: "🌐", prompt: "Drag v₂ onto v₁ — watch a whole 2D grid of combinations collapse onto a single line!", formula: "Span(v₁, v₂) = { c₁v₁ + c₂v₂ }" },
        { id: "matrix-grid-warp", tier: "7-12", title: "2×2 Matrix Grid Warp", icon: "🕸️", prompt: "Pull the grid corners e₁ and e₂ to bend the whole coordinate plane in straight lines!", formula: "A[e₁ e₂] = [[a, b], [c, d]]" },
        { id: "determinant-area", tier: "7-12", title: "Determinant Signed Area Tile", icon: "🟩", prompt: "Drag basis columns e₁ and e₂ — watch area turn red when orientation flips inside-out!", formula: "det([[a, b], [c, d]]) = ad − bc" },
        { id: "solve-2x2-intersections", tier: "7-12", title: "Solving 2×2 Intersections", icon: "✖️", prompt: "Drag both lines' right-hand constants b₁, b₂ and watch the intersection (x, y) slide!", formula: "Ax = b  ⇔  x = A⁻¹b" },
        { id: "transpose-mirror-flip", tier: "7-12", title: "Transpose Mirror Flip", icon: "🔁", prompt: "Compare A against Aᵀ — watch rows become columns and symmetric grids match perfectly!", formula: "(Aᵀ)_{ij} = A_{ji}" },
        { id: "orthogonal-perp-checks", tier: "7-12", title: "Orthogonal Perpendicular Checks", icon: "📐", prompt: "Rotate columns q₁ and q₂ until QᵀQ equals the Identity square I!", formula: "QᵀQ = I  ⇔  qᵢ · qⱼ = δᵢⱼ" },
        { id: "inverse-undo-machine", tier: "7-12", title: "Inverse Undo Machine", icon: "⏪", prompt: "Send the cat through matrix A, then run A⁻¹ to bring every warped corner back home!", formula: "A⁻¹(Ax) = x,  det(A) ≠ 0" },
        { id: "markov-weather-hops", tier: "7-12", title: "Markov Weather Hops", icon: "🌦️", prompt: "Tap Sunny or Rainy and step days forward to watch probabilities settle into balance!", formula: "p_{t+1} = P p_t" },
        { id: "matrix-compose-machine", tier: "hs", title: "Matrix Composition: AB vs BA", icon: "⚙️", prompt: "Flip the order between A then B and B then A — watch the little house land in two different places!", formula: "B(Ax) = (BA)x,  AB ≠ BA" },
      ],
    },
    {
      id: "u3-systems-eigen-hs",
      level: "hs",
      course: "Linear Systems & Eigen-Geometry",
      title: "Unit 3 · Elimination, Bases & Eigenlines",
      shortTitle: "Unit 3 · Systems",
      icon: "🧭",
      script: "units/u3-systems-eigen-hs.js",
      chapters: [
        { id: "rref-pivoter", tier: "ug", title: "Gaussian Elimination & RREF", icon: "🔢", prompt: "Step through live row operations turning matrix A into the clean Identity matrix I!", formula: "A ──(row ops)──▶ I" },
        { id: "rank-nullspace", tier: "hs", title: "Rank, Nullspace & Collapse", icon: "🕳️", prompt: "Squash 2D space onto a 1D line — drag v onto the purple nullspace ray where Av = 0!", formula: "Rank(A) + Nullity(A) = n" },
        { id: "basis-change-coords", tier: "hs", title: "Basis & Change of Coordinates", icon: "🗺️", prompt: "Drag tilted basis arrows b₁, b₂ and target P to read coordinates [P]_B in the new grid!", formula: "[x]_B = B⁻¹ x" },
        { id: "eigenvector-hunt", tier: "ug", title: "Eigenvector Hunt (Av = λv)", icon: "🧭", prompt: "Rotate v until Av snaps onto the exact same ray — pure stretch with zero twist!", formula: "A v = λ v" },
        { id: "dot-product-shadow", tier: "hs", title: "Dot Product & Subspace Projection", icon: "🔦", prompt: "Sweep vector b to 90° — watch its blue shadow vanish as a · b hits zero!", formula: "proj_a(b) = (a·b / a·a) a" },
        { id: "least-squares-line-fit", tier: "hs", title: "Least Squares Line Fit", icon: "📈", prompt: "Drag data points and compare your hand-aimed line against the exact normal-equations fit!", formula: "AᵀA x̂ = Aᵀb" },
        { id: "cramers-rule-areas", tier: "hs", title: "Cramer's Rule Areas", icon: "🔶", prompt: "Watch target b replace column 1 or 2 — ratios of parallelogram areas solve x₁ and x₂!", formula: "x₁ = det[b a₂]/det[a₁ a₂]" },
        { id: "symmetric-diagonalization", tier: "hs", title: "Symmetric Diagonalization", icon: "🎯", prompt: "Adjust off-diagonal symmetry b in [[a,b],[b,c]] and see perpendicular eigenvectors stay 90° apart!", formula: "A = Q Λ Qᵀ" },
        { id: "planes-3d-intersections", tier: "hs", title: "3D Plane Intersections", icon: "🧊", prompt: "Tilt three planes in 3D view to switch between one point, a line, or parallel no-solution!", formula: "aᵢx + bᵢy + cᵢz = dᵢ" },
      ],
    },
    {
      id: "u4-factorizations-ug",
      level: "ug",
      course: "Matrix Factorizations & Theory",
      title: "Unit 4 · Subspaces, LU, QR, SVD & Jordan",
      shortTitle: "Unit 4 · Factors",
      icon: "🌀",
      script: "units/u4-factorizations-ug.js",
      chapters: [
        { id: "four-fundamental-subspaces", tier: "ug", title: "Four Fundamental Subspaces", icon: "🏛️", prompt: "Drag inputs across row space & nullspace to watch C(Aᵀ)⊕N(A) map into C(A)⊕N(Aᵀ)!", formula: "C(Aᵀ) ⟂ N(A),  C(A) ⟂ N(Aᵀ)" },
        { id: "lu-factorization", tier: "ug", title: "LU Factorization", icon: "🧱", prompt: "Watch elimination build L (lower multipliers) and U (upper pivots) side-by-side so A = LU!", formula: "A = L U  (or PA = LU)" },
        { id: "gram-schmidt", tier: "ms", title: "Gram-Schmidt Orthogonalizer (QR)", icon: "📐", prompt: "Drag skewed v₂ — watch projection subtraction square it up into unit basis (q₁, q₂)!", formula: "A = Q R,  q₂ = w₂ / ‖w₂‖" },
        { id: "svd-morph", tier: "ms", title: "SVD 3-Stage Morph (Vᵀ → Σ → U)", icon: "🌀", prompt: "Scrub through Stage 0 → 1 → 2 → 3 — see any matrix factor into rotate, stretch, rotate!", formula: "A = U Σ Vᵀ" },
        { id: "spectral-theorem", tier: "ug", title: "Spectral Theorem Sum", icon: "🌈", prompt: "Split symmetric matrix A into rank-1 perpendicular projections λ₁q₁q₁ᵀ + λ₂q₂q₂ᵀ!", formula: "A = Σ λᵢ qᵢ qᵢᵀ" },
        { id: "positive-definite-ellipses", tier: "ug", title: "Positive Definite Ellipses", icon: "🥣", prompt: "Drag off-diagonal entry b to test when xᵀAx > 0 forms an upward bowl vs a saddle!", formula: "xᵀAx > 0 ⟺ λ₁, λ₂ > 0" },
        { id: "pseudoinverse-moore-penrose", tier: "ug", title: "Pseudoinverse A⁺", icon: "🔧", prompt: "Toggle underdetermined vs overdetermined rank-deficient systems solved cleanly by A⁺ = VΣ⁺Uᵀ!", formula: "A⁺ = V Σ⁺ Uᵀ" },
        { id: "jordan-blocks-defective", tier: "ug", title: "Jordan Blocks & Defective Shear", icon: "⚡", prompt: "Merge two distinct eigenvectors into one repeated λ until a defective Jordan shear emerges!", formula: "J = [[λ, 1], [0, λ]]" },
        { id: "hermitian-unitary-complex", tier: "ug", title: "Complex Hermitian & Unitary", icon: "🌀", prompt: "Drag complex entries of A = A* and U*U = I to watch real eigenvalues vs unit-circle spins!", formula: "A = Aᴴ (λ ∈ ℝ),  UᴴU = I" },
      ],
    },
    {
      id: "u5-numerical-ms",
      level: "ms",
      course: "Numerical Linear Algebra",
      title: "Unit 5 · Stability, Krylov, Cholesky & PCA",
      shortTitle: "Unit 5 · Numerical",
      icon: "💎",
      script: "units/u5-numerical-ms.js",
      chapters: [
        { id: "qr-householder-reflector", tier: "ms", title: "Householder Mirror, QR & κ(A)", icon: "💎", prompt: "Drag x and tilt the violet mirror to zero R₂₁, and test κ(A) stability!", formula: "H = I − 2vvᵀ/‖v‖²,  κ(A)=σ₁/σₙ" },
        { id: "power-krylov-subspaces", tier: "ms", title: "Power Iteration & Krylov", icon: "🚀", prompt: "Step vₖ₊₁ = Avₖ/‖Avₖ‖ to lock onto dominant λ₁ and inspect Krylov span Kₖ(A, b)!", formula: "Kₖ(A, b) = span{b, Ab, …, A^{k−1}b}" },
        { id: "lanczos-tridiagonalization", tier: "ms", title: "Lanczos Tridiagonalization", icon: "⛓️", prompt: "Grow symmetric Krylov basis Qₖ to build tridiagonal Tₖ whose Ritz values converge to eigenvalues!", formula: "Qᵀ A Q = T  (tridiagonal)" },
        { id: "perron-frobenius", tier: "ms", title: "Perron-Frobenius Positive Matrices", icon: "🌟", prompt: "Adjust positive transition weights — every entry > 0 forces a strictly positive top eigenvector!", formula: "A > 0 ⇒ r(A) > |λ₂|, v₁ > 0" },
        { id: "cholesky-convex-cones", tier: "ms", title: "Cholesky & SPD Convex Cones", icon: "🔺", prompt: "Move matrix entries inside the 2×2 SPD cone b² < ac to keep real Cholesky factor L real!", formula: "A = L Lᵀ  (b² < ac, a > 0)" },
        { id: "eckart-young-compression", tier: "ms", title: "Low-Rank Eckart-Young", icon: "🗜️", prompt: "Keep rank-k singular layers σᵢuᵢvᵢᵀ and watch Frobenius approximation error match tail σ!", formula: "‖A − A_k‖_F = √(Σ_{i>k} σᵢ²)" },
        { id: "kronecker-tensor-products", tier: "ms", title: "Kronecker Tensor Products A⊗B", icon: "🧱", prompt: "Edit 2×2 blocks A and B and tap cells of 4×4 A⊗B to see every entry scale a copy of B!", formula: "(A ⊗ B)_{(i,k),(j,l)} = A_{ij} B_{kl}" },
        { id: "pca-variance", tier: "phd", title: "PCA Variance Ellipsoid", icon: "📡", prompt: "Rotate projection axis u — maximize projected variance and crush orthogonal residuals!", formula: "max_{‖u‖=1} uᵀ C u = λ₁" },
      ],
    },
    {
      id: "u6-spectral-algebraic",
      level: "ms",
      course: "Spectral, Fourier & Algebraic Linear Algebra",
      title: "Unit 6 · Graph Laplacians, FFT, L₁ & Flows",
      shortTitle: "Unit 6 · Spectral",
      icon: "🕸️",
      script: "units/u6-spectral-algebraic.js",
      chapters: [
        { id: "spectral-graph-laplacian", tier: "ms", title: "Graph Laplacian & Fiedler Cut", icon: "🕸️", prompt: "Toggle graph bridges and color nodes by Fiedler vector v₂ to discover the cleanest min-cut!", formula: "L = D − A,  L v₂ = λ₂ v₂" },
        { id: "randomized-svd-sketching", tier: "ms", title: "Randomized SVD Sketching", icon: "🎲", prompt: "Project high-dimensional data through random Gaussian sketches Ω to capture top range fast!", formula: "Y = A Ω,  Q = qr(Y),  B = QᵀA" },
        { id: "toeplitz-circulant-fft", tier: "ms", title: "Toeplitz & Circulant FFT", icon: "〰️", prompt: "Edit a cyclic convolution kernel c — watch the Fourier basis F diagonalize every circulant!", formula: "C = Fᴴ diag(Fc) F" },
        { id: "compressed-sensing-l1", tier: "ms", title: "Compressed Sensing L₁ Recovery", icon: "💠", prompt: "Tilt the underdetermined line Ax = b onto the L₁ diamond corner vs L₂ circle to see sparsity win!", formula: "min ‖x‖₁  s.t.  Ax = b" },
        { id: "schur-complement-saddle", tier: "phd", title: "Schur Complement & Saddles", icon: "🏔️", prompt: "Block-eliminate A from [A B; Bᵀ C] and watch Schur complement S = C − BᵀA⁻¹B control inertia!", formula: "S = C − Bᵀ A⁻¹ B" },
        { id: "exterior-wedge-algebra", tier: "phd", title: "Exterior Wedge Λᵏ V", icon: "⚔️", prompt: "Drag vectors u, v to orient 2-blade u∧v — swap them to flip sign and collapse when parallel!", formula: "u ∧ v = −v ∧ u,  u ∧ u = 0" },
        { id: "polar-clifford-decomp", tier: "phd", title: "Polar & Clifford Decomposition", icon: "🧭", prompt: "Factor any invertible 2×2 map A = UP into orthogonal rotation U followed by symmetric stretch P!", formula: "A = U P  (UᵀU=I, P=√(AᵀA))" },
        { id: "matrix-exponential-flows", tier: "phd", title: "Matrix Exponential e^{tA} Flows", icon: "🌊", prompt: "Drag initial state x₀ and tune eigenvalues of A to flow trajectories x(t) = e^{tA}x₀ in phase space!", formula: "x(t) = e^{tA} x₀ = Σ (tA)^k/k! x₀" },
      ],
    },
    {
      id: "u7-manifolds-random-phd",
      level: "phd",
      course: "Manifolds, Operators & Random Matrices",
      title: "Unit 7 · Grassmannians, Perturbation & RMT",
      shortTitle: "Unit 7 · Manifolds",
      icon: "🔬",
      script: "units/u7-manifolds-random-phd.js",
      chapters: [
        { id: "grassmannian-stiefel-manifolds", tier: "phd", title: "Grassmannian & Stiefel Manifolds", icon: "🌐", prompt: "Rotate orthonormal frame (q₁, q₂) on Stiefel vs subspace line on Gr(1, 2) to measure principal angles!", formula: "Gr(k, n) = V_k(ℝⁿ) / O(k)" },
        { id: "hilbert-schmidt-nuclear-norm", tier: "phd", title: "Hilbert-Schmidt & Nuclear Norm", icon: "📊", prompt: "Tune singular spectrum σᵢ to compare Schatten L¹ nuclear, L² Frobenius, and L^∞ spectral balls!", formula: "‖A‖_* = Σσᵢ,  ‖A‖_F = √Σσᵢ²" },
        { id: "weyl-perturbation-bounds", tier: "phd", title: "Weyl Perturbation Bounds", icon: "📏", prompt: "Perturb symmetric A by E — eigenvalues never drift outside Weyl's strict ±‖E‖₂ safety band!", formula: "|λᵢ(A+E) − λᵢ(A)| ≤ ‖E‖₂" },
        { id: "birkhoff-polytope-doubly-stochastic", tier: "phd", title: "Birkhoff Doubly-Stochastic Polytope", icon: "💠", prompt: "Blend permutation matrices P₁..P₆ inside the Birkhoff polytope — every row and column sums to 1!", formula: "M = Σ θ_π P_π,  M1=1, Mᵀ1=1" },
        { id: "tensor-cp-tucker-rank", tier: "phd", title: "Tensor CP & Tucker Rank", icon: "🧊", prompt: "Slice a 3D 2×2×2 tensor and add rank-1 outer products a⊗b⊗c to drop reconstruction residual!", formula: "T ≈ Σ_{r=1}^R λ_r a_r ⊗ b_r ⊗ c_r" },
        { id: "symplectic-matrices-j", tier: "phd", title: "Symplectic Matrices J", icon: "⏳", prompt: "Apply symplectic shears & rotations preserving phase-space area ω(u, v) = uᵀJv under MᵀJM = J!", formula: "Mᵀ J M = J,  J = [[0,1],[−1,0]]" },
        { id: "toeplitz-szego-asymptotics", tier: "phd", title: "Toeplitz Szegő Asymptotics", icon: "🎼", prompt: "Grow banded Toeplitz size N and compare discrete eigenvalues against symbol curve f(θ)!", formula: "λ_k(T_N) → f(θ)  (Szegő)" },
        { id: "wigner-semicircle-rmt", tier: "phd", title: "Random Matrix Wigner Semicircle", icon: "🎲", prompt: "Resample random symmetric matrices of size N×N and watch eigenvalues fill Wigner's semicircle!", formula: "ρ(λ) = (1/2πσ²) √(4σ² − λ²)" },
      ],
    },
    {
      id: "u8-extra-applications",
      level: "phd",
      course: "Extra Material · Frontiers & Case Studies",
      title: "Unit 8 · Extra Material: Real-World & Challenges",
      shortTitle: "Unit 8 · Extra",
      icon: "🌟",
      isExtra: true,
      script: "units/u8-extra-applications.js",
      chapters: [
        { id: "markov-pagerank", tier: "phd", isExtra: true, title: "Google PageRank Surfer", icon: "🕸️", prompt: "Step P·v or tap any node — watch probability settle to the stationary PageRank eigenvector π!", formula: "P π = π   (λ₁ = 1)" },
        { id: "jpeg-eigenface-svd", tier: "3-6", isExtra: true, title: "Picture Blocks & SVD Compression", icon: "🖼️", prompt: "Keep 1, 2, 4, or all 8 SVD layers on a pixel painting — watch crisp details pop back!", formula: "Img ≈ Σ_{i=1}^k σᵢ uᵢ vᵢᵀ" },
        { id: "truss-stiffness-kuf", tier: "7-12", isExtra: true, title: "Truss Stiffness Ku = f", icon: "🌉", prompt: "Pull down on the bridge joint and stiffen bars — watch Ku = f compute exact joint sag!", formula: "K u = f" },
        { id: "quantum-unitary-gates", tier: "hs", isExtra: true, title: "Quantum Unitary Gates", icon: "⚛️", prompt: "Apply X, Z, H, and R(θ) 2×2 unitary gates to qubit amplitude |ψ⟩ while norm stays 1!", formula: "U†U = I,  |α|² + |β|² = 1" },
        { id: "gnn-message-passing-axw", tier: "ug", isExtra: true, title: "Graph Neural Net AXW", icon: "🧠", prompt: "Step ÂXW message passing across graph neighbors and watch node feature vectors smooth!", formula: "H^{(l+1)} = σ(Â H^{(l)} W)" },
        { id: "kalman-covariance-update", tier: "ug", isExtra: true, title: "Kalman Covariance Update", icon: "🛰️", prompt: "Move the radar sensor uncertainty ellipse — watch Kalman gain K shrink posterior covariance P!", formula: "P⁺ = (I − KH) P⁻" },
        { id: "challenge-hilbert-conditioning", tier: "ms", isExtra: true, title: "Challenge: Break Hilbert Hₙ", icon: "🏆", prompt: "Poke tiny Δb = 0.01 into ill-conditioned Hilbert Hₙ and try to tame κ(Hₙ) exploding solution x!", formula: "‖Δx‖/‖x‖ ≤ κ(A) ‖Δb‖/‖b‖" },
        { id: "recommendation-matrix-completion", tier: "ms", isExtra: true, title: "Netflix Matrix Completion", icon: "🎬", prompt: "Mask ratings and run low-rank alternating fit UVᵀ to predict missing stars accurately!", formula: "min_{U,V} Σ_{(i,j)∈Ω} (R_{ij}−uᵢᵀvⱼ)²" },
        { id: "robotics-jacobian-nullspace", tier: "phd", isExtra: true, title: "Robotics Jacobian Nullspace", icon: "🦾", prompt: "Drag the 2-link/3-link robot target and inject nullspace motion (I−J⁺J)z that leaves the hand still!", formula: "q̇ = J⁺ẋ + (I − J⁺J) z" },
      ],
    },
  ];

  // Ensure zero syntax glitches in u5 icon
  units[4].chapters[2].icon = "⛓️";

  const hadChapterParam = new URLSearchParams(location.search).has("chapter");
  const initialUrl = location.pathname + location.search + location.hash;

  S.create({
    id: "linear_algebra",
    title: "Linear Algebra · Shape Machine",
    icon: "🔮",
    subtitle: "68 interactive labs from stretching houses to eigenvectors, SVD, manifolds & PageRank.",
    help: "Drag handles to stretch, shear, flip orientation, hunt eigenvectors, step through SVD, and explore all 8 units!",
    units,
    initialChapters: unit1Chapters,
  });

  if (!hadChapterParam) {
    try {
      history.replaceState(history.state, "", initialUrl);
    } catch {}
  }

  document.title = "Linear Algebra · Shape Machine · Baby Apps";
})();
