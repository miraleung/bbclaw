/* Complex Numbers · Turning Numbers — 12 interactive chapters from Ages 3–6 to PhD. */
(() => {
  const S = window.StemStudio;
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const fmt = (v, d = 2) => {
    if (!Number.isFinite(v)) return "0.00";
    const n = Math.abs(v) < 1e-9 ? 0 : v;
    return n.toFixed(d);
  };
  const fmtComplex = (re, im, d = 2) => {
    const r = Math.abs(re) < 1e-9 ? 0 : re;
    const i = Math.abs(im) < 1e-9 ? 0 : im;
    return `${fmt(r, d)} ${i < 0 ? "−" : "+"} ${fmt(Math.abs(i), d)}i`;
  };

  function wrapCtx(ctx) {
    const origShape = ctx.shape;
    ctx.shape = (parent, tag, attrs, text) =>
      origShape(
        parent,
        tag,
        tag === "text" ? { fill: "var(--cx-ink)", ...(attrs || {}) } : attrs,
        text,
      );
    return ctx;
  }

  function setStatus(ctx, msg, tone = "") {
    const clean = String(msg || "").trim();
    const text = clean.length <= 56 ? clean : clean.slice(0, 55).trimEnd() + "…";
    ctx.status(text, tone);
  }

  function moveHandle(g, x, y, color = null) {
    if (!g) return;
    for (const c of g.querySelectorAll("circle")) {
      c.setAttribute("cx", x.toFixed(2));
      c.setAttribute("cy", y.toFixed(2));
      if (color) {
        if (c.classList.contains("stem-handle-halo")) c.setAttribute("fill", color);
        if (c.classList.contains("stem-handle-core")) c.setAttribute("stroke", color);
      }
    }
    const t = g.querySelector("text");
    if (t) {
      t.setAttribute("x", x.toFixed(2));
      t.setAttribute("y", (Number(y) + 4).toFixed(2));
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
    const row = ctx.E("div", { class: "cx-ctrl-row" }, nodes);
    ctx.controls.append(row);
    return row;
  }

  function drawArrow(ctx, parent, x1, y1, x2, y2, color, width = 4, dash = null) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len = Math.hypot(dx, dy);
    const attrs = {
      x1: x1.toFixed(1),
      y1: y1.toFixed(1),
      x2: x2.toFixed(1),
      y2: y2.toFixed(1),
      stroke: color,
      "stroke-width": width,
      "stroke-linecap": "round",
    };
    if (dash) attrs["stroke-dasharray"] = dash;
    ctx.shape(parent, "line", attrs);
    if (len >= 12) {
      const ux = dx / len;
      const uy = dy / len;
      const head = Math.min(11, len * 0.35);
      const wing = head * 0.56;
      const bx = x2 - ux * head;
      const by = y2 - uy * head;
      const p1x = bx - uy * wing;
      const p1y = by + ux * wing;
      const p2x = bx + uy * wing;
      const p2y = by - ux * wing;
      ctx.shape(parent, "polygon", {
        points: `${x2.toFixed(1)},${y2.toFixed(1)} ${p1x.toFixed(1)},${p1y.toFixed(1)} ${p2x.toFixed(1)},${p2y.toFixed(1)}`,
        fill: color,
      });
    }
  }

  function drawArcPath(cx, cy, r, degStart, degEnd) {
    const s = (degStart * Math.PI) / 180;
    const e = (degEnd * Math.PI) / 180;
    const x1 = cx + r * Math.cos(s);
    const y1 = cy - r * Math.sin(s);
    const x2 = cx + r * Math.cos(e);
    const y2 = cy - r * Math.sin(e);
    const delta = degEnd - degStart;
    const large = Math.abs(delta) > 180 ? 1 : 0;
    const sweep = delta >= 0 ? 0 : 1;
    return `M ${x1.toFixed(1)} ${y1.toFixed(1)} A ${r} ${r} 0 ${large} ${sweep} ${x2.toFixed(1)} ${y2.toFixed(1)}`;
  }

  function clipSegment(x0, y0, x1, y1, xmin, ymin, xmax, ymax) {
    let t0 = 0;
    let t1 = 1;
    const dx = x1 - x0;
    const dy = y1 - y0;
    const checks = [
      [-dx, x0 - xmin],
      [dx, xmax - x0],
      [-dy, y0 - ymin],
      [dy, ymax - y0],
    ];
    for (const [p, q] of checks) {
      if (Math.abs(p) < 1e-12) {
        if (q < 0) return null;
      } else {
        const r = q / p;
        if (p < 0) {
          if (r > t1) return null;
          if (r > t0) t0 = r;
        } else {
          if (r < t0) return null;
          if (r < t1) t1 = r;
        }
      }
    }
    return [x0 + t0 * dx, y0 + t0 * dy, x0 + t1 * dx, y0 + t1 * dy];
  }

  function buildClippedPath(pts, xmin, ymin, xmax, ymax, maxJump = Infinity) {
    let d = "";
    let prevOutX = null;
    let prevOutY = null;
    for (let i = 1; i < pts.length; i++) {
      const pA = pts[i - 1];
      const pB = pts[i];
      if (!pA || !pB) {
        prevOutX = prevOutY = null;
        continue;
      }
      const [x0, y0] = pA;
      const [x1, y1] = pB;
      if (!Number.isFinite(x0) || !Number.isFinite(y0) || !Number.isFinite(x1) || !Number.isFinite(y1)) {
        prevOutX = prevOutY = null;
        continue;
      }
      if (Math.hypot(x1 - x0, y1 - y0) > maxJump) {
        prevOutX = prevOutY = null;
        continue;
      }
      const seg = clipSegment(x0, y0, x1, y1, xmin, ymin, xmax, ymax);
      if (!seg) {
        prevOutX = prevOutY = null;
        continue;
      }
      const [cx0, cy0, cx1, cy1] = seg;
      if (prevOutX !== null && Math.hypot(cx0 - prevOutX, cy0 - prevOutY) < 0.5) {
        d += ` L ${cx1.toFixed(1)} ${cy1.toFixed(1)}`;
      } else {
        d += ` M ${cx0.toFixed(1)} ${cy0.toFixed(1)} L ${cx1.toFixed(1)} ${cy1.toFixed(1)}`;
      }
      prevOutX = cx1;
      prevOutY = cy1;
    }
    return d.trim();
  }

  function drawPlane(ctx, parent, ox, oy, sc, rx, ry, opts = {}) {
    const xMin = ox - rx * sc;
    const xMax = ox + rx * sc;
    const yMin = oy - ry * sc;
    const yMax = oy + ry * sc;
    for (let i = -Math.floor(rx); i <= Math.floor(rx); i++) {
      ctx.shape(parent, "line", {
        x1: ox + i * sc,
        y1: yMin,
        x2: ox + i * sc,
        y2: yMax,
        stroke: "var(--cx-grid)",
        "stroke-width": i === 0 ? 1.8 : 1,
      });
    }
    for (let j = -Math.floor(ry); j <= Math.floor(ry); j++) {
      ctx.shape(parent, "line", {
        x1: xMin,
        y1: oy - j * sc,
        x2: xMax,
        y2: oy - j * sc,
        stroke: "var(--cx-grid)",
        "stroke-width": j === 0 ? 1.8 : 1,
      });
    }
    ctx.shape(parent, "line", {
      x1: xMin,
      y1: oy,
      x2: xMax,
      y2: oy,
      stroke: opts.axisColor || "var(--cx-axis)",
      "stroke-width": 2,
    });
    ctx.shape(parent, "line", {
      x1: ox,
      y1: yMin,
      x2: ox,
      y2: yMax,
      stroke: opts.axisColor || "var(--cx-axis)",
      "stroke-width": 2,
    });
    if (opts.unitCircle) {
      ctx.shape(parent, "circle", {
        cx: ox,
        cy: oy,
        r: sc,
        fill: "none",
        stroke: "var(--cx-mint)",
        "stroke-width": 2,
        "stroke-dasharray": "6 5",
        opacity: 0.72,
      });
    }
    if (opts.labels !== false) {
      const lblColor = "var(--cx-muted)";
      ctx.shape(parent, "text", { x: xMax - 12, y: oy - 7, "text-anchor": "end", "font-size": 12, "font-weight": 800, fill: lblColor }, opts.xLabel || "Re");
      ctx.shape(parent, "text", { x: ox + 8, y: yMin + 13, "font-size": 12, "font-weight": 800, fill: lblColor }, opts.yLabel || "Im");
    }
  }

  // 1. 3-6 (dragChapter): Quarter-Turn ×i
  function mountQuarterTurn(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Argand plane with draggable complex arrow z and quarter-turn controls", "0 0 640 400");
    ctx.stage.append(svg);

    let re = 1;
    let im = 0;
    let turns = 0;
    const ox = 320;
    const oy = 200;
    const sc = 44;

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const zHandle = ctx.handle(handleLayer, ox + re * sc, oy - im * sc, {
      color: "var(--cx-amber)",
      r: 13,
      hitR: 26,
      label: "z",
      pulse: true,
      className: "drag-handle",
      attrs: { "aria-label": "Drag complex arrow z on the plane" },
      onDrag: {
        onMove: (px, py) => {
          const snap = (n) => clamp(Math.round(n * 4) / 4, -3.25, 3.25);
          re = snap((px - ox) / sc);
          im = snap((oy - py) / sc);
          turns = 0;
          ctx.sfx.tone(240 + Math.hypot(re, im) * 55, 0.05);
          render();
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      drawPlane(ctx, drawLayer, ox, oy, sc, 4.5, 3.5, { unitCircle: true });

      const axisMarks = [
        ["1", ox + sc + 9, oy + 16],
        ["i", ox + 10, oy - sc - 6],
        ["−1", ox - sc - 14, oy + 16],
        ["−i", ox + 12, oy + sc + 15],
      ];
      for (const [txt, mx, my] of axisMarks) {
        ctx.shape(drawLayer, "text", {
          x: mx,
          y: my,
          "text-anchor": "middle",
          "font-size": 14,
          "font-weight": 800,
          fill: "var(--cx-mint)",
        }, txt);
      }

      // Faint 4-turn square orbit ghost for current z
      const ringPts = [
        [re, im],
        [-im, re],
        [-re, -im],
        [im, -re],
      ];
      if (Math.hypot(re, im) > 0.1) {
        ctx.shape(drawLayer, "polygon", {
          points: ringPts.map(([a, b]) => `${(ox + a * sc).toFixed(1)},${(oy - b * sc).toFixed(1)}`).join(" "),
          fill: "none",
          stroke: "var(--cx-amber)",
          "stroke-width": 1.6,
          "stroke-dasharray": "4 4",
          opacity: 0.45,
        });
      }

      const zx = ox + re * sc;
      const zy = oy - im * sc;
      drawArrow(ctx, drawLayer, ox, oy, zx, zy, "var(--cx-amber)", 5);
      moveHandle(zHandle, zx, zy, "var(--cx-amber)");

      // Live corner equation badge inside top-left
      ctx.shape(drawLayer, "rect", {
        x: 24,
        y: 22,
        width: 174,
        height: 44,
        rx: 12,
        fill: "var(--cx-panel)",
        stroke: "var(--cx-panel-stroke)",
        "stroke-width": 1.5,
      });
      ctx.shape(drawLayer, "text", {
        x: 111,
        y: 50,
        "text-anchor": "middle",
        "font-size": 17,
        "font-weight": 800,
        fill: "var(--cx-ink)",
      }, `z = ${fmtComplex(re, im)}`);

      const mag = Math.hypot(re, im);
      const deg = (Math.atan2(im, re) * 180) / Math.PI;
      const homeAfterFour = turns > 0 && turns % 4 === 0 && Math.abs(re - 1) < 1e-6 && Math.abs(im) < 1e-6;
      if (homeAfterFour) {
        setStatus(ctx, "4 quarter-turns bring 1 right back to 1.00 + 0.00i!", "good");
      } else if (turns > 0) {
        setStatus(ctx, `Turn ${turns % 4 || 4} of 4! Tap ↺ × i again.`, "");
      } else {
        setStatus(ctx, "Drag gold tip z or tap ↺ × i (Quarter-turn)!", "");
      }

      addReadout(ctx, [
        ["Number z", fmtComplex(re, im), "var(--cx-amber)"],
        ["Length |z|", fmt(mag, 2)],
        ["Angle θ", `${fmt(deg, 0)}°`],
        ["Quarter-Turns", `${turns % 4} / 4`],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("↺ × i (Quarter-turn)", () => {
        [re, im] = [-im, re];
        turns++;
        if (turns % 4 === 0) ctx.sfx.win();
        else ctx.sfx.chime();
        render();
      }, { primary: true }),
      ctx.btn("× 2 Double", () => {
        if (Math.max(Math.abs(re), Math.abs(im)) <= 1.7) {
          re *= 2;
          im *= 2;
          ctx.sfx.pop();
        } else {
          ctx.sfx.boing();
        }
        render();
      }, { className: "cx-btn-mint" }),
      ctx.btn("÷ 2 Half", () => {
        if (Math.hypot(re, im) >= 0.25) {
          re /= 2;
          im /= 2;
          ctx.sfx.pop();
        } else {
          ctx.sfx.boing();
        }
        render();
      }, { className: "cx-btn-sky" }),
    ]);

    ctrlRow(ctx, [
      ctx.btn("Conjugate", () => {
        im = -im;
        ctx.sfx.whoosh();
        render();
      }, { className: "cx-btn-violet" }),
      ctx.btn("↺ Start at 1", () => {
        re = 1;
        im = 0;
        turns = 0;
        ctx.sfx.pop();
        render();
      }, { className: "cx-btn-amber" }),
    ]);

    render();
  }

  // 2. 3-6: Complex Walk: z + w
  function mountComplexWalk(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Tip-to-tail complex addition z + w on the Argand grid", "0 0 640 400");
    ctx.stage.append(svg);

    let zRe = 2.0;
    let zIm = 1.0;
    let wRe = 1.0;
    let wIm = 1.5;

    const ox = 320;
    const oy = 200;
    const sc = 34;

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const zHandle = ctx.handle(handleLayer, ox + zRe * sc, oy - zIm * sc, {
      color: "var(--cx-mint)",
      r: 12,
      hitR: 25,
      label: "z",
      pulse: true,
      attrs: { "aria-label": "Drag first complex walk z" },
      onDrag: {
        onMove: (px, py) => {
          const snap = (v, lo, hi) => clamp(Math.round(v * 2) / 2, lo, hi);
          zRe = snap((px - ox) / sc, -3.5, 3.5);
          zIm = snap((oy - py) / sc, -2.5, 2.5);
          // Ensure sum stays safely inside viewBox
          wRe = clamp(wRe, -6.5 - zRe, 6.5 - zRe);
          wIm = clamp(wIm, -4.0 - zIm, 4.0 - zIm);
          ctx.sfx.tone(260 + Math.abs(zRe + zIm) * 40, 0.04);
          render();
        },
      },
    });

    const wHandle = ctx.handle(handleLayer, ox + (zRe + wRe) * sc, oy - (zIm + wIm) * sc, {
      color: "var(--cx-blue)",
      r: 12,
      hitR: 25,
      label: "w",
      attrs: { "aria-label": "Drag second complex walk w from tip of z" },
      onDrag: {
        onMove: (px, py) => {
          const snap = (v, lo, hi) => clamp(Math.round(v * 2) / 2, lo, hi);
          const sumRe = snap((px - ox) / sc, -6.5, 6.5);
          const sumIm = snap((oy - py) / sc, -4.0, 4.0);
          wRe = clamp(sumRe - zRe, -4.5, 4.5);
          wIm = clamp(sumIm - zIm, -3.5, 3.5);
          ctx.sfx.tone(320 + Math.abs(wRe + wIm) * 40, 0.04);
          render();
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      drawPlane(ctx, drawLayer, ox, oy, sc, 7, 4.5);

      const sumRe = zRe + wRe;
      const sumIm = zIm + wIm;
      const zx = ox + zRe * sc;
      const zy = oy - zIm * sc;
      const sx = ox + sumRe * sc;
      const sy = oy - sumIm * sc;
      const wx = ox + wRe * sc;
      const wy = oy - wIm * sc;

      // Real & imaginary step legs for z
      ctx.shape(drawLayer, "line", { x1: ox, y1: oy, x2: zx, y2: oy, stroke: "var(--cx-mint)", "stroke-width": 2, "stroke-dasharray": "4 4", opacity: 0.7 });
      ctx.shape(drawLayer, "line", { x1: zx, y1: oy, x2: zx, y2: zy, stroke: "var(--cx-mint)", "stroke-width": 2, "stroke-dasharray": "4 4", opacity: 0.7 });

      // Ghost w from origin so parallelogram is visible
      ctx.shape(drawLayer, "line", { x1: ox, y1: oy, x2: wx, y2: wy, stroke: "var(--cx-blue)", "stroke-width": 2, "stroke-dasharray": "5 4", opacity: 0.45 });
      ctx.shape(drawLayer, "line", { x1: wx, y1: wy, x2: sx, y2: sy, stroke: "var(--cx-mint)", "stroke-width": 1.6, "stroke-dasharray": "4 4", opacity: 0.35 });

      // Step legs for w starting from z
      ctx.shape(drawLayer, "line", { x1: zx, y1: zy, x2: sx, y2: zy, stroke: "var(--cx-blue)", "stroke-width": 2, "stroke-dasharray": "4 4", opacity: 0.7 });
      ctx.shape(drawLayer, "line", { x1: sx, y1: zy, x2: sx, y2: sy, stroke: "var(--cx-blue)", "stroke-width": 2, "stroke-dasharray": "4 4", opacity: 0.7 });

      // Home landmark at 0 + 0i
      ctx.shape(drawLayer, "text", {
        x: ox - 15,
        y: oy + 17,
        "text-anchor": "middle",
        "font-size": 14,
      }, "🏠");

      // Arrows
      drawArrow(ctx, drawLayer, ox, oy, zx, zy, "var(--cx-mint)", 4.5);
      drawArrow(ctx, drawLayer, zx, zy, sx, sy, "var(--cx-blue)", 4.5);
      drawArrow(ctx, drawLayer, ox, oy, sx, sy, "var(--cx-amber)", 5);

      moveHandle(zHandle, zx, zy, "var(--cx-mint)");
      moveHandle(wHandle, sx, sy, "var(--cx-blue)");

      const isZero = Math.abs(sumRe) < 1e-6 && Math.abs(sumIm) < 1e-6;
      if (isZero) {
        setStatus(ctx, "Opposite walks cancel out right back to 0!", "good");
      } else {
        setStatus(ctx, `z + w = ${fmtComplex(sumRe, sumIm, 1)}`, "");
      }

      const fmtPair = (p, q) => `${fmt(p, 1)} ${q < 0 ? "−" : "+"} ${fmt(Math.abs(q), 1)}`;
      addReadout(ctx, [
        ["First walk z", fmtComplex(zRe, zIm, 1), "var(--cx-mint)"],
        ["Second walk w", fmtComplex(wRe, wIm, 1), "var(--cx-blue)"],
        ["Sum z + w", fmtComplex(sumRe, sumIm, 1), "var(--cx-amber)"],
        ["Real | Imag", `${fmtPair(zRe, wRe)} | ${fmtPair(zIm, wIm)}`],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("2+i & 1+1.5i", () => {
        zRe = 2; zIm = 1; wRe = 1; wIm = 1.5;
        ctx.sfx.pop();
        render();
      }, { className: "cx-btn-mint" }),
      ctx.btn("3−i & −1+2i", () => {
        zRe = 3; zIm = -1; wRe = -1; wIm = 2;
        ctx.sfx.pop();
        render();
      }, { className: "cx-btn-sky" }),
      ctx.btn("Cancel to 0", () => {
        wRe = -zRe; wIm = -zIm;
        ctx.sfx.win();
        render();
      }, { className: "cx-btn-amber" }),
    ]);

    render();
  }

  // 3. 7-12: Conjugate Mirror z̄
  function mountConjugateMirror(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Conjugate reflection across the real axis", "0 0 640 400");
    ctx.stage.append(svg);

    let re = 2.0;
    let im = 1.5;
    let mode = "mirror"; // mirror | sum | product

    const ox = 320;
    const oy = 200;
    const sc = 38;

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const zHandle = ctx.handle(handleLayer, ox + re * sc, oy - im * sc, {
      color: "var(--cx-mint)",
      r: 12,
      hitR: 25,
      label: "z",
      pulse: true,
      attrs: { "aria-label": "Drag z above or below the real-axis mirror" },
      onDrag: {
        onMove: (px, py) => {
          const snap = (v, lo, hi) => clamp(Math.round(v * 4) / 4, lo, hi);
          re = snap((px - ox) / sc, -3.25, 3.25);
          im = snap((oy - py) / sc, -3.25, 3.25);
          ctx.sfx.tone(280 + Math.abs(im) * 70, 0.04);
          render();
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      drawPlane(ctx, drawLayer, ox, oy, sc, 7, 4, { unitCircle: true });

      // Glowing mirror axis
      ctx.shape(drawLayer, "line", {
        x1: ox - 7 * sc,
        y1: oy,
        x2: ox + 7 * sc,
        y2: oy,
        stroke: "var(--cx-violet)",
        "stroke-width": 3.5,
        opacity: 0.75,
      });

      const zx = ox + re * sc;
      const zy = oy - im * sc;
      const zbx = ox + re * sc;
      const zby = oy + im * sc;

      // Mirror chord connecting z and z̄
      ctx.shape(drawLayer, "line", {
        x1: zx,
        y1: zy,
        x2: zbx,
        y2: zby,
        stroke: "var(--cx-violet)",
        "stroke-width": 2,
        "stroke-dasharray": "5 4",
      });

      drawArrow(ctx, drawLayer, ox, oy, zx, zy, "var(--cx-mint)", 4.5);
      drawArrow(ctx, drawLayer, ox, oy, zbx, zby, "var(--cx-coral)", 4.5);
      ctx.shape(drawLayer, "circle", { cx: zbx, cy: zby, r: 7, fill: "var(--cx-coral)" });
      ctx.shape(drawLayer, "text", {
        x: zbx + 14,
        y: zby + (im >= 0 ? 15 : -8),
        "font-size": 14,
        "font-weight": 800,
        fill: "var(--cx-coral)",
      }, "z̄");

      const sumRe = 2 * re;
      const normSq = re * re + im * im;

      if (mode === "sum") {
        const sx = ox + sumRe * sc;
        ctx.shape(drawLayer, "line", {
          x1: zx,
          y1: zy,
          x2: sx,
          y2: oy,
          stroke: "var(--cx-coral)",
          "stroke-width": 2.5,
          "stroke-dasharray": "6 4",
        });
        drawArrow(ctx, drawLayer, ox, oy, sx, oy, "var(--cx-amber)", 5);
        ctx.shape(drawLayer, "circle", { cx: sx, cy: oy, r: 7, fill: "var(--cx-amber)" });
        ctx.shape(drawLayer, "text", {
          x: sx,
          y: oy - 14,
          "text-anchor": "middle",
          "font-size": 13,
          "font-weight": 800,
          fill: "var(--cx-amber)",
        }, `2a = ${fmt(sumRe)}`);
      } else if (mode === "product") {
        // Show squared-length box & real axis product marker
        const prodClamped = clamp(normSq, 0, 6.8);
        const px = ox + prodClamped * sc;
        drawArrow(ctx, drawLayer, ox, oy, px, oy, "var(--cx-amber)", 5);
        ctx.shape(drawLayer, "circle", { cx: px, cy: oy, r: 7, fill: "var(--cx-amber)" });
        ctx.shape(drawLayer, "text", {
          x: px,
          y: oy - 14,
          "text-anchor": "middle",
          "font-size": 13,
          "font-weight": 800,
          fill: "var(--cx-amber)",
        }, `|z|² = ${fmt(normSq)}`);
      }

      moveHandle(zHandle, zx, zy, "var(--cx-mint)");

      if (mode === "sum") {
        setStatus(ctx, `z + z̄ = ${fmt(sumRe)} (imaginary parts cancel!)`, "good");
      } else if (mode === "product") {
        setStatus(ctx, `z·z̄ = ${fmt(normSq)} + 0i (always real & ≥ 0!)`, "good");
      } else {
        setStatus(ctx, `Mirror flips +bi to −bi across the real axis!`, "");
      }

      addReadout(ctx, [
        ["z = a + bi", fmtComplex(re, im), "var(--cx-mint)"],
        ["Conjugate z̄", fmtComplex(re, -im), "var(--cx-coral)"],
        ["Sum z + z̄ = 2a", `${fmt(sumRe)} + 0.00i`, "var(--cx-amber)"],
        ["Product z·z̄", `${fmt(normSq)} = |z|²`, "var(--cx-violet)"],
      ]);
    }

    const modeChips = ctx.chipGroup(
      [
        ["mirror", "Mirror"],
        ["sum", "z + z̄ = 2a"],
        ["product", "z·z̄ = |z|²"],
      ],
      mode,
      (val) => {
        mode = val;
        render();
      },
    );
    ctrlRow(ctx, [modeChips]);
    ctrlRow(ctx, [
      ctx.btn("2 + 1.5i", () => { re = 2; im = 1.5; ctx.sfx.pop(); render(); }, { className: "cx-btn-mint" }),
      ctx.btn("−1.5 + 2i", () => { re = -1.5; im = 2; ctx.sfx.pop(); render(); }, { className: "cx-btn-sky" }),
      ctx.btn("Pure 2i", () => { re = 0; im = 2; ctx.sfx.chime(); render(); }, { className: "cx-btn-violet" }),
    ]);

    render();
  }

  // 4. 7-12: Multiply: Stretch & Spin
  function mountStretchAndSpin(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Multiplying two complex numbers stretches lengths and adds angles", "0 0 640 400");
    ctx.stage.append(svg);

    let r1 = 1.4;
    let deg1 = 30;
    let r2 = 1.3;
    let deg2 = 45;

    const ox = 320;
    const oy = 200;
    const sc = 36;

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    function dragPolar(px, py) {
      const dx = (px - ox) / sc;
      const dy = (oy - py) / sc;
      const r = clamp(Math.round(Math.hypot(dx, dy) * 10) / 10, 0.5, 2.0);
      const deg = (Math.round((((Math.atan2(dy, dx) * 180) / Math.PI + 360) % 360) / 5) * 5) % 360;
      return [r, deg];
    }

    const h1 = ctx.handle(handleLayer, ox, oy, {
      color: "var(--cx-mint)",
      r: 12,
      hitR: 25,
      label: "1",
      pulse: true,
      attrs: { "aria-label": "Drag first complex arrow z1" },
      onDrag: {
        onMove: (px, py) => {
          [r1, deg1] = dragPolar(px, py);
          ctx.sfx.tone(240 + deg1 * 0.8, 0.04);
          render();
        },
      },
    });

    const h2 = ctx.handle(handleLayer, ox, oy, {
      color: "var(--cx-blue)",
      r: 12,
      hitR: 25,
      label: "2",
      attrs: { "aria-label": "Drag second complex arrow z2" },
      onDrag: {
        onMove: (px, py) => {
          [r2, deg2] = dragPolar(px, py);
          ctx.sfx.tone(300 + deg2 * 0.8, 0.04);
          render();
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      drawPlane(ctx, drawLayer, ox, oy, sc, 5, 4.2, { unitCircle: true });
      for (const rad of [2, 3, 4]) {
        ctx.shape(drawLayer, "circle", {
          cx: ox,
          cy: oy,
          r: rad * sc,
          fill: "none",
          stroke: "var(--cx-grid)",
          "stroke-width": 1,
        });
      }

      const t1 = (deg1 * Math.PI) / 180;
      const t2 = (deg2 * Math.PI) / 180;
      const z1x = ox + r1 * Math.cos(t1) * sc;
      const z1y = oy - r1 * Math.sin(t1) * sc;
      const z2x = ox + r2 * Math.cos(t2) * sc;
      const z2y = oy - r2 * Math.sin(t2) * sc;

      const rProd = r1 * r2;
      const degProd = (deg1 + deg2) % 360;
      const tp = ((deg1 + deg2) * Math.PI) / 180;
      const px = ox + rProd * Math.cos(tp) * sc;
      const py = oy - rProd * Math.sin(tp) * sc;

      // Angle arcs
      if (deg1 > 0) {
        ctx.shape(drawLayer, "path", {
          d: drawArcPath(ox, oy, 24, 0, deg1),
          fill: "none",
          stroke: "var(--cx-mint)",
          "stroke-width": 3,
        });
      }
      if (deg2 > 0) {
        ctx.shape(drawLayer, "path", {
          d: drawArcPath(ox, oy, 32, deg1, deg1 + deg2),
          fill: "none",
          stroke: "var(--cx-blue)",
          "stroke-width": 3,
          "stroke-dasharray": "4 3",
        });
      }

      drawArrow(ctx, drawLayer, ox, oy, z1x, z1y, "var(--cx-mint)", 4);
      drawArrow(ctx, drawLayer, ox, oy, z2x, z2y, "var(--cx-blue)", 4);
      drawArrow(ctx, drawLayer, ox, oy, px, py, "var(--cx-amber)", 5);
      ctx.shape(drawLayer, "circle", { cx: px, cy: py, r: 7, fill: "var(--cx-amber)" });
      ctx.shape(drawLayer, "text", {
        x: px + (Math.cos(tp) >= 0 ? 12 : -12),
        y: py + (Math.sin(tp) >= 0 ? -10 : 16),
        "text-anchor": Math.cos(tp) >= 0 ? "start" : "end",
        "font-size": 13,
        "font-weight": 800,
        fill: "var(--cx-amber)",
      }, "z₁·z₂");

      moveHandle(h1, z1x, z1y, "var(--cx-mint)");
      moveHandle(h2, z2x, z2y, "var(--cx-blue)");

      setStatus(ctx, `Lengths ${fmt(r1, 2)}×${fmt(r2, 2)}=${fmt(rProd)}, Angles ${deg1}°+${deg2}°=${degProd}°`, "");

      addReadout(ctx, [
        ["z₁ (r₁∠θ₁)", `${fmt(r1, 2)} ∠ ${deg1}°`, "var(--cx-mint)"],
        ["z₂ (r₂∠θ₂)", `${fmt(r2, 2)} ∠ ${deg2}°`, "var(--cx-blue)"],
        ["Product r₁·r₂", `${fmt(rProd)} ∠ ${degProd}°`, "var(--cx-amber)"],
        ["Cartesian z₁·z₂", fmtComplex(rProd * Math.cos(tp), rProd * Math.sin(tp))],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Spin z₂ +30°", () => {
        deg2 = (deg2 + 30) % 360;
        ctx.sfx.chime();
        render();
      }, { primary: true }),
      ctx.btn("× i (1∠90°)", () => {
        r2 = 1.0; deg2 = 90;
        ctx.sfx.pop();
        render();
      }, { className: "cx-btn-sky" }),
    ]);

    ctrlRow(ctx, [
      ctx.btn("Unit Circle", () => {
        r1 = 1.0; r2 = 1.0; deg1 = 45; deg2 = 60;
        ctx.sfx.pop();
        render();
      }, { className: "cx-btn-mint" }),
      ctx.btn("Cancel Angle", () => {
        r2 = clamp(1 / Math.max(0.5, r1), 0.5, 2.0);
        deg2 = (360 - deg1) % 360;
        ctx.sfx.win();
        render();
      }, { className: "cx-btn-amber" }),
    ]);

    render();
  }

  // 5. HS: Polar r∠θ ↔ x + iy
  function mountPolarUnitCircle(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Polar radius and angle linked to x + iy coordinates", "0 0 640 400");
    ctx.stage.append(svg);

    let r = 2.0;
    let deg = 45;
    let snapSpecial = true;

    const ox = 320;
    const oy = 200;
    const sc = 52;
    const specialAngles = [0, 30, 45, 60, 90, 120, 135, 150, 180, 210, 225, 240, 270, 300, 315, 330];

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const zHandle = ctx.handle(handleLayer, ox, oy, {
      color: "var(--cx-mint)",
      r: 13,
      hitR: 26,
      label: "z",
      pulse: true,
      attrs: { "aria-label": "Drag z along polar circles and rays" },
      onDrag: {
        onMove: (px, py) => {
          const dx = (px - ox) / sc;
          const dy = (oy - py) / sc;
          r = clamp(Math.round(Math.hypot(dx, dy) * 10) / 10, 0.5, 2.8);
          let rawDeg = ((Math.atan2(dy, dx) * 180) / Math.PI + 360) % 360;
          if (snapSpecial) {
            let best = rawDeg;
            let bestDiff = 999;
            for (const sa of specialAngles) {
              const d = Math.min(Math.abs(rawDeg - sa), 360 - Math.abs(rawDeg - sa));
              if (d < bestDiff) {
                bestDiff = d;
                best = sa;
              }
            }
            deg = bestDiff <= 9 ? best : Math.round(rawDeg);
          } else {
            deg = Math.round(rawDeg);
          }
          ctx.sfx.tone(260 + deg * 0.7, 0.04);
          render();
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      drawPlane(ctx, drawLayer, ox, oy, sc, 4, 3, { labels: false });

      // Concentric polar circles
      for (const rad of [1, 2, 2.8]) {
        ctx.shape(drawLayer, "circle", {
          cx: ox,
          cy: oy,
          r: rad * sc,
          fill: "none",
          stroke: rad === 1 ? "var(--cx-mint)" : "var(--cx-grid)",
          "stroke-width": rad === 1 ? 2 : 1.2,
          "stroke-dasharray": rad === 1 ? "5 4" : null,
        });
      }
      // Special rays
      for (const sa of [30, 45, 60, 120, 135, 150]) {
        const rad = (sa * Math.PI) / 180;
        const len = 2.95 * sc;
        ctx.shape(drawLayer, "line", {
          x1: ox - len * Math.cos(rad),
          y1: oy + len * Math.sin(rad),
          x2: ox + len * Math.cos(rad),
          y2: oy - len * Math.sin(rad),
          stroke: "var(--cx-grid)",
          "stroke-width": 1,
          "stroke-dasharray": "3 4",
        });
      }

      const th = (deg * Math.PI) / 180;
      const xVal = r * Math.cos(th);
      const yVal = r * Math.sin(th);
      const zx = ox + xVal * sc;
      const zy = oy - yVal * sc;

      // Filled right triangle
      ctx.shape(drawLayer, "polygon", {
        points: `${ox},${oy} ${zx.toFixed(1)},${oy} ${zx.toFixed(1)},${zy.toFixed(1)}`,
        fill: "var(--cx-mint-fill)",
        stroke: "none",
      });
      ctx.shape(drawLayer, "line", { x1: ox, y1: oy, x2: zx, y2: oy, stroke: "var(--cx-blue)", "stroke-width": 3.5 });
      ctx.shape(drawLayer, "line", { x1: zx, y1: oy, x2: zx, y2: zy, stroke: "var(--cx-coral)", "stroke-width": 3.5 });

      if (deg > 0) {
        ctx.shape(drawLayer, "path", {
          d: drawArcPath(ox, oy, 28, 0, deg),
          fill: "none",
          stroke: "var(--cx-amber)",
          "stroke-width": 3,
        });
      }
      drawArrow(ctx, drawLayer, ox, oy, zx, zy, "var(--cx-mint)", 4.5);
      moveHandle(zHandle, zx, zy, "var(--cx-mint)");

      setStatus(ctx, `${fmt(r, 1)}∠${deg}° = ${fmtComplex(xVal, yVal)}`, "");

      addReadout(ctx, [
        ["Polar (r, θ)", `${fmt(r, 1)} ∠ ${deg}° (${fmt(th, 2)} rad)`, "var(--cx-amber)"],
        ["x = r cos θ", fmt(xVal), "var(--cx-blue)"],
        ["y = r sin θ", fmt(yVal), "var(--cx-coral)"],
        ["Cartesian", fmtComplex(xVal, yVal), "var(--cx-mint)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("30°", () => { deg = 30; ctx.sfx.pop(); render(); }, { className: "cx-btn-sky" }),
      ctx.btn("45°", () => { deg = 45; ctx.sfx.pop(); render(); }, { className: "cx-btn-mint" }),
      ctx.btn("60°", () => { deg = 60; ctx.sfx.pop(); render(); }, { className: "cx-btn-amber" }),
      ctx.btn("r = 1", () => { r = 1.0; ctx.sfx.chime(); render(); }, { className: "cx-btn-violet" }),
    ]);

    const snapChips = ctx.chipGroup(
      [
        ["snap", "Snap 30°/45°"],
        ["free", "Free Drag"],
      ],
      "snap",
      (v) => {
        snapSpecial = v === "snap";
        render();
      },
    );
    ctrlRow(ctx, [snapChips]);

    render();
  }

  // 6. HS: Roots of Unity (z^n = 1)
  function mountRootsOfUnity(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Regular polygon of nth roots of unity on the unit circle", "0 0 640 400");
    ctx.stage.append(svg);

    let n = 5;
    let k = 1;
    let shownPowers = n;
    let dragAng = null;

    const ox = 320;
    const oy = 200;
    const R = 132;

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const clickLayer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});

    const rootPt = (j) => {
      const ang = (2 * Math.PI * j) / n;
      return [ox + R * Math.cos(ang), oy - R * Math.sin(ang)];
    };

    const selectorHandle = ctx.handle(handleLayer, ...rootPt(k), {
      color: "var(--cx-amber)",
      r: 13,
      hitR: 26,
      label: "ζ",
      pulse: true,
      attrs: { "aria-label": "Drag selector around the unit circle to pick root zeta_k" },
      onDrag: {
        onMove: (px, py) => {
          dragAng = (Math.atan2(oy - py, px - ox) + 2 * Math.PI) % (2 * Math.PI);
          const nextK = Math.round((dragAng * n) / (2 * Math.PI)) % n;
          if (nextK !== k) {
            k = nextK;
            shownPowers = n;
            ctx.sfx.tone(330 + k * 45, 0.05);
          }
          render();
        },
        onEnd: () => {
          dragAng = null;
          ctx.sfx.pop();
          render();
        },
      },
    });

    function gcd(a, b) {
      let x = Math.abs(a);
      let y = Math.abs(b);
      while (y) {
        const t = y;
        y = x % y;
        x = t;
      }
      return x || 1;
    }

    function render() {
      drawLayer.replaceChildren();
      clickLayer.replaceChildren();

      // Unit circle & axes
      ctx.shape(drawLayer, "line", { x1: ox - R - 28, y1: oy, x2: ox + R + 28, y2: oy, stroke: "var(--cx-grid)", "stroke-width": 1.6 });
      ctx.shape(drawLayer, "line", { x1: ox, y1: oy - R - 28, x2: ox, y2: oy + R + 28, stroke: "var(--cx-grid)", "stroke-width": 1.6 });
      ctx.shape(drawLayer, "circle", {
        cx: ox,
        cy: oy,
        r: R,
        fill: "none",
        stroke: "var(--cx-blue)",
        "stroke-width": 2.4,
      });

      // Polygon outline
      const polyPts = [];
      for (let j = 0; j < n; j++) polyPts.push(rootPt(j));
      ctx.shape(drawLayer, "polygon", {
        points: polyPts.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" "),
        fill: "var(--cx-blue-fill)",
        stroke: "var(--cx-blue)",
        "stroke-width": 2,
      });

      // Power hops: 1 -> ζ_k -> ζ_k^2 -> ...
      let curX = ox + R;
      let curY = oy;
      const visited = new Set([0]);
      for (let p = 1; p <= shownPowers; p++) {
        const idx = (p * k) % n;
        visited.add(idx);
        const [nx, ny] = rootPt(idx);
        drawArrow(ctx, drawLayer, curX, curY, nx, ny, "var(--cx-amber)", 3.2);
        curX = nx;
        curY = ny;
      }

      // Clickable root nodes
      for (let j = 0; j < n; j++) {
        const [rx, ry] = rootPt(j);
        const isPicked = j === k;
        const isHit = visited.has(j);
        const node = ctx.shape(clickLayer, "g", { class: "cx-clickable" });
        ctx.shape(node, "circle", { cx: rx, cy: ry, r: 22, fill: "transparent" });
        ctx.shape(node, "circle", {
          cx: rx,
          cy: ry,
          r: isPicked ? 9 : 7,
          fill: isHit ? "var(--cx-mint)" : "var(--cx-panel)",
          stroke: "var(--cx-mint)",
          "stroke-width": 2.5,
        });
        const ang = (2 * Math.PI * j) / n;
        const lx = ox + (R + 22) * Math.cos(ang);
        const ly = oy - (R + 22) * Math.sin(ang) + 4;
        ctx.shape(drawLayer, "text", {
          x: lx,
          y: ly,
          "text-anchor": "middle",
          "font-size": 12.5,
          "font-weight": 800,
          fill: isPicked ? "var(--cx-amber)" : "var(--cx-ink)",
        }, j === 0 ? "1" : `ζ${j}`);
        node.addEventListener("click", () => {
          k = j;
          shownPowers = n;
          ctx.sfx.chime();
          render();
        });
      }

      if (dragAng !== null) {
        moveHandle(selectorHandle, ox + R * Math.cos(dragAng), oy - R * Math.sin(dragAng), "var(--cx-amber)");
      } else {
        moveHandle(selectorHandle, ...rootPt(k), "var(--cx-amber)");
      }

      const cycleLen = n / gcd(n, k);
      const angDeg = Math.round((360 * k) / n);
      const zRe = Math.cos((2 * Math.PI * k) / n);
      const zIm = Math.sin((2 * Math.PI * k) / n);
      if (cycleLen === n) {
        setStatus(ctx, `ζ${k} visits all ${n} corners and returns to 1!`, "good");
      } else {
        setStatus(ctx, `ζ${k} hops in a ${cycleLen}-step loop back to 1!`, "");
      }

      addReadout(ctx, [
        ["Order n", `z^${n} = 1`, "var(--cx-blue)"],
        [
          dragAng !== null ? `Near ζ${k}` : `Picked ζ${k}`,
          dragAng !== null
            ? `${fmtComplex(zRe, zIm)} (${Math.round((dragAng * 180) / Math.PI)}°)`
            : `${fmtComplex(zRe, zIm)} (${angDeg}°)`,
          "var(--cx-amber)",
        ],
        ["Powers Shown", `${shownPowers} / ${n} (${cycleLen}-cycle)`, "var(--cx-mint)"],
        ["Primitive?", cycleLen === n ? "Yes (visits all)" : `No (${cycleLen} corners)`],
      ]);
    }

    const nChips = ctx.chipGroup(
      ["2", "3", "4", "5", "6", "8"].map((v) => [v, `n=${v}`]),
      String(n),
      (val) => {
        n = Number(val);
        k = Math.min(1, n - 1);
        shownPowers = n;
        render();
      },
    );
    ctrlRow(ctx, [nChips]);

    ctrlRow(ctx, [
      ctx.btn("Step Power ×ζ", () => {
        shownPowers = shownPowers >= n ? 1 : shownPowers + 1;
        if (shownPowers === n) ctx.sfx.win();
        else ctx.sfx.chime();
        render();
      }, { primary: true }),
      ctx.btn("Show All Powers", () => {
        shownPowers = n;
        ctx.sfx.pop();
        render();
      }, { className: "cx-btn-mint" }),
    ]);

    render();
  }

  // 7. UG: Euler's Formula & Spirals
  function mountEulersSpiral(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Euler spiral e^((a+ib)t) on Argand plane and waveform graph", "0 0 640 400");
    ctx.stage.append(svg);

    let a = -0.15;
    let b = 2.0;
    let t = 4.5;
    let rafId = null;

    const defs = ctx.shape(svg, "defs", {});
    const clip = ctx.shape(defs, "clipPath", { id: "cx-spiral-clip" });
    ctx.shape(clip, "rect", { x: 24, y: 24, width: 336, height: 352, rx: 14 });

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const spiralClipped = ctx.shape(svg, "g", { "clip-path": "url(#cx-spiral-clip)", "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    // Left Argand center
    const ox = 192;
    const oy = 200;
    const sc = 48;

    // Top-right s-plane pad: a in [-0.45, 0.45], b in [-3, 3]
    const padX = 382;
    const padY = 42;
    const padW = 232;
    const padH = 136;
    const sOx = padX + padW / 2;
    const sOy = padY + padH / 2;
    const sAx = 210; // px per unit a
    const sBy = 19; // px per unit b

    // Bottom-right time scrub bar: t in [0.2, 2*PI]
    const trkX1 = 396;
    const trkX2 = 602;
    const trkY = 352;
    const tMax = Math.PI * 2;

    const sHandle = ctx.handle(handleLayer, sOx + a * sAx, sOy - b * sBy, {
      color: "var(--cx-violet)",
      r: 11,
      hitR: 24,
      label: "s",
      pulse: true,
      attrs: { "aria-label": "Drag s = a + ib pole to change growth a and spin b" },
      onDrag: {
        onMove: (px, py) => {
          a = clamp(Math.round(((px - sOx) / sAx) * 20) / 20, -0.45, 0.45);
          if (Math.abs(a) < 0.04) a = 0;
          b = clamp(Math.round(((sOy - py) / sBy) * 4) / 4, -3.0, 3.0);
          ctx.sfx.tone(240 + (a + 0.5) * 180, 0.04);
          render();
        },
      },
    });

    const tHandle = ctx.handle(handleLayer, trkX1, trkY, {
      color: "var(--cx-amber)",
      r: 11,
      hitR: 24,
      label: "t",
      attrs: { "aria-label": "Scrub time t along Euler spiral" },
      onDrag: {
        onMove: (px) => {
          const frac = clamp((px - trkX1) / (trkX2 - trkX1), 0.04, 1);
          t = Number((frac * tMax).toFixed(2));
          render();
        },
      },
    });

    function stopAnim() {
      if (rafId != null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
    }
    ctx.onCleanup(stopAnim);

    function render() {
      drawLayer.replaceChildren();
      spiralClipped.replaceChildren();

      // Left frame
      ctx.shape(drawLayer, "rect", {
        x: 24, y: 24, width: 336, height: 352, rx: 14,
        fill: "var(--cx-panel)", stroke: "var(--cx-panel-stroke)", "stroke-width": 1.5,
      });
      drawPlane(ctx, spiralClipped, ox, oy, sc, 3.2, 3.2, { unitCircle: true });

      // True un-clamped spiral geometry clipped mathematically to [28..356] x [28..372]
      const rawPts = [];
      const steps = 160;
      for (let i = 0; i <= steps; i++) {
        const tau = (t * i) / steps;
        const mag = Math.min(25, Math.exp(a * tau));
        const rx = mag * Math.cos(b * tau);
        const ry = mag * Math.sin(b * tau);
        rawPts.push([ox + rx * sc, oy - ry * sc]);
      }
      const spiralD = buildClippedPath(rawPts, 28, 28, 356, 372);
      if (spiralD) {
        ctx.shape(spiralClipped, "path", {
          d: spiralD,
          fill: "none",
          stroke: a > 0.01 ? "var(--cx-coral)" : a < -0.01 ? "var(--cx-blue)" : "var(--cx-mint)",
          "stroke-width": 3,
          "stroke-linecap": "round",
          "stroke-linejoin": "round",
        });
      }

      const curMag = Math.exp(a * t);
      const curRe = curMag * Math.cos(b * t);
      const curIm = curMag * Math.sin(b * t);
      const trueTipX = ox + curRe * sc;
      const trueTipY = oy - curIm * sc;
      const arrowSeg = clipSegment(ox, oy, trueTipX, trueTipY, 32, 32, 352, 368);
      if (arrowSeg) {
        drawArrow(ctx, spiralClipped, arrowSeg[0], arrowSeg[1], arrowSeg[2], arrowSeg[3], "var(--cx-amber)", 4);
      }
      if (trueTipX >= 30 && trueTipX <= 354 && trueTipY >= 30 && trueTipY <= 370) {
        ctx.shape(spiralClipped, "circle", { cx: trueTipX, cy: trueTipY, r: 6.5, fill: "var(--cx-amber)" });
      }

      // Right top: s-plane pad
      ctx.shape(drawLayer, "rect", {
        x: padX, y: padY, width: padW, height: padH, rx: 12,
        fill: "var(--cx-panel)", stroke: "var(--cx-panel-stroke)", "stroke-width": 1.5,
      });
      ctx.shape(drawLayer, "text", { x: padX + 8, y: padY - 7, "font-size": 12, "font-weight": 800, fill: "var(--cx-muted)" }, "Pole s = a + ib (drag)");
      ctx.shape(drawLayer, "line", { x1: sOx, y1: padY + 8, x2: sOx, y2: padY + padH - 8, stroke: "var(--cx-mint)", "stroke-width": 2, "stroke-dasharray": "4 4" });
      ctx.shape(drawLayer, "line", { x1: padX + 8, y1: sOy, x2: padX + padW - 8, y2: sOy, stroke: "var(--cx-grid)", "stroke-width": 1.4 });
      ctx.shape(drawLayer, "text", { x: padX + 12, y: padY + 18, "font-size": 10.5, "font-weight": 700, fill: "var(--cx-blue)" }, "a<0 decay");
      ctx.shape(drawLayer, "text", { x: padX + padW - 12, y: padY + 18, "text-anchor": "end", "font-size": 10.5, "font-weight": 700, fill: "var(--cx-coral)" }, "a>0 bloom");

      // Right middle: Re & Im wave box
      const wX = 382;
      const wY = 198;
      const wW = 232;
      const wH = 110;
      const wMid = wY + wH / 2;
      ctx.shape(drawLayer, "rect", {
        x: wX, y: wY, width: wW, height: wH, rx: 12,
        fill: "var(--cx-panel)", stroke: "var(--cx-panel-stroke)", "stroke-width": 1.5,
      });
      ctx.shape(drawLayer, "line", { x1: wX + 8, y1: wMid, x2: wX + wW - 8, y2: wMid, stroke: "var(--cx-grid)", "stroke-width": 1.2 });
      const rePts = [];
      const imPts = [];
      const waveScale = 22;
      for (let i = 0; i <= 70; i++) {
        const tau = (tMax * i) / 70;
        const px = wX + 10 + ((wW - 20) * tau) / tMax;
        const mag = Math.min(2.1, Math.exp(a * tau));
        const yr = clamp(wMid - mag * Math.cos(b * tau) * waveScale, wY + 8, wY + wH - 8);
        const yi = clamp(wMid - mag * Math.sin(b * tau) * waveScale, wY + 8, wY + wH - 8);
        rePts.push(`${px.toFixed(1)},${yr.toFixed(1)}`);
        imPts.push(`${px.toFixed(1)},${yi.toFixed(1)}`);
      }
      ctx.shape(drawLayer, "polyline", { points: rePts.join(" "), fill: "none", stroke: "var(--cx-blue)", "stroke-width": 2.2 });
      ctx.shape(drawLayer, "polyline", { points: imPts.join(" "), fill: "none", stroke: "var(--cx-coral)", "stroke-width": 2.2 });
      const markerX = wX + 10 + ((wW - 20) * t) / tMax;
      ctx.shape(drawLayer, "line", { x1: markerX, y1: wY + 6, x2: markerX, y2: wY + wH - 6, stroke: "var(--cx-amber)", "stroke-width": 2, "stroke-dasharray": "4 3" });
      ctx.shape(drawLayer, "text", { x: wX + 10, y: wY + 15, "font-size": 10.5, "font-weight": 800, fill: "var(--cx-blue)" }, "Re(z)");
      ctx.shape(drawLayer, "text", { x: wX + 52, y: wY + 15, "font-size": 10.5, "font-weight": 800, fill: "var(--cx-coral)" }, "Im(z)");

      // Time track
      ctx.shape(drawLayer, "text", { x: trkX1, y: trkY - 17, "font-size": 12, "font-weight": 800, fill: "var(--cx-muted)" }, `Time t = ${fmt(t)} rad`);
      ctx.shape(drawLayer, "line", { x1: trkX1, y1: trkY, x2: trkX2, y2: trkY, stroke: "var(--cx-grid)", "stroke-width": 6, "stroke-linecap": "round" });
      const tx = trkX1 + ((trkX2 - trkX1) * t) / tMax;
      ctx.shape(drawLayer, "line", { x1: trkX1, y1: trkY, x2: tx, y2: trkY, stroke: "var(--cx-amber)", "stroke-width": 6, "stroke-linecap": "round" });

      moveHandle(sHandle, sOx + a * sAx, sOy - b * sBy, "var(--cx-violet)");
      moveHandle(tHandle, tx, trkY, "var(--cx-amber)");

      if (a === 0) {
        setStatus(ctx, "a = 0 orbits the unit circle: e^(iθ) = cos θ + i sin θ!", "good");
      } else if (a < 0) {
        setStatus(ctx, `a = ${fmt(a)} < 0 spirals inward toward 0!`, "");
      } else {
        setStatus(ctx, `a = ${fmt(a)} > 0 spirals outward exponentially!`, "");
      }

      addReadout(ctx, [
        ["Exponent s", fmtComplex(a, b), "var(--cx-violet)"],
        ["Time t", `${fmt(t)} rad (${fmt((t * 180) / Math.PI, 0)}°)`, "var(--cx-amber)"],
        ["Radius e^(at)", fmt(curMag, 3), a > 0 ? "var(--cx-coral)" : "var(--cx-blue)"],
        ["e^(st)", fmtComplex(curRe, curIm)],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Circle (a=0)", () => { stopAnim(); a = 0; b = 1; t = 6.28; ctx.sfx.win(); render(); }, { className: "cx-btn-mint" }),
      ctx.btn("Decay (a<0)", () => { stopAnim(); a = -0.25; b = 2.5; t = 5.5; ctx.sfx.pop(); render(); }, { className: "cx-btn-sky" }),
      ctx.btn("Bloom (a>0)", () => { stopAnim(); a = 0.2; b = 2.2; t = 4.2; ctx.sfx.pop(); render(); }, { className: "cx-btn-amber" }),
    ]);

    ctrlRow(ctx, [
      ctx.btn("▶ Animate t", () => {
        stopAnim();
        t = 0.2;
        ctx.sfx.chime();
        const step = () => {
          t += 0.05;
          if (t >= tMax) {
            t = tMax;
            render();
            rafId = null;
            return;
          }
          render();
          rafId = requestAnimationFrame(step);
        };
        rafId = requestAnimationFrame(step);
      }, { primary: true }),
    ]);

    render();
  }

  // 8. UG: Roots Collide & Split Off Axis
  function mountPolynomialRoots(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Quadratic parabola and complex roots colliding and splitting off the real axis", "0 0 640 400");
    ctx.stage.append(svg);

    // Parameterize by vertex (h, k): y = (x - h)^2 + k = x^2 + bx + c
    // where b = -2h, c = h^2 + k, discriminant = b^2 - 4c = -4k!
    let h = 0.5;
    let k = -1.0;

    // Left parabola panel: x in [-3, 3], y in [-3, 3]
    const lx = 164;
    const ly = 200;
    const lsc = 40;

    // Right Argand root plane: re in [-3, 3], im in [-3, 3]
    const rx = 476;
    const ry = 200;
    const rsc = 40;

    const defs = ctx.shape(svg, "defs", {});
    const pClip = ctx.shape(defs, "clipPath", { id: "cx-para-clip" });
    ctx.shape(pClip, "rect", { x: 24, y: 36, width: 280, height: 328, rx: 12 });

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const paraClipped = ctx.shape(svg, "g", { "clip-path": "url(#cx-para-clip)", "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const vertexHandle = ctx.handle(handleLayer, lx + h * lsc, ly - k * lsc, {
      color: "var(--cx-violet)",
      r: 12,
      hitR: 25,
      label: "V",
      pulse: true,
      attrs: { "aria-label": "Drag vertex (h, k) of parabola y = x^2 + bx + c" },
      onDrag: {
        onMove: (px, py) => {
          const snap = (v, lo, hi) => clamp(Math.round(v * 10) / 10, lo, hi);
          h = snap((px - lx) / lsc, -1.8, 1.8);
          k = snap((ly - py) / lsc, -2.2, 2.2);
          if (Math.abs(k) < 0.08) k = 0;
          ctx.sfx.tone(240 + (k + 2.5) * 65, 0.04);
          render();
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      paraClipped.replaceChildren();

      const b = -2 * h;
      const c = h * h + k;
      const disc = -4 * k;

      // Left Panel: Real Parabola
      ctx.shape(drawLayer, "rect", { x: 24, y: 36, width: 280, height: 328, rx: 12, fill: "var(--cx-panel)", stroke: "var(--cx-panel-stroke)", "stroke-width": 1.5 });
      ctx.shape(drawLayer, "text", { x: 164, y: 26, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--cx-muted)" }, "Real Graph y = x² + bx + c");
      drawPlane(ctx, paraClipped, lx, ly, lsc, 3.3, 3.8, { xLabel: "x", yLabel: "y" });

      const yCap = 3.8;
      const span = Math.sqrt(Math.max(0, yCap - k));
      const xStart = Math.max(-3.2, h - span);
      const xEnd = Math.min(3.2, h + span);
      const curvePts = [];
      for (let i = 0; i <= 60; i++) {
        const xv = xStart + ((xEnd - xStart) * i) / 60;
        const yv = clamp((xv - h) * (xv - h) + k, -yCap, yCap);
        curvePts.push(`${(lx + xv * lsc).toFixed(1)},${(ly - yv * lsc).toFixed(1)}`);
      }
      ctx.shape(paraClipped, "polyline", {
        points: curvePts.join(" "),
        fill: "none",
        stroke: "var(--cx-blue)",
        "stroke-width": 3,
      });

      // Right Panel: Argand Root Plane
      ctx.shape(drawLayer, "rect", { x: 336, y: 36, width: 280, height: 328, rx: 12, fill: "var(--cx-panel)", stroke: "var(--cx-panel-stroke)", "stroke-width": 1.5 });
      ctx.shape(drawLayer, "text", { x: 476, y: 26, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--cx-muted)" }, "Argand Roots z₁, z₂");
      drawPlane(ctx, drawLayer, rx, ry, rsc, 3.3, 3.8);

      let z1Label, z2Label;
      if (k < -1e-6) {
        const s = Math.sqrt(-k);
        const r1 = h - s;
        const r2 = h + s;
        for (const rootX of [r1, r2]) {
          ctx.shape(paraClipped, "circle", { cx: lx + rootX * lsc, cy: ly, r: 6.5, fill: "var(--cx-mint)" });
          ctx.shape(drawLayer, "circle", { cx: rx + rootX * rsc, cy: ry, r: 8, fill: "var(--cx-mint)" });
        }
        ctx.shape(drawLayer, "line", { x1: rx + r1 * rsc, y1: ry, x2: rx + r2 * rsc, y2: ry, stroke: "var(--cx-mint)", "stroke-width": 2.5, "stroke-dasharray": "4 3" });
        z1Label = fmtComplex(r1, 0);
        z2Label = fmtComplex(r2, 0);
        setStatus(ctx, "Δ > 0: Two real roots sit on the horizontal axis!", "");
      } else if (Math.abs(k) <= 1e-6) {
        ctx.shape(paraClipped, "circle", { cx: lx + h * lsc, cy: ly, r: 7.5, fill: "var(--cx-amber)" });
        ctx.shape(drawLayer, "circle", { cx: rx + h * rsc, cy: ry, r: 9.5, fill: "var(--cx-amber)" });
        z1Label = fmtComplex(h, 0);
        z2Label = `${fmtComplex(h, 0)} (double)`;
        setStatus(ctx, "Δ = 0 (b² = 4c): Both roots collide into one!", "good");
      } else {
        const s = Math.sqrt(k);
        ctx.shape(drawLayer, "line", { x1: rx + h * rsc, y1: ry - s * rsc, x2: rx + h * rsc, y2: ry + s * rsc, stroke: "var(--cx-coral)", "stroke-width": 2.5, "stroke-dasharray": "4 3" });
        ctx.shape(drawLayer, "circle", { cx: rx + h * rsc, cy: ry - s * rsc, r: 8, fill: "var(--cx-coral)" });
        ctx.shape(drawLayer, "circle", { cx: rx + h * rsc, cy: ry + s * rsc, r: 8, fill: "var(--cx-coral)" });
        z1Label = fmtComplex(h, s);
        z2Label = fmtComplex(h, -s);
        setStatus(ctx, "Δ < 0: Roots split vertically off as conjugates!", "good");
      }

      moveHandle(vertexHandle, lx + h * lsc, ly - k * lsc, "var(--cx-violet)");

      addReadout(ctx, [
        ["Polynomial", `z² ${b < 0 ? "−" : "+"} ${fmt(Math.abs(b), 1)}z ${c < 0 ? "−" : "+"} ${fmt(Math.abs(c), 1)}`, "var(--cx-blue)"],
        ["Δ = b² − 4c", fmt(disc, 2), k > 0 ? "var(--cx-coral)" : k === 0 ? "var(--cx-amber)" : "var(--cx-mint)"],
        ["Root z₁", z1Label],
        ["Root z₂", z2Label],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("2 Real (k<0)", () => { h = 0.5; k = -1.2; ctx.sfx.pop(); render(); }, { className: "cx-btn-mint" }),
      ctx.btn("Collide! (k=0)", () => { h = 0.5; k = 0; ctx.sfx.win(); render(); }, { className: "cx-btn-amber" }),
      ctx.btn("Split (k>0)", () => { h = 0.5; k = 1.4; ctx.sfx.chime(); render(); }, { className: "cx-btn-violet" }),
      ctx.btn("Pure ±1.5i", () => { h = 0; k = 2.25; ctx.sfx.chime(); render(); }, { className: "cx-btn-sky" }),
    ]);

    render();
  }

  // 9. MS: Conformal Maps: z^2, 1/z, Mobius
  function mountMobiusConformal(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Conformal complex maps z squared, 1/z, and Mobius preserving 90 degree corners", "0 0 640 400");
    ctx.stage.append(svg);

    let z0Re = 0.9;
    let z0Im = 0.6;
    let mapKind = "sq"; // sq | inv | mobius
    let probeShape = "grid"; // grid | circle

    const lx = 164;
    const ly = 200;
    const rx = 476;
    const ry = 200;
    const sc = 52;

    const defs = ctx.shape(svg, "defs", {});
    const wClip = ctx.shape(defs, "clipPath", { id: "cx-w-clip" });
    ctx.shape(wClip, "rect", { x: 336, y: 36, width: 280, height: 328, rx: 12 });

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const wClipped = ctx.shape(svg, "g", { "clip-path": "url(#cx-w-clip)", "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const half = 0.45;
    const minPoleDist = half + 0.27; // 0.72 > half * sqrt(2), so square probe never touches pole

    function guardCenter(re, im) {
      let a = clamp(re, -1.9, 1.9);
      let b = clamp(im, -2.1, 2.1);
      if (mapKind === "inv") {
        const d = Math.hypot(a, b);
        if (d < minPoleDist) {
          const ang = d > 1e-4 ? Math.atan2(b, a) : 0.6;
          a = minPoleDist * Math.cos(ang);
          b = minPoleDist * Math.sin(ang);
        }
      } else if (mapKind === "mobius") {
        // Pole at z = -1
        const dx = a + 1;
        const dy = b;
        const d = Math.hypot(dx, dy);
        if (d < minPoleDist) {
          const ang = d > 1e-4 ? Math.atan2(dy, dx) : 0.6;
          a = -1 + minPoleDist * Math.cos(ang);
          b = minPoleDist * Math.sin(ang);
        }
      }
      return [Number(a.toFixed(2)), Number(b.toFixed(2))];
    }

    function evalMap(x, y) {
      if (mapKind === "sq") {
        return [x * x - y * y, 2 * x * y];
      }
      if (mapKind === "inv") {
        const d2 = x * x + y * y;
        if (d2 < 0.04) return null; // guard near z = 0 pole
        return [x / d2, -y / d2];
      }
      // (z - 1) / (z + 1)
      const numRe = x - 1;
      const numIm = y;
      const denRe = x + 1;
      const denIm = y;
      const d2 = denRe * denRe + denIm * denIm;
      if (d2 < 0.04) return null; // guard near z = -1 pole
      return [
        (numRe * denRe + numIm * denIm) / d2,
        (numIm * denRe - numRe * denIm) / d2,
      ];
    }

    const zHandle = ctx.handle(handleLayer, lx + z0Re * sc, ly - z0Im * sc, {
      color: "var(--cx-amber)",
      r: 11,
      hitR: 25,
      label: "z",
      pulse: true,
      attrs: { "aria-label": "Drag conformal probe grid in the z-plane" },
      onDrag: {
        onMove: (px, py) => {
          [z0Re, z0Im] = guardCenter((px - lx) / sc, (py < ly ? ly - py : -(py - ly)) / sc);
          ctx.sfx.tone(250 + Math.hypot(z0Re, z0Im) * 60, 0.04);
          render();
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      wClipped.replaceChildren();

      [z0Re, z0Im] = guardCenter(z0Re, z0Im);

      // Panels
      ctx.shape(drawLayer, "rect", { x: 24, y: 36, width: 280, height: 328, rx: 12, fill: "var(--cx-panel)", stroke: "var(--cx-panel-stroke)", "stroke-width": 1.5 });
      ctx.shape(drawLayer, "rect", { x: 336, y: 36, width: 280, height: 328, rx: 12, fill: "var(--cx-panel)", stroke: "var(--cx-panel-stroke)", "stroke-width": 1.5 });
      ctx.shape(drawLayer, "text", { x: 164, y: 26, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--cx-muted)" }, "Input z-plane (drag probe)");
      ctx.shape(drawLayer, "text", { x: 476, y: 26, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--cx-muted)" }, `Output w = ${mapKind === "sq" ? "z²" : mapKind === "inv" ? "1/z" : "(z−1)/(z+1)"}`);

      drawPlane(ctx, drawLayer, lx, ly, sc, 2.5, 2.8);
      drawPlane(ctx, wClipped, rx, ry, sc, 2.5, 2.8, { xLabel: "u", yLabel: "v" });

      // Pole marker if inv or mobius
      if (mapKind === "inv") {
        ctx.shape(drawLayer, "text", { x: lx, y: ly + 5, "text-anchor": "middle", "font-size": 15, "font-weight": 800, fill: "var(--cx-coral)" }, "×");
      } else if (mapKind === "mobius") {
        ctx.shape(drawLayer, "text", { x: lx - sc, y: ly + 5, "text-anchor": "middle", "font-size": 15, "font-weight": 800, fill: "var(--cx-coral)" }, "×");
      }

      const curves = [];
      if (probeShape === "grid") {
        const offsets = [-half, 0, half];
        offsets.forEach((off, idx) => {
          const ptsH = [];
          const ptsV = [];
          for (let s = 0; s <= 18; s++) {
            const u = -half + (2 * half * s) / 18;
            ptsH.push([z0Re + u, z0Im + off]);
            ptsV.push([z0Re + off, z0Im + u]);
          }
          curves.push({ pts: ptsH, color: idx === 1 ? "var(--cx-mint)" : "var(--cx-blue)", w: idx === 1 ? 3 : 2 });
          curves.push({ pts: ptsV, color: idx === 1 ? "var(--cx-coral)" : "var(--cx-violet)", w: idx === 1 ? 3 : 2 });
        });
      } else {
        const ptsC = [];
        for (let s = 0; s <= 40; s++) {
          const ang = (2 * Math.PI * s) / 40;
          ptsC.push([z0Re + half * Math.cos(ang), z0Im + half * Math.sin(ang)]);
        }
        const ptsH = [];
        const ptsV = [];
        for (let s = 0; s <= 16; s++) {
          const u = -half + (2 * half * s) / 16;
          ptsH.push([z0Re + u, z0Im]);
          ptsV.push([z0Re, z0Im + u]);
        }
        curves.push({ pts: ptsC, color: "var(--cx-blue)", w: 2.5 });
        curves.push({ pts: ptsH, color: "var(--cx-mint)", w: 2.8 });
        curves.push({ pts: ptsV, color: "var(--cx-coral)", w: 2.8 });
      }

      for (const c of curves) {
        const inPts = c.pts.map(([x, y]) => `${(lx + x * sc).toFixed(1)},${(ly - y * sc).toFixed(1)}`).join(" ");
        const mappedPts = c.pts.map(([x, y]) => {
          const res = evalMap(x, y);
          return res ? [rx + res[0] * sc, ry - res[1] * sc] : null;
        });
        const outD = buildClippedPath(mappedPts, 340, 40, 612, 360, 140);
        ctx.shape(drawLayer, "polyline", { points: inPts, fill: "none", stroke: c.color, "stroke-width": c.w });
        if (outD) {
          ctx.shape(wClipped, "path", { d: outD, fill: "none", stroke: c.color, "stroke-width": c.w, "stroke-linecap": "round" });
        }
      }

      const wCenter = evalMap(z0Re, z0Im) || [0, 0];
      const [wu, wv] = wCenter;
      const wx = rx + wu * sc;
      const wy = ry - wv * sc;
      if (wx >= 342 && wx <= 610 && wy >= 42 && wy <= 358) {
        ctx.shape(wClipped, "circle", { cx: wx, cy: wy, r: 6.5, fill: "var(--cx-amber)" });
      }

      moveHandle(zHandle, lx + z0Re * sc, ly - z0Im * sc, "var(--cx-amber)");

      setStatus(ctx, "Lines curve, yet 90° grid intersections stay 90°!", "good");

      addReadout(ctx, [
        ["Center z₀", fmtComplex(z0Re, z0Im), "var(--cx-amber)"],
        ["Mapped w = f(z₀)", fmtComplex(wu, wv), "var(--cx-blue)"],
        ["Map f(z)", mapKind === "sq" ? "z²" : mapKind === "inv" ? "1/z (|z|≥0.25)" : "(z−1)/(z+1)"],
        ["Angle Match", mapKind === "sq" && Math.hypot(z0Re, z0Im) < 0.05 ? "Doubled at z=0" : "90° → 90° Conformal"],
      ]);
    }

    const mapChips = ctx.chipGroup(
      [
        ["sq", "z²"],
        ["inv", "1/z"],
        ["mobius", "(z−1)/(z+1)"],
      ],
      mapKind,
      (v) => {
        mapKind = v;
        render();
      },
    );
    ctrlRow(ctx, [mapChips]);

    const shapeChips = ctx.chipGroup(
      [
        ["grid", "Probe: Grid"],
        ["circle", "Probe: Circle"],
      ],
      probeShape,
      (v) => {
        probeShape = v;
        render();
      },
    );
    ctrlRow(ctx, [shapeChips]);

    render();
  }

  // 10. MS: Mandelbrot Orbit Tracer
  function mountMandelbrotOrbit(rawCtx) {
    const ctx = wrapCtx(rawCtx);

    const stack = ctx.E("div", { class: "cx-mandel-stack" });
    const canvas = ctx.E("canvas", {
      width: "640",
      height: "400",
      "aria-label": "Mandelbrot set fractal backdrop",
    });
    const svg = ctx.svg("Live Mandelbrot orbit tracer z_{k+1} = z_k^2 + c", "0 0 640 400");
    stack.append(canvas, svg);
    ctx.stage.append(stack);

    let cRe = -0.75;
    let cIm = 0.15;

    // Coordinate mapping across 640x400: cRe in [-2.25, 1.05], cIm in [-1.05, 1.05]
    const ox = 434;
    const oy = 200;
    const sc = 152;
    const toPx = (re) => ox + re * sc;
    const toPy = (im) => oy - im * sc;

    function paintMandelbrot() {
      const g2d = canvas.getContext("2d");
      if (!g2d) return;
      const w = canvas.width;
      const h = canvas.height;
      const img = g2d.createImageData(w, h);
      const data = img.data;
      const dark = document.documentElement.dataset.theme === "dark";
      const maxIter = 44;

      for (let py = 0; py < h; py++) {
        const ci = (oy - py) / sc;
        for (let px = 0; px < w; px++) {
          const cr = (px - ox) / sc;
          let zr = 0;
          let zi = 0;
          let iter = 0;
          while (zr * zr + zi * zi <= 4 && iter < maxIter) {
            const nr = zr * zr - zi * zi + cr;
            zi = 2 * zr * zi + ci;
            zr = nr;
            iter++;
          }
          const idx = (py * w + px) * 4;
          if (iter === maxIter) {
            if (dark) {
              data[idx] = 16; data[idx + 1] = 28; data[idx + 2] = 44;
            } else {
              data[idx] = 21; data[idx + 1] = 36; data[idx + 2] = 54;
            }
          } else {
            const t = iter / maxIter;
            if (dark) {
              data[idx] = Math.round(24 + 90 * t);
              data[idx + 1] = Math.round(45 + 170 * Math.sqrt(t));
              data[idx + 2] = Math.round(80 + 165 * t);
            } else {
              data[idx] = Math.round(244 - 165 * t);
              data[idx + 1] = Math.round(240 - 95 * t);
              data[idx + 2] = Math.round(230 - 30 * t);
            }
          }
          data[idx + 3] = 255;
        }
      }
      g2d.putImageData(img, 0, 0);
    }

    paintMandelbrot();

    const themeObs = new MutationObserver(() => paintMandelbrot());
    themeObs.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    ctx.onCleanup(() => themeObs.disconnect());

    const defs = ctx.shape(svg, "defs", {});
    const oClip = ctx.shape(defs, "clipPath", { id: "cx-mandel-clip" });
    ctx.shape(oClip, "rect", { x: 18, y: 18, width: 604, height: 364, rx: 10 });

    const drawLayer = ctx.shape(svg, "g", { "clip-path": "url(#cx-mandel-clip)", "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const cHandle = ctx.handle(handleLayer, toPx(cRe), toPy(cIm), {
      color: "var(--cx-amber)",
      r: 12,
      hitR: 25,
      label: "c",
      pulse: true,
      attrs: { "aria-label": "Drag seed c over the Mandelbrot set" },
      onDrag: {
        onMove: (px, py) => {
          cRe = clamp(Math.round(((px - ox) / sc) * 100) / 100, -2.15, 0.95);
          cIm = clamp(Math.round(((oy - py) / sc) * 100) / 100, -1.15, 1.15);
          ctx.sfx.tone(240 + Math.hypot(cRe, cIm) * 90, 0.03);
          render();
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();

      // Subtle axes & |z|=2 arc clipped inside viewBox
      ctx.shape(drawLayer, "line", { x1: 24, y1: oy, x2: 616, y2: oy, stroke: "var(--cx-axis)", "stroke-width": 1.2, opacity: 0.45 });
      ctx.shape(drawLayer, "line", { x1: ox, y1: 24, x2: ox, y2: 376, stroke: "var(--cx-axis)", "stroke-width": 1.2, opacity: 0.45 });
      const escArc = [];
      for (let i = 0; i <= 80; i++) {
        const ang = (2 * Math.PI * i) / 80;
        const ax = ox + 2 * sc * Math.cos(ang);
        const ay = oy - 2 * sc * Math.sin(ang);
        if (ax >= 24 && ax <= 616 && ay >= 24 && ay <= 376) {
          escArc.push(`${ax.toFixed(1)},${ay.toFixed(1)}`);
        } else if (escArc.length > 1) {
          ctx.shape(drawLayer, "polyline", {
            points: escArc.join(" "),
            fill: "none",
            stroke: "var(--cx-blue)",
            "stroke-width": 1.4,
            "stroke-dasharray": "5 5",
            opacity: 0.45,
          });
          escArc.length = 0;
        } else {
          escArc.length = 0;
        }
      }
      if (escArc.length > 1) {
        ctx.shape(drawLayer, "polyline", {
          points: escArc.join(" "),
          fill: "none",
          stroke: "var(--cx-blue)",
          "stroke-width": 1.4,
          "stroke-dasharray": "5 5",
          opacity: 0.45,
        });
      }

      // Compute orbit z_0=0, z_{k+1} = z_k^2 + c (k=0..24)
      const orbit = [[0, 0]];
      let zr = 0;
      let zi = 0;
      let escapedAt = -1;
      for (let k = 1; k <= 24; k++) {
        const nr = zr * zr - zi * zi + cRe;
        const ni = 2 * zr * zi + cIm;
        zr = nr;
        zi = ni;
        if (!Number.isFinite(zr) || !Number.isFinite(zi) || Math.hypot(zr, zi) > 6) {
          if (escapedAt < 0) escapedAt = k;
          break;
        }
        orbit.push([zr, zi]);
        if (Math.hypot(zr, zi) > 2 && escapedAt < 0) escapedAt = k;
      }

      const pts = orbit.map(([x, y]) => `${clamp(toPx(x), 22, 618).toFixed(1)},${clamp(toPy(y), 22, 378).toFixed(1)}`);
      const orbitStroke = escapedAt < 0 ? "#34d399" : "#fb7185";
      const dotFill = escapedAt < 0 ? "#6ee7b7" : "#fda4af";
      ctx.shape(drawLayer, "polyline", {
        points: pts.join(" "),
        fill: "none",
        stroke: "rgba(15, 23, 42, 0.72)",
        "stroke-width": 4.8,
        "stroke-linecap": "round",
        "stroke-linejoin": "round",
      });
      ctx.shape(drawLayer, "polyline", {
        points: pts.join(" "),
        fill: "none",
        stroke: orbitStroke,
        "stroke-width": 2.6,
        "stroke-linecap": "round",
        "stroke-linejoin": "round",
      });
      orbit.forEach(([x, y], idx) => {
        const px = toPx(x);
        const py = toPy(y);
        if (px >= 22 && px <= 618 && py >= 22 && py <= 378) {
          ctx.shape(drawLayer, "circle", {
            cx: px,
            cy: py,
            r: idx === 0 ? 5 : 3.6,
            fill: dotFill,
            stroke: "rgba(15, 23, 42, 0.72)",
            "stroke-width": 1.2,
          });
        }
      });

      moveHandle(cHandle, toPx(cRe), toPy(cIm), "var(--cx-amber)");

      const last = orbit[orbit.length - 1];
      const lastMag = Math.hypot(last[0], last[1]);
      if (escapedAt < 0) {
        setStatus(ctx, "Bounded! Orbit dances inside the Mandelbrot set!", "good");
      } else {
        setStatus(ctx, `Escaped past |z|=2 at step k=${escapedAt}!`, "warn");
      }

      addReadout(ctx, [
        ["Seed c", fmtComplex(cRe, cIm), "var(--cx-amber)"],
        ["Orbit Fate", escapedAt < 0 ? "Bounded (in M)" : `Escaped at k=${escapedAt}`, escapedAt < 0 ? "var(--cx-mint)" : "var(--cx-coral)"],
        ["Steps Plotted", `${orbit.length - 1} / 24`],
        ["Last |z_k|", fmt(lastMag, 3)],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Cardioid", () => { cRe = -0.2; cIm = 0.1; ctx.sfx.win(); render(); }, { className: "cx-btn-mint" }),
      ctx.btn("Period-2", () => { cRe = -1.0; cIm = 0.0; ctx.sfx.chime(); render(); }, { className: "cx-btn-sky" }),
      ctx.btn("Seahorse", () => { cRe = -0.75; cIm = 0.15; ctx.sfx.chime(); render(); }, { className: "cx-btn-violet" }),
      ctx.btn("Escape!", () => { cRe = -0.2; cIm = 0.9; ctx.sfx.whoosh(); render(); }, { className: "cx-btn-amber" }),
    ]);

    render();
  }

  // 11. PhD: Cauchy Contour & Poles
  function mountCauchyContour(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Cauchy contour loop winding around poles at -1 and +1", "0 0 640 400");
    ctx.stage.append(svg);

    let cxLoop = -1.0;
    let cyLoop = 0.22;
    let radius = 0.72;
    let orient = 1; // +1 CCW, -1 CW
    let fnKind = "sym"; // sym: 1/(z^2 - 1), asym: 2/(z+1) + 1/(z-1)

    const ox = 320;
    const oy = 200;
    const sc = 76;

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    function guardLoop() {
      cxLoop = clamp(cxLoop, -2.1, 2.1);
      cyLoop = clamp(cyLoop, -1.25, 1.25);
      radius = clamp(radius, 0.35, 1.65);
      for (const px of [-1, 1]) {
        const d = Math.hypot(cxLoop - px, cyLoop);
        if (Math.abs(d - radius) < 0.14) {
          if (radius < 1.5) radius = Number((d + 0.16).toFixed(2));
          else radius = Number(Math.max(0.35, d - 0.16).toFixed(2));
        }
      }
      radius = clamp(radius, 0.35, 1.65);
    }

    const centerHandle = ctx.handle(handleLayer, ox + cxLoop * sc, oy - cyLoop * sc, {
      color: "var(--cx-amber)",
      r: 12,
      hitR: 25,
      label: "γ",
      pulse: true,
      attrs: { "aria-label": "Drag circular contour center" },
      onDrag: {
        onMove: (px, py) => {
          cxLoop = Math.round(((px - ox) / sc) * 20) / 20;
          cyLoop = Math.round(((oy - py) / sc) * 20) / 20;
          guardLoop();
          ctx.sfx.tone(240 + Math.hypot(cxLoop, cyLoop) * 60, 0.04);
          render();
        },
      },
    });

    const radHandle = ctx.handle(handleLayer, ox + (cxLoop + radius) * sc, oy - cyLoop * sc, {
      color: "var(--cx-blue)",
      r: 11,
      hitR: 24,
      label: "R",
      attrs: { "aria-label": "Drag contour radius R" },
      onDrag: {
        onMove: (px, py) => {
          const dx = (px - ox) / sc - cxLoop;
          const dy = (oy - py) / sc - cyLoop;
          radius = Math.round(Math.hypot(dx, dy) * 20) / 20;
          guardLoop();
          ctx.sfx.tone(300 + radius * 120, 0.04);
          render();
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      guardLoop();
      drawPlane(ctx, drawLayer, ox, oy, sc, 3.6, 2.2);

      const resMinus = fnKind === "sym" ? -0.5 : 2.0;
      const resPlus = fnKind === "sym" ? 0.5 : 1.0;

      const dMinus = Math.hypot(cxLoop + 1, cyLoop);
      const dPlus = Math.hypot(cxLoop - 1, cyLoop);
      const wMinus = dMinus < radius ? orient : 0;
      const wPlus = dPlus < radius ? orient : 0;
      const resSum = wMinus * resMinus + wPlus * resPlus;

      // Contour circle
      const lcx = ox + cxLoop * sc;
      const lcy = oy - cyLoop * sc;
      const lr = radius * sc;
      ctx.shape(drawLayer, "circle", {
        cx: lcx,
        cy: lcy,
        r: lr,
        fill: "var(--cx-blue-fill)",
        stroke: "var(--cx-blue)",
        "stroke-width": 3,
      });

      // Orientation arrows at top & bottom of contour
      const dir = orient > 0 ? -1 : 1; // CCW goes left at top
      drawArrow(ctx, drawLayer, lcx - dir * 16, lcy - lr, lcx + dir * 18, lcy - lr, "var(--cx-blue)", 3.5);
      drawArrow(ctx, drawLayer, lcx + dir * 16, lcy + lr, lcx - dir * 18, lcy + lr, "var(--cx-blue)", 3.5);

      // Poles at -1 and +1
      for (const [poleX, label, inside, resVal] of [
        [-1, "−1", wMinus !== 0, resMinus],
        [1, "+1", wPlus !== 0, resPlus],
      ]) {
        const px = ox + poleX * sc;
        ctx.shape(drawLayer, "circle", {
          cx: px, cy: oy, r: 12,
          fill: inside ? "var(--cx-coral-fill)" : "var(--cx-panel)",
          stroke: "var(--cx-coral)", "stroke-width": 2.4,
        });
        ctx.shape(drawLayer, "line", { x1: px - 5, y1: oy - 5, x2: px + 5, y2: oy + 5, stroke: "var(--cx-coral)", "stroke-width": 2.4, "stroke-linecap": "round" });
        ctx.shape(drawLayer, "line", { x1: px + 5, y1: oy - 5, x2: px - 5, y2: oy + 5, stroke: "var(--cx-coral)", "stroke-width": 2.4, "stroke-linecap": "round" });
        ctx.shape(drawLayer, "text", {
          x: px, y: oy + 29, "text-anchor": "middle", "font-size": 11.5, "font-weight": 800, fill: "var(--cx-ink)",
        }, `z=${label} (Res ${fmt(resVal, 1)})`);
      }

      moveHandle(centerHandle, lcx, lcy, "var(--cx-amber)");
      moveHandle(radHandle, clamp(lcx + lr, 28, 612), lcy, "var(--cx-blue)");

      if (wMinus === 0 && wPlus === 0) {
        setStatus(ctx, "Holomorphic inside γ: ∮ f(z)dz = 0!", "good");
      } else if (Math.abs(resSum) < 1e-6) {
        setStatus(ctx, "Opposite residues cancel: ∮ f(z)dz = 0!", "good");
      } else {
        setStatus(ctx, `∮ f(z)dz = ${fmt(2 * Math.PI * resSum)}i (${fmt(resSum, 1)}·2πi)`, "");
      }

      addReadout(ctx, [
        ["Contour γ", `${fmtComplex(cxLoop, cyLoop)} (R=${fmt(radius)})`, "var(--cx-blue)"],
        ["Winding n(−1, +1)", `${wMinus}, ${wPlus}`, "var(--cx-coral)"],
        ["Σ n·Res", fmt(resSum, 2), "var(--cx-amber)"],
        ["∮ f(z) dz", `${fmt(2 * Math.PI * resSum, 3)} i`],
      ]);
    }

    const fnChips = ctx.chipGroup(
      [
        ["sym", "1/(z²−1)"],
        ["asym", "2/(z+1)+1/(z−1)"],
      ],
      fnKind,
      (v) => { fnKind = v; render(); },
    );
    ctrlRow(ctx, [fnChips]);

    ctrlRow(ctx, [
      ctx.btn("Wrap −1", () => { cxLoop = -1; cyLoop = 0.22; radius = 0.72; ctx.sfx.chime(); render(); }, { className: "cx-btn-mint" }),
      ctx.btn("Wrap +1", () => { cxLoop = 1; cyLoop = 0.22; radius = 0.72; ctx.sfx.chime(); render(); }, { className: "cx-btn-sky" }),
      ctx.btn("Wrap Both", () => { cxLoop = 0; cyLoop = 0.22; radius = 1.45; ctx.sfx.win(); render(); }, { className: "cx-btn-violet" }),
      ctx.btn(orient > 0 ? "↺ CCW (+1)" : "↻ CW (−1)", (ev) => {
        orient = -orient;
        ev.currentTarget.textContent = orient > 0 ? "↺ CCW (+1)" : "↻ CW (−1)";
        ctx.sfx.whoosh();
        render();
      }, { className: "cx-btn-amber" }),
    ]);

    render();
  }

  // 12. PhD: Riemann Sphere Projection
  function mountRiemannSphere(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Stereographic projection from North Pole N to unit sphere and complex plane", "0 0 640 400");
    ctx.stage.append(svg);

    let zx = 1.1;
    let zy = 0.5;
    let azim = 0.55; // radians around Z
    let tilt = 0.42; // elevation radians in [0.30, 1.10]

    const cx = 310;
    const cy = 204;
    const R = 98;

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    function project(X, Y, Z) {
      const ca = Math.cos(azim);
      const sa = Math.sin(azim);
      const ct = Math.cos(tilt);
      const st = Math.sin(tilt);
      const x1 = X * ca - Y * sa;
      const y1 = X * sa + Y * ca;
      const sx = cx + x1 * R;
      const sy = cy - (Z * ct - y1 * st) * R;
      const depth = y1 * ct + Z * st;
      return [sx, sy, depth];
    }

    function unprojectPlane(px, py) {
      const x1 = (px - cx) / R;
      const st = Math.max(0.28, Math.sin(tilt));
      const y1 = (py - cy) / (R * st);
      const ca = Math.cos(azim);
      const sa = Math.sin(azim);
      let X = x1 * ca + y1 * sa;
      let Y = -x1 * sa + y1 * ca;
      const mag = Math.hypot(X, Y);
      if (mag > 2.4) {
        X = (X / mag) * 2.4;
        Y = (Y / mag) * 2.4;
      }
      return [Number(X.toFixed(2)), Number(Y.toFixed(2))];
    }

    const zHandle = ctx.handle(handleLayer, cx, cy, {
      color: "var(--cx-amber)",
      r: 12,
      hitR: 25,
      label: "z",
      pulse: true,
      attrs: { "aria-label": "Drag complex point z on the equatorial plane" },
      onDrag: {
        onMove: (px, py) => {
          [zx, zy] = unprojectPlane(px, py);
          ctx.sfx.tone(240 + Math.hypot(zx, zy) * 70, 0.04);
          render();
        },
      },
    });

    const camOriginX = 556;
    const camOriginY = 66;
    const camHandle = ctx.handle(handleLayer, camOriginX, camOriginY, {
      color: "var(--cx-violet)",
      r: 11,
      hitR: 24,
      label: "👁",
      attrs: { "aria-label": "Drag to orbit Riemann sphere camera azimuth and tilt" },
      onDrag: {
        onMove: (px, py) => {
          azim = clamp(((px - camOriginX) / 40) * 1.4 + 0.55, -1.6, 2.6);
          tilt = clamp(0.42 + ((camOriginY - py) / 36) * 0.45, 0.30, 1.05);
          render();
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();

      // Translucent equatorial complex plane patch [-2.2, 2.2]^2
      const corners = [
        [-2.2, -2.2],
        [2.2, -2.2],
        [2.2, 2.2],
        [-2.2, 2.2],
      ].map(([x, y]) => project(x, y, 0));
      ctx.shape(drawLayer, "polygon", {
        points: corners.map(([px, py]) => `${clamp(px, 24, 616).toFixed(1)},${clamp(py, 24, 376).toFixed(1)}`).join(" "),
        fill: "var(--cx-plane-fill)",
        stroke: "var(--cx-panel-stroke)",
        "stroke-width": 1.5,
      });

      // Axes on equatorial plane
      const axX1 = project(-2.1, 0, 0);
      const axX2 = project(2.1, 0, 0);
      const axY1 = project(0, -2.1, 0);
      const axY2 = project(0, 2.1, 0);
      ctx.shape(drawLayer, "line", { x1: axX1[0], y1: axX1[1], x2: axX2[0], y2: axX2[1], stroke: "var(--cx-axis)", "stroke-width": 1.6 });
      ctx.shape(drawLayer, "line", { x1: axY1[0], y1: axY1[1], x2: axY2[0], y2: axY2[1], stroke: "var(--cx-axis)", "stroke-width": 1.6 });

      // Sphere silhouette
      ctx.shape(drawLayer, "circle", {
        cx, cy, r: R,
        fill: "var(--cx-sphere-fill)",
        stroke: "var(--cx-blue)",
        "stroke-width": 2.2,
      });

      // Equator circle |z| = 1
      const eqPts = [];
      for (let i = 0; i <= 48; i++) {
        const ang = (2 * Math.PI * i) / 48;
        const [px, py] = project(Math.cos(ang), Math.sin(ang), 0);
        eqPts.push(`${px.toFixed(1)},${py.toFixed(1)}`);
      }
      ctx.shape(drawLayer, "polyline", {
        points: eqPts.join(" "),
        fill: "none",
        stroke: "var(--cx-mint)",
        "stroke-width": 2.2,
        "stroke-dasharray": "5 3",
      });

      // Meridian circle through z
      const zMag = Math.hypot(zx, zy);
      const mAng = zMag > 1e-4 ? Math.atan2(zy, zx) : 0;
      const merPts = [];
      for (let i = 0; i <= 40; i++) {
        const phi = (2 * Math.PI * i) / 40;
        const [px, py] = project(Math.cos(phi) * Math.cos(mAng), Math.cos(phi) * Math.sin(mAng), Math.sin(phi));
        merPts.push(`${px.toFixed(1)},${py.toFixed(1)}`);
      }
      ctx.shape(drawLayer, "polyline", {
        points: merPts.join(" "),
        fill: "none",
        stroke: "var(--cx-grid)",
        "stroke-width": 1.2,
      });

      // Stereographic projection P on unit sphere S^2
      const r2 = zx * zx + zy * zy;
      const X = (2 * zx) / (r2 + 1);
      const Y = (2 * zy) / (r2 + 1);
      const Z = (r2 - 1) / (r2 + 1);

      const nPt = project(0, 0, 1);
      const sPt = project(0, 0, -1);
      const pPt = project(X, Y, Z);
      const zPt = project(zx, zy, 0);

      // Ray from N -> z (and through P)
      if (r2 >= 1) {
        ctx.shape(drawLayer, "line", { x1: nPt[0], y1: nPt[1], x2: zPt[0], y2: zPt[1], stroke: "var(--cx-coral)", "stroke-width": 2.6, "stroke-dasharray": "6 4" });
      } else {
        ctx.shape(drawLayer, "line", { x1: nPt[0], y1: nPt[1], x2: pPt[0], y2: pPt[1], stroke: "var(--cx-coral)", "stroke-width": 2.6, "stroke-dasharray": "6 4" });
      }

      // Poles & Point P
      ctx.shape(drawLayer, "circle", { cx: nPt[0], cy: nPt[1], r: 6, fill: "var(--cx-violet)" });
      ctx.shape(drawLayer, "text", { x: nPt[0] + 10, y: nPt[1] - 4, "font-size": 12.5, "font-weight": 800, fill: "var(--cx-violet)" }, "N = ∞");
      ctx.shape(drawLayer, "circle", { cx: sPt[0], cy: sPt[1], r: 5, fill: "var(--cx-muted)" });
      ctx.shape(drawLayer, "text", { x: sPt[0] + 10, y: sPt[1] + 10, "font-size": 11.5, "font-weight": 800, fill: "var(--cx-muted)" }, "S = 0");

      ctx.shape(drawLayer, "circle", { cx: pPt[0], cy: pPt[1], r: 7.5, fill: "var(--cx-coral)", stroke: "var(--cx-panel)", "stroke-width": 2 });
      ctx.shape(drawLayer, "text", { x: pPt[0] + 12, y: pPt[1] - 6, "font-size": 12.5, "font-weight": 800, fill: "var(--cx-coral)" }, "P(S²)");

      // Camera orbit pad cue
      ctx.shape(drawLayer, "circle", { cx: camOriginX, cy: camOriginY, r: 34, fill: "var(--cx-panel)", stroke: "var(--cx-panel-stroke)", "stroke-width": 1.4 });
      ctx.shape(drawLayer, "text", { x: camOriginX, y: camOriginY + 46, "text-anchor": "middle", "font-size": 11, "font-weight": 800, fill: "var(--cx-muted)" }, "Orbit View");

      moveHandle(zHandle, clamp(zPt[0], 30, 610), clamp(zPt[1], 30, 370), "var(--cx-amber)");
      const camX = camOriginX + ((azim - 0.55) / 1.4) * 26;
      const camY = camOriginY - ((tilt - 0.42) / 0.45) * 24;
      moveHandle(camHandle, clamp(camX, camOriginX - 24, camOriginX + 24), clamp(camY, camOriginY - 24, camOriginY + 24), "var(--cx-violet)");

      if (Math.abs(r2 - 1) < 0.08) {
        setStatus(ctx, "|z| = 1 sits right on the unit sphere's Equator!", "good");
      } else if (r2 < 1) {
        setStatus(ctx, "|z| < 1 maps to the Southern Hemisphere (Z < 0)!", "");
      } else {
        setStatus(ctx, "|z| > 1 climbs north toward N = ∞!", "");
      }

      addReadout(ctx, [
        ["Plane z", fmtComplex(zx, zy), "var(--cx-amber)"],
        ["Radius |z|", fmt(zMag), "var(--cx-mint)"],
        ["Sphere P(X,Y,Z)", `(${fmt(X)}, ${fmt(Y)}, ${fmt(Z)})`, "var(--cx-coral)"],
        ["Hemisphere", Math.abs(r2 - 1) < 0.08 ? "Equator (Z≈0)" : Z > 0 ? "North (→ ∞)" : "South (→ 0)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("z = 0 (South)", () => { zx = 0; zy = 0; ctx.sfx.pop(); render(); }, { className: "cx-btn-sky" }),
      ctx.btn("z = 1 (Equator)", () => { zx = 1; zy = 0; ctx.sfx.win(); render(); }, { className: "cx-btn-mint" }),
      ctx.btn("|z| = 2.2 (North)", () => { zx = 1.6; zy = 1.5; ctx.sfx.chime(); render(); }, { className: "cx-btn-amber" }),
      ctx.btn("Reset View", () => { azim = 0.55; tilt = 0.42; ctx.sfx.whoosh(); render(); }, { className: "cx-btn-violet" }),
    ]);

    render();
  }

  S.create({
    id: "complex_numbers",
    title: "Complex Numbers · Turning Numbers",
    icon: "🧭",
    subtitle: "Numbers that walk sideways, spin by ×i, bloom into spirals, and wrap the Riemann sphere.",
    help: "Drag the glowing handles on every grid to turn, add, mirror, multiply, spiral, and project complex numbers. Open the bigger idea whenever you want the formal math.",
    chapters: [
      {
        id: "quarter-turn-compass",
        tier: "3-6",
        icon: "🧭",
        title: "Quarter-Turn ×i",
        prompt: "Turn left! Spin the gold arrow four times to bring it home.",
        speech: {
          en: "Turn left! Multiplying by i spins the arrow one quarter-turn. Four turns bring it home!",
          fr: "Tourne à gauche ! Multiplier par i fait tourner la flèche d’un quart de tour. Quatre tours la ramènent à la maison !",
          zh: "向左转！乘以 i 会让小箭头逆时针转四分之一圈，转四次就回家啦！",
          yue: "向左轉！乘以 i 會令箭嘴逆時針轉四分一圈，轉四次就返到屋企喇！",
        },
        biggerIdea: {
          summary: "Most numbers only hop forward and backward on a single road. Complex numbers open up a whole flat playground! Multiplying by i spins any arrow 90 degrees counterclockwise—like turning your compass one quarter-turn to the left.",
          formula: "i² = −1,   i³ = −i,   i⁴ = 1\ni · (a + bi) = −b + ai",
          note: "Doubling scales |z| without turning; conjugating flips across the real road.",
        },
        mount: mountQuarterTurn,
      },
      {
        id: "complex-step-grid",
        tier: "3-6",
        icon: "🚶",
        title: "Complex Walk: z + w",
        prompt: "Take two treasure-map walks tip-to-tail across and up the grid.",
        speech: {
          en: "Walk across for the real steps and up for the imaginary steps. Two walks add tip to tail!",
          fr: "Marche à l’horizontale pour le réel et à la verticale pour l’imaginaire. Deux trajets s’ajoutent bout à bout !",
          zh: "先走横向的实数步，再走竖向的虚数步。两个复数相加就是首尾相连！",
          yue: "先橫行實數步，再直行虛數步。兩個複數相加就係頭尾相接！",
        },
        biggerIdea: {
          summary: "Imagine walking east for real numbers and north for imaginary numbers. When you add two complex walks z and w, the sideways steps add together and the up-and-down steps add together separately.",
          formula: "(a + bi) + (c + di) = (a + c) + (b + d)i",
          note: "Complex addition obeys the same tip-to-tail parallelogram rule as 2D vectors.",
        },
        mount: mountComplexWalk,
      },
      {
        id: "conjugate-mirror",
        tier: "7-12",
        icon: "✨",
        title: "Conjugate Mirror z̄",
        prompt: "Peek into the real-axis mirror! Watch imaginary twins cancel.",
        speech: {
          en: "Look into the real-axis mirror! Adding z and its mirror z-bar cancels the imaginary height.",
          fr: "Regarde dans le miroir de l’axe réel ! Additionner z et son conjugué annule la partie imaginaire.",
          zh: "照照实轴镜子！把 z 和它的共轭复数相加，虚部就会抵消成实数！",
          yue: "照下實軸鏡！將 z 同佢嘅共軛複數相加，虛部就會抵銷變返實數！",
        },
        biggerIdea: {
          summary: "Flipping a complex number across the horizontal real road gives its twin, called the conjugate z̄. When the twin and original meet by adding, their up-and-down parts cancel completely; when they multiply, their opposite spins cancel!",
          formula: "z̄ = a − bi\nz + z̄ = 2a ∈ ℝ\nz · z̄ = a² + b² = |z|²",
          note: "Multiplying a denominator by its conjugate turns complex division into simple real division.",
        },
        mount: mountConjugateMirror,
      },
      {
        id: "stretch-and-spin",
        tier: "7-12",
        icon: "🌀",
        title: "Multiply: Stretch & Spin",
        prompt: "Drag both arrows and watch multiplication stretch lengths and add angles!",
        speech: {
          en: "Multiply two complex arrows: their lengths multiply and their turning angles add together!",
          fr: "Multiplie deux flèches complexes : leurs longueurs se multiplient et leurs angles s’additionnent !",
          zh: "两个复数相乘，长度要相乘，旋转的角度则相加！",
          yue: "兩個複數相乘，長度會相乘，轉動嘅角度就會相加！",
        },
        biggerIdea: {
          summary: "Addition slides arrows tip-to-tail, while multiplication is a stretch-and-spin machine. If one arrow stretches by r₁ and turns by θ₁, and the second stretches by r₂ and turns by θ₂, doing both multiplies the stretches and adds the turns!",
          formula: "(r₁∠θ₁) · (r₂∠θ₂) = (r₁r₂)∠(θ₁ + θ₂)",
          note: "Since i = 1∠90°, multiplying any complex number by i adds 90° without changing its length.",
        },
        mount: mountStretchAndSpin,
      },
      {
        id: "polar-unit-circle",
        tier: "hs",
        icon: "🎯",
        title: "Polar r∠θ ↔ x + iy",
        prompt: "Measure the same point by crow-flight radius and angle or street blocks!",
        speech: {
          en: "Polar distance and angle describe the exact same spot as x across plus y up.",
          fr: "Le rayon et l’angle polaires décrivent exactement le même point que x horizontal et y vertical.",
          zh: "极坐标的距离和角度，与直角坐标的横纵步数描述的是同一个点。",
          yue: "極坐標嘅距離同角度，同直角坐標嘅橫直步數係講緊同一個點。",
        },
        biggerIdea: {
          summary: "You can tell a friend where buried treasure is in two ways: walk x steps east and y steps north, or turn θ degrees and walk r steps straight as a crow flies. Cosine and sine translate between the two maps.",
          formula: "z = x + iy = r(cos θ + i sin θ)\nr = √(x² + y²),   θ = atan2(y, x)",
          note: "On the unit circle r = 1, every complex number is purely a direction angle.",
        },
        mount: mountPolarUnitCircle,
      },
      {
        id: "roots-of-unity",
        tier: "hs",
        icon: "🌸",
        title: "Roots of Unity (zⁿ = 1)",
        prompt: "Pick polygon sides n and hop around the unit circle back to 1!",
        speech: {
          en: "Pick how many corners around the circle, then watch powers of a root hop neatly back to 1!",
          fr: "Choisis le nombre de sommets du cercle et regarde les puissances rebondir jusqu’à 1 !",
          zh: "选好正多边形的边数，看看单位根的幂次怎样一跳一跳回到 1！",
          yue: "揀好正多邊形嘅邊數，睇下單位根嘅次方點樣一跳一跳返到去 1！",
        },
        biggerIdea: {
          summary: "Which numbers spin n equal steps around the circle and land squarely back on 1? They sit like petals of a regular n-sided flower evenly spaced around the unit circle!",
          formula: "ζ_k = e^(2πik / n),   k = 0, 1, …, n − 1\n(ζ_k)^n = e^(2πik) = 1",
          note: "A root ζ_k visits every vertex if and only if gcd(k, n) = 1 (a primitive nth root).",
        },
        mount: mountRootsOfUnity,
      },
      {
        id: "eulers-formula-spiral",
        tier: "ug",
        icon: "🐚",
        title: "Euler's Formula & Spirals",
        prompt: "Drag pole s = a + ib and scrub time t to bloom, orbit, or decay!",
        speech: {
          en: "Drag a and b in s equals a plus i b. Zero real part orbits the circle; negative spirals inward!",
          fr: "Fais glisser a et b dans s = a + ib. Si a vaut zéro, on tourne en cercle ; négatif, la spirale rentre !",
          zh: "拖动 s = a + ib。当实部 a 为 0 时绕单位圆旋转，a 小于 0 会向内螺旋衰减！",
          yue: "拖動 s = a + ib。當實部 a 等於 0 時會繞住單位圓轉，a 細過 0 會向內螺旋衰減！",
        },
        biggerIdea: {
          summary: "Euler discovered that imaginary growth turns straight-line exponential growth into smooth circular spinning! Adding a real part a lets the spinning arrow grow like a seashell spiral or gently settle down to rest.",
          formula: "e^((a + ib)t) = e^(at) (cos(bt) + i sin(bt))\nAt a = 0, t = π:  e^(iπ) + 1 = 0",
          note: "In differential equations and control theory, poles with Re(s) < 0 guarantee stability.",
        },
        mount: mountEulersSpiral,
      },
      {
        id: "polynomial-roots-argand",
        tier: "ug",
        icon: "⚖️",
        title: "Roots Collide & Split Off Axis",
        prompt: "Lift the parabola above the ground and watch real roots fly off vertically!",
        speech: {
          en: "Lift the parabola above zero and watch two real roots collide and split into complex conjugates!",
          fr: "Soulève la parabole au-dessus de zéro et vois les racines entrer en collision puis se séparer en conjugués !",
          zh: "把抛物线往上抬离横轴，看看两个实根怎样碰撞后垂直分裂成一对共轭复根！",
          yue: "將拋物線向上拉離橫軸，睇下兩個實根點樣相撞再垂直分裂成一對共軛複根！",
        },
        biggerIdea: {
          summary: "When a parabola dips below zero, it crosses the real line twice. Lift its bottom valley up until it just kisses zero: the two roots collide! Lift it higher, and the roots do not vanish—they jump off the real line as mirror twins.",
          formula: "z² + bz + c = (z − h)² + k = 0\nΔ = b² − 4c = −4k\nz = h ± √(−k)",
          note: "By the Fundamental Theorem of Algebra, every degree-n polynomial has n complex roots (counted with multiplicity).",
        },
        mount: mountPolynomialRoots,
      },
      {
        id: "mobius-conformal-map",
        tier: "ms",
        icon: "🗺️",
        title: "Conformal Maps: z², 1/z, Möbius",
        prompt: "Slide the probe grid across complex maps—lines bend while right angles stay 90°!",
        speech: {
          en: "Slide the probe grid under complex maps. Lines bend into curves while ninety-degree corners stay ninety degrees!",
          fr: "Fais glisser la grille-sonde sous des applications complexes : les droites se courbent mais les angles droits restent droits !",
          zh: "拖动探测网格穿过复映射，直线会变弯，但九十度的直角交点依然保持九十度！",
          yue: "拖動探測網格穿過複映射，直線會變彎，但九十度嘅直角交叉位依然保持九十度！",
        },
        biggerIdea: {
          summary: "Holomorphic functions act like tiny local stretch-and-spin lenses at every point where their derivative isn't zero. That's why straight grid lines curve gently while every tiny 90-degree corner stays a crisp 90-degree corner!",
          formula: "w = f(z):  dw ≈ f′(z₀) dz\nMöbius:  f(z) = (az + b)/(cz + d),  ad − bc ≠ 0",
          note: "Möbius transformations map circles and lines to circles and lines, powering hyperbolic geometry and RF Smith charts.",
        },
        mount: mountMobiusConformal,
      },
      {
        id: "mandelbrot-orbit-tracer",
        tier: "ms",
        icon: "🌌",
        title: "Mandelbrot Orbit Tracer",
        prompt: "Drag seed c into bulbs and filaments to see orbits dance or shoot off to ∞!",
        speech: {
          en: "Drag seed c over the Mandelbrot set and watch the orbit spiral inside a bulb or escape past two!",
          fr: "Fais glisser la graine c sur l’ensemble de Mandelbrot et observe l’orbite rester piégée ou s’échapper !",
          zh: "在曼德勃罗集合上拖动种子 c，观察迭代轨道是留在螺旋芽里还是逃逸到无穷远！",
          yue: "喺曼德勃羅集合上面拖動種子 c，睇下迭代軌道係留喺入面定係逃逸到無窮遠！",
        },
        biggerIdea: {
          summary: "Start at zero, square it, add your secret seed c, and repeat forever! For dark seeds inside the Mandelbrot sea, the bouncing dots stay safely bounded; just outside the shoreline, the dots fling outward past radius 2 toward infinity.",
          formula: "z₀ = 0,   z_{k+1} = z_k² + c\nc ∈ M  ⟺  sup_k |z_k| ≤ 2",
          note: "Each circular bulb attached to the main cardioid corresponds to a stable periodic orbit of period p.",
        },
        mount: mountMandelbrotOrbit,
      },
      {
        id: "cauchy-contour-winding",
        tier: "phd",
        icon: "🌀",
        title: "Cauchy Contour & Poles",
        prompt: "Lasso poles with your contour loop to count winding numbers and residues!",
        speech: {
          en: "Drag the contour loop around poles at minus one and one to measure winding numbers and residues!",
          fr: "Déplace le lacet autour des pôles en moins un et plus un pour compter l’indice et les résidus !",
          zh: "拖动围道圈住正负一处的奇点，数一数绕数和留数总和！",
          yue: "拖動圍道圈住正負一嘅奇點，數下繞數同留數總和！",
        },
        biggerIdea: {
          summary: "In complex calculus, an integral around a closed lasso doesn't care how wiggly the rope is—it only cares which singular poles get caught inside the loop, and how many times the rope winds around each one!",
          formula: "∮_γ f(z) dz = 2πi · Σ_k n(γ, p_k) · Res(f, p_k)",
          note: "Notice that wrapping both poles of 1/(z² − 1) gives −1/2 + 1/2 = 0 cancellation!",
        },
        mount: mountCauchyContour,
      },
      {
        id: "riemann-sphere-proj",
        tier: "phd",
        icon: "🌐",
        title: "Riemann Sphere Projection",
        prompt: "Aim light rays from the North Pole N = ∞ onto the unit sphere and plane!",
        speech: {
          en: "Shine stereographic rays from the North Pole infinity through the unit sphere down onto the complex plane!",
          fr: "Projette des rayons depuis le pôle Nord infini à travers la sphère unité jusqu’au plan complexe !",
          zh: "从代表无穷远的北极发出球极投影光线，穿过单位球面落到复平面上！",
          yue: "由代表無窮遠嘅北極發出球極投影光線，穿過單位球面落到複平面上面！",
        },
        biggerIdea: {
          summary: "Where does infinity live? Wrap the entire infinite complex plane snugly around a round globe! A laser beam from the North Pole hits every point on the plane—except the North Pole itself, which becomes the single point ∞.",
          formula: "P(X,Y,Z) = (2x/(r²+1), 2y/(r²+1), (r²−1)/(r²+1))\nr² = x² + y² = |z|²",
          note: "Stereographic projection is conformal and compactifies ℂ into the Riemann sphere ℂ̂ = ℂ ∪ {∞}.",
        },
        mount: mountRiemannSphere,
      },
    ],
  });
})();
