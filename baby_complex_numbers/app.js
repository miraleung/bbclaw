/* Complex Numbers · Turning Numbers — 66 interactive chapters across 8 units (Ages 3–6 to PhD + Extra). */
(() => {
  const S = window.StemStudio;
  const C = window.StemEngines?.common;
  const clamp = C ? C.clamp : (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const safeDiv = C ? C.safeDiv : (n, d, fb = 0) => (!Number.isFinite(n) || !Number.isFinite(d) || d === 0 ? fb : n / d);

  function fmt(v, d = 2) {
    if (!Number.isFinite(v)) return (0).toFixed(d);
    const n = Math.abs(v) < 1e-9 ? 0 : v;
    return n.toFixed(d);
  }

  function fmtComplex(re, im, d = 2) {
    const r = !Number.isFinite(re) || Math.abs(re) < 1e-9 ? 0 : re;
    const i = !Number.isFinite(im) || Math.abs(im) < 1e-9 ? 0 : im;
    return `${fmt(r, d)} ${i < 0 ? "−" : "+"} ${fmt(Math.abs(i), d)}i`;
  }

  // Complex arithmetic toolkit for all units
  const cAdd = (a, b) => [a[0] + b[0], a[1] + b[1]];
  const cSub = (a, b) => [a[0] - b[0], a[1] - b[1]];
  const cMul = (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]];
  const cConj = (a) => [a[0], -a[1]];
  const cAbs2 = (a) => a[0] * a[0] + a[1] * a[1];
  const cAbs = (a) => Math.hypot(a[0], a[1]);
  const cArg = (a) => Math.atan2(a[1], a[0]);
  function cDiv(a, b, fallback = [0, 0]) {
    const d2 = b[0] * b[0] + b[1] * b[1];
    if (!Number.isFinite(d2) || d2 < 1e-10) return fallback;
    return [(a[0] * b[0] + a[1] * b[1]) / d2, (a[1] * b[0] - a[0] * b[1]) / d2];
  }
  function cExp(z) {
    const r = Math.exp(clamp(z[0], -12, 12));
    return [r * Math.cos(z[1]), r * Math.sin(z[1])];
  }
  function cLog(z, branchOffset = 0) {
    const r = Math.max(1e-6, cAbs(z));
    let ang = Math.atan2(z[1], z[0]);
    if (branchOffset === 1 && ang < 0) ang += Math.PI * 2;
    return [Math.log(r), ang];
  }
  function cPowInt(z, n) {
    if (n === 0) return [1, 0];
    if (n < 0) return cPowInt(cDiv([1, 0], z, [0, 0]), -n);
    let res = [1, 0];
    let base = [z[0], z[1]];
    let k = Math.trunc(n);
    while (k > 0) {
      if (k & 1) res = cMul(res, base);
      base = cMul(base, base);
      k >>= 1;
    }
    return res;
  }
  function cSqrt(z) {
    const r = cAbs(z);
    if (r < 1e-12) return [0, 0];
    const halfAng = Math.atan2(z[1], z[0]) * 0.5;
    const sr = Math.sqrt(r);
    return [sr * Math.cos(halfAng), sr * Math.sin(halfAng)];
  }
  function cSin(z) {
    const [x, y] = [z[0], clamp(z[1], -8, 8)];
    return [Math.sin(x) * Math.cosh(y), Math.cos(x) * Math.sinh(y)];
  }
  function cCos(z) {
    const [x, y] = [z[0], clamp(z[1], -8, 8)];
    return [Math.cos(x) * Math.cosh(y), -Math.sin(x) * Math.sinh(y)];
  }

  function wrapCtx(ctx) {
    if (ctx._cxWrapped) return ctx;
    const origShape = ctx.shape;
    ctx.shape = (parent, tag, attrs, text) =>
      origShape(
        parent,
        tag,
        tag === "text" ? { fill: "var(--cx-ink)", ...(attrs || {}) } : attrs,
        text,
      );
    ctx._cxWrapped = true;
    return ctx;
  }

  function setStatus(ctx, msg, tone = "") {
    const clean = String(msg || "").trim();
    const text = clean.length <= 56 ? clean : clean.slice(0, 55).trimEnd() + "…";
    ctx.status(text, tone);
  }

  function makeClickable(node, label, onActivate) {
    node.classList.add("cx-clickable");
    node.setAttribute("role", "button");
    node.setAttribute("tabindex", "0");
    if (label) node.setAttribute("aria-label", label);
    node.addEventListener("click", onActivate);
    node.addEventListener("keydown", (ev) => {
      if (ev.key === "Enter" || ev.key === " ") {
        ev.preventDefault();
        onActivate(ev);
      }
    });
    return node;
  }

  function moveHandle(g, x, y, color = null, label = null) {
    if (!g) return;
    for (const c of g.querySelectorAll("circle")) {
      c.setAttribute("cx", Number(x).toFixed(2));
      c.setAttribute("cy", Number(y).toFixed(2));
      if (color) {
        if (c.classList.contains("stem-handle-halo")) c.setAttribute("fill", color);
        if (c.classList.contains("stem-handle-core")) c.setAttribute("stroke", color);
      }
    }
    const t = g.querySelector("text");
    if (t) {
      t.setAttribute("x", Number(x).toFixed(2));
      t.setAttribute("y", (Number(y) + 4).toFixed(2));
      if (label !== null) t.textContent = String(label);
    }
  }

  function addReadout(ctx, rows) {
    ctx.readout.replaceChildren(
      ...rows.map(([label, val, color]) => {
        const cleanVal = String(val ?? "0").replace(/\b(?:NaN|Infinity|-Infinity|undefined)\b/g, "0");
        const vNode = ctx.E("span", { class: "stem-readout-val", text: cleanVal });
        if (color) vNode.style.color = color;
        return ctx.E("div", { class: "stem-readout-row" }, [
          ctx.E("span", { class: "stem-readout-label", text: String(label) }),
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

  // --- Unit 1 (Ages 3–6): Synchronous initialChapters (0 unit fetches on boot) ---

  // 1.1 (Ch.0 preserved): Quarter-Turn ×i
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
          fill: "var(--cx-mint-ink)",
        }, txt);
      }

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

  // 1.2 (Ch.1 preserved): Complex Walk: z + w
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

      ctx.shape(drawLayer, "line", { x1: ox, y1: oy, x2: zx, y2: oy, stroke: "var(--cx-mint)", "stroke-width": 2, "stroke-dasharray": "4 4", opacity: 0.7 });
      ctx.shape(drawLayer, "line", { x1: zx, y1: oy, x2: zx, y2: zy, stroke: "var(--cx-mint)", "stroke-width": 2, "stroke-dasharray": "4 4", opacity: 0.7 });
      ctx.shape(drawLayer, "line", { x1: ox, y1: oy, x2: wx, y2: wy, stroke: "var(--cx-blue)", "stroke-width": 2, "stroke-dasharray": "5 4", opacity: 0.45 });
      ctx.shape(drawLayer, "line", { x1: wx, y1: wy, x2: sx, y2: sy, stroke: "var(--cx-mint)", "stroke-width": 1.6, "stroke-dasharray": "4 4", opacity: 0.35 });
      ctx.shape(drawLayer, "line", { x1: zx, y1: zy, x2: sx, y2: zy, stroke: "var(--cx-blue)", "stroke-width": 2, "stroke-dasharray": "4 4", opacity: 0.7 });
      ctx.shape(drawLayer, "line", { x1: sx, y1: zy, x2: sx, y2: sy, stroke: "var(--cx-blue)", "stroke-width": 2, "stroke-dasharray": "4 4", opacity: 0.7 });

      ctx.shape(drawLayer, "text", {
        x: ox - 15,
        y: oy + 17,
        "text-anchor": "middle",
        "font-size": 14,
      }, "🏠");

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

  // 1.3 (3-6): Argand Treasure Map
  function mountArgandTreasureMap(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Argand island treasure map with east-west real steps and north-south imaginary steps", "0 0 640 400");
    ctx.stage.append(svg);

    let stepRe = 2;
    let stepIm = 2;
    let goal = [3, 2];
    const ox = 320;
    const oy = 204;
    const sc = 40;

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const clickLayer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});

    const boatHandle = ctx.handle(handleLayer, ox + stepRe * sc, oy - stepIm * sc, {
      color: "var(--cx-amber)",
      r: 14,
      hitR: 26,
      label: "⛵",
      pulse: true,
      attrs: { "aria-label": "Drag explorer boat across the treasure grid" },
      onDrag: {
        onMove: (px, py) => {
          const nextRe = clamp(Math.round((px - ox) / sc), -5, 5);
          const nextIm = clamp(Math.round((oy - py) / sc), -3, 3);
          if (nextRe !== stepRe || nextIm !== stepIm) {
            stepRe = nextRe;
            stepIm = nextIm;
            if (stepRe === goal[0] && stepIm === goal[1]) ctx.sfx.win();
            else ctx.sfx.tone(240 + (stepRe + 5) * 28, 0.04);
            render();
          }
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      clickLayer.replaceChildren();

      // Island water backdrop
      ctx.shape(drawLayer, "rect", {
        x: 34, y: 26, width: 572, height: 348, rx: 18,
        fill: "var(--cx-blue-fill)", stroke: "var(--cx-panel-stroke)", "stroke-width": 1.6,
      });
      drawPlane(ctx, drawLayer, ox, oy, sc, 5, 3, { xLabel: "East/West", yLabel: "North/South i" });

      // Tappable grid intersections
      for (let r = -5; r <= 5; r++) {
        for (let im = -3; im <= 3; im++) {
          const gx = ox + r * sc;
          const gy = oy - im * sc;
          const g = makeClickable(
            ctx.shape(clickLayer, "g", {}),
            `Move to ${r} ${im < 0 ? "minus" : "plus"} ${Math.abs(im)}i`,
            () => {
              stepRe = r;
              stepIm = im;
              if (stepRe === goal[0] && stepIm === goal[1]) ctx.sfx.win();
              else ctx.sfx.pop();
              render();
            },
          );
          ctx.shape(g, "circle", { cx: gx, cy: gy, r: 14, fill: "transparent" });
          ctx.shape(g, "circle", { cx: gx, cy: gy, r: 3.5, fill: "var(--cx-muted)", opacity: 0.45 });
        }
      }

      // Treasure chest
      const tx = ox + goal[0] * sc;
      const ty = oy - goal[1] * sc;
      ctx.shape(drawLayer, "circle", { cx: tx, cy: ty, r: 18, fill: "var(--cx-amber-fill)", stroke: "var(--cx-amber)", "stroke-width": 2, "stroke-dasharray": "4 3" });
      ctx.shape(drawLayer, "text", { x: tx, y: ty + 6, "text-anchor": "middle", "font-size": 19 }, "💎");

      // Footpath L-walk: East/West first, then North/South
      const bx = ox + stepRe * sc;
      const by = oy - stepIm * sc;
      ctx.shape(drawLayer, "line", { x1: ox, y1: oy, x2: bx, y2: oy, stroke: "var(--cx-mint)", "stroke-width": 4.5, "stroke-linecap": "round" });
      ctx.shape(drawLayer, "line", { x1: bx, y1: oy, x2: bx, y2: by, stroke: "var(--cx-violet)", "stroke-width": 4.5, "stroke-linecap": "round" });
      moveHandle(boatHandle, bx, by, "var(--cx-amber)");

      if (C) {
        C.callout(ctx, drawLayer, 108, 48, `Goal: ${fmtComplex(goal[0], goal[1], 0)}`, {
          bg: "var(--cx-panel)",
          stroke: "var(--cx-amber)",
          color: "var(--cx-ink)",
          fontSize: 13,
        });
      }

      const found = stepRe === goal[0] && stepIm === goal[1];
      setStatus(
        ctx,
        found ? `Found the gem at ${fmtComplex(goal[0], goal[1], 0)}!` : `Sail to ${fmtComplex(goal[0], goal[1], 0)}!`,
        found ? "good" : "",
      );

      addReadout(ctx, [
        ["You are at", fmtComplex(stepRe, stepIm, 0), "var(--cx-amber)"],
        ["Treasure Clue", fmtComplex(goal[0], goal[1], 0), "var(--cx-mint)"],
        ["Sideways (Real)", `${stepRe >= 0 ? "East" : "West"} ${Math.abs(stepRe)}`],
        ["Up/Down (i)", `${stepIm >= 0 ? "North" : "South"} ${Math.abs(stepIm)}i`],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("◀ West", () => { stepRe = clamp(stepRe - 1, -5, 5); ctx.sfx.pop(); render(); }, { className: "cx-btn-mint" }),
      ctx.btn("East ▶", () => { stepRe = clamp(stepRe + 1, -5, 5); ctx.sfx.pop(); render(); }, { className: "cx-btn-mint" }),
      ctx.btn("▲ +i", () => { stepIm = clamp(stepIm + 1, -3, 3); ctx.sfx.pop(); render(); }, { className: "cx-btn-violet" }),
      ctx.btn("▼ −i", () => { stepIm = clamp(stepIm - 1, -3, 3); ctx.sfx.pop(); render(); }, { className: "cx-btn-violet" }),
    ]);

    ctrlRow(ctx, [
      ctx.btn("🎲 New Gem", () => {
        const choices = [[3, 2], [-3, 2], [-2, -2], [4, -1], [1, 3], [-4, 1]];
        const pick = choices.find((c) => c[0] !== goal[0] || c[1] !== goal[1]) || [3, 2];
        const idx = Math.floor(Math.random() * choices.length);
        goal = choices[idx][0] === goal[0] && choices[idx][1] === goal[1] ? pick : choices[idx];
        ctx.sfx.chime();
        render();
      }, { primary: true }),
      ctx.btn("↺ Home (0)", () => { stepRe = 0; stepIm = 0; ctx.sfx.pop(); render(); }, { className: "cx-btn-sky" }),
    ]);

    render();
  }

  // 1.4 (3-6): Mirror Butterfly Flips (Conjugate for Kids)
  function mountMirrorButterfly(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Butterfly reflection across the real-axis river", "0 0 640 400");
    ctx.stage.append(svg);

    let re = 2.0;
    let im = 2.0;
    const ox = 320;
    const oy = 200;
    const sc = 42;

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const zHandle = ctx.handle(handleLayer, ox + re * sc, oy - im * sc, {
      color: "var(--cx-mint)",
      r: 13,
      hitR: 26,
      label: "🦋",
      pulse: true,
      attrs: { "aria-label": "Drag butterfly across the pond" },
      onDrag: {
        onMove: (px, py) => {
          re = clamp(Math.round(((px - ox) / sc) * 2) / 2, -4.5, 4.5);
          im = clamp(Math.round(((oy - py) / sc) * 2) / 2, -3.0, 3.0);
          ctx.sfx.tone(280 + Math.abs(im) * 70, 0.04);
          render();
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      drawPlane(ctx, drawLayer, ox, oy, sc, 5.5, 3.5);

      // Shimmering river along Im = 0
      ctx.shape(drawLayer, "rect", {
        x: ox - 5.5 * sc, y: oy - 6, width: 11 * sc, height: 12, rx: 6,
        fill: "var(--cx-blue-fill)", stroke: "var(--cx-blue)", "stroke-width": 2,
      });

      const zx = ox + re * sc;
      const zy = oy - im * sc;
      const my = oy + im * sc;

      ctx.shape(drawLayer, "line", {
        x1: zx, y1: zy, x2: zx, y2: my,
        stroke: "var(--cx-violet)", "stroke-width": 2.5, "stroke-dasharray": "5 4",
      });
      drawArrow(ctx, drawLayer, ox, oy, zx, zy, "var(--cx-mint)", 4);
      drawArrow(ctx, drawLayer, ox, oy, zx, my, "var(--cx-coral)", 4);

      ctx.shape(drawLayer, "circle", { cx: zx, cy: my, r: 13, fill: "var(--cx-coral-fill)", stroke: "var(--cx-coral)", "stroke-width": 2.5 });
      ctx.shape(drawLayer, "text", { x: zx, y: my + 5, "text-anchor": "middle", "font-size": 15 }, "🦋");

      moveHandle(zHandle, zx, zy, "var(--cx-mint)");

      if (Math.abs(im) < 1e-6) {
        setStatus(ctx, "Right on the river! z and its reflection meet!", "good");
      } else {
        setStatus(ctx, `Sky ${fmtComplex(re, im, 1)} mirrors water ${fmtComplex(re, -im, 1)}!`, "");
      }

      addReadout(ctx, [
        ["Top Butterfly z", fmtComplex(re, im, 1), "var(--cx-mint)"],
        ["Water Twin z̄", fmtComplex(re, -im, 1), "var(--cx-coral)"],
        ["Same East/West", fmt(re, 1)],
        ["Flipped Height", `${im >= 0 ? "+" : "−"}${fmt(Math.abs(im), 1)}i ↔ ${-im >= 0 ? "+" : "−"}${fmt(Math.abs(im), 1)}i`],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Flip Sky ↔ Water", () => { im = -im; ctx.sfx.whoosh(); render(); }, { primary: true }),
      ctx.btn("Land on River", () => { im = 0; ctx.sfx.win(); render(); }, { className: "cx-btn-sky" }),
      ctx.btn("Fly to 2 + 2.5i", () => { re = 2; im = 2.5; ctx.sfx.pop(); render(); }, { className: "cx-btn-mint" }),
    ]);

    render();
  }

  // 1.5 (3-6): Growing & Shrinking Spirals
  function mountGrowingShrinkingSpirals(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Stepping stone spirals that grow outward or curl inward", "0 0 640 400");
    ctx.stage.append(svg);

    let scale = 1.15;
    let turnDeg = 35;
    let steps = 8;

    const ox = 320;
    const oy = 200;
    const unitPx = 38;

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    function stepToPoint() {
      const th = (turnDeg * Math.PI) / 180;
      return [ox + scale * Math.cos(th) * unitPx * 2, oy - scale * Math.sin(th) * unitPx * 2];
    }

    const stepHandle = ctx.handle(handleLayer, ...stepToPoint(), {
      color: "var(--cx-amber)",
      r: 13,
      hitR: 26,
      label: "🐚",
      pulse: true,
      attrs: { "aria-label": "Drag first spiral step to change growth and turn angle" },
      onDrag: {
        onMove: (px, py) => {
          const dx = (px - ox) / (unitPx * 2);
          const dy = (oy - py) / (unitPx * 2);
          scale = clamp(Math.round(Math.hypot(dx, dy) * 20) / 20, 0.65, 1.35);
          turnDeg = Math.round(((Math.atan2(dy, dx) * 180) / Math.PI + 360) % 360);
          ctx.sfx.tone(240 + scale * 160, 0.04);
          render();
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      drawPlane(ctx, drawLayer, ox, oy, unitPx, 5.5, 4.2, { unitCircle: true });

      const pts = [];
      let rCur = 1.0;
      let thCur = 0;
      const thStep = (turnDeg * Math.PI) / 180;
      for (let k = 0; k <= steps; k++) {
        const px = ox + clamp(rCur * Math.cos(thCur) * unitPx, -280, 280);
        const py = oy - clamp(rCur * Math.sin(thCur) * unitPx, -175, 175);
        pts.push([px, py, rCur]);
        rCur *= scale;
        thCur += thStep;
      }

      ctx.shape(drawLayer, "polyline", {
        points: pts.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(" "),
        fill: "none",
        stroke: scale > 1.02 ? "var(--cx-amber)" : scale < 0.98 ? "var(--cx-blue)" : "var(--cx-mint)",
        "stroke-width": 3,
      });

      pts.forEach(([px, py, rVal], idx) => {
        ctx.shape(drawLayer, "circle", {
          cx: px, cy: py, r: clamp(5 + rVal * 2.5, 4, 11),
          fill: idx === 0 ? "var(--cx-mint)" : "var(--cx-amber)",
          stroke: "var(--cx-panel)", "stroke-width": 1.6,
        });
      });

      const [hx, hy] = stepToPoint();
      moveHandle(stepHandle, clamp(hx, 30, 610), clamp(hy, 30, 370), "var(--cx-amber)");

      if (Math.abs(scale - 1) < 0.03) {
        setStatus(ctx, "Stretch = 1! Stones dance in a steady circle!", "good");
      } else if (scale > 1) {
        setStatus(ctx, `Grow ×${fmt(scale, 2)}! Snail shell blooms outward!`, "");
      } else {
        setStatus(ctx, `Shrink ×${fmt(scale, 2)}! Snail shell curls inward!`, "");
      }

      addReadout(ctx, [
        ["Each Hop ×", `${fmt(scale, 2)} ∠ ${turnDeg}°`, "var(--cx-amber)"],
        ["Spiral Type", Math.abs(scale - 1) < 0.03 ? "Circle" : scale > 1 ? "Growing Out" : "Shrinking In"],
        ["Steps", String(steps)],
        ["Final Size", fmt(Math.pow(scale, steps), 2)],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("🌱 Grow ×1.2", () => { scale = 1.2; turnDeg = 38; ctx.sfx.chime(); render(); }, { className: "cx-btn-amber" }),
      ctx.btn("⭕ Circle ×1.0", () => { scale = 1.0; turnDeg = 45; ctx.sfx.win(); render(); }, { className: "cx-btn-mint" }),
      ctx.btn("🐚 Shrink ×0.8", () => { scale = 0.8; turnDeg = 42; ctx.sfx.whoosh(); render(); }, { className: "cx-btn-sky" }),
    ]);

    ctrlRow(ctx, [
      ctx.btn("− Step", () => { steps = clamp(steps - 1, 3, 12); ctx.sfx.pop(); render(); }, { className: "cx-btn-violet" }),
      ctx.btn("+ Step", () => { steps = clamp(steps + 1, 3, 12); ctx.sfx.pop(); render(); }, { className: "cx-btn-violet" }),
    ]);

    render();
  }

  // 1.6 (3-6): 4-Beat i Power Cycle
  function mountFourBeatCycle(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Four-beat i power cycle around 1, i, -1, and -i", "0 0 640 400");
    ctx.stage.append(svg);

    let power = 0;
    const ox = 320;
    const oy = 200;
    const R = 122;

    const nodes = [
      { label: "1", sub: "i⁰ = 1", x: ox + R, y: oy, color: "var(--cx-mint)", freq: 330 },
      { label: "i", sub: "i¹ = i", x: ox, y: oy - R, color: "var(--cx-amber)", freq: 440 },
      { label: "−1", sub: "i² = −1", x: ox - R, y: oy, color: "var(--cx-coral)", freq: 494 },
      { label: "−i", sub: "i³ = −i", x: ox, y: oy + R, color: "var(--cx-violet)", freq: 587 },
    ];

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const clickLayer = ctx.shape(svg, "g", {});

    function render() {
      drawLayer.replaceChildren();
      clickLayer.replaceChildren();

      ctx.shape(drawLayer, "circle", { cx: ox, cy: oy, r: R, fill: "none", stroke: "var(--cx-blue)", "stroke-width": 2.5, "stroke-dasharray": "6 5" });
      ctx.shape(drawLayer, "line", { x1: ox - R - 26, y1: oy, x2: ox + R + 26, y2: oy, stroke: "var(--cx-grid)", "stroke-width": 1.6 });
      ctx.shape(drawLayer, "line", { x1: ox, y1: oy - R - 26, x2: ox, y2: oy + R + 26, stroke: "var(--cx-grid)", "stroke-width": 1.6 });

      const activeBeat = ((power % 4) + 4) % 4;
      const cur = nodes[activeBeat];
      drawArrow(ctx, drawLayer, ox, oy, cur.x, cur.y, cur.color, 5.5);

      nodes.forEach((n, idx) => {
        const isOn = idx === activeBeat;
        const g = makeClickable(
          ctx.shape(clickLayer, "g", {}),
          `Jump to beat ${idx + 1}: ${n.sub}`,
          () => {
            power = Math.floor(power / 4) * 4 + idx;
            ctx.sfx.tone(n.freq, 0.14);
            render();
          },
        );
        ctx.shape(g, "circle", {
          cx: n.x, cy: n.y, r: isOn ? 28 : 22,
          fill: isOn ? n.color : "var(--cx-panel)",
          stroke: n.color, "stroke-width": isOn ? 4 : 2.5,
        });
        ctx.shape(g, "text", {
          x: n.x, y: n.y + 6, "text-anchor": "middle", "font-size": 17, "font-weight": 900,
          fill: isOn ? "var(--cx-on-accent)" : n.color, "pointer-events": "none",
        }, n.label);
      });

      if (C) {
        C.callout(ctx, drawLayer, 108, 48, `Beat ${(activeBeat) + 1} of 4 · i^${power} = ${cur.label}`, {
          bg: "var(--cx-panel)", stroke: cur.color, color: "var(--cx-ink)", fontSize: 13,
        });
      }

      if (power > 0 && activeBeat === 0) {
        setStatus(ctx, `Boom! i^${power} completes a full 4-beat loop back to 1!`, "good");
      } else {
        setStatus(ctx, `Beat ${activeBeat + 1}: i^${power} lands on ${cur.label}!`, "");
      }

      addReadout(ctx, [
        ["Power iⁿ", `i^${power} = ${cur.label}`, cur.color],
        ["Beat in Cycle", `${activeBeat + 1} / 4`],
        ["Remainder n mod 4", String(activeBeat)],
        ["Quarter-Turns", `${power * 90}°`],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("🥁 Next Beat × i", () => {
        power++;
        const beat = power % 4;
        if (beat === 0) ctx.sfx.win();
        else ctx.sfx.tone(nodes[beat].freq, 0.12);
        render();
      }, { primary: true }),
      ctx.btn("+4 Full Spin", () => {
        power += 4;
        ctx.sfx.chime();
        render();
      }, { className: "cx-btn-mint" }),
      ctx.btn("↺ Reset i⁰", () => {
        power = 0;
        ctx.sfx.pop();
        render();
      }, { className: "cx-btn-amber" }),
    ]);

    render();
  }

  // 1.7 (3-6): Rainbow Spin Wheel
  function mountRainbowSpinWheel(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Rainbow spin wheel showing phase angle as color and radius as brightness", "0 0 640 400");
    ctx.stage.append(svg);

    let deg = 60;
    let rad = 1.0;
    const ox = 320;
    const oy = 200;
    const R = 134;

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const clickLayer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});

    const spinHandle = ctx.handle(handleLayer, ox + R, oy, {
      color: "var(--cx-amber)",
      r: 13,
      hitR: 26,
      label: "🌈",
      pulse: true,
      attrs: { "aria-label": "Drag rainbow spinner around the wheel" },
      onDrag: {
        onMove: (px, py) => {
          const dx = (px - ox) / R;
          const dy = (oy - py) / R;
          rad = clamp(Math.round(Math.hypot(dx, dy) * 20) / 20, 0.2, 1.15);
          deg = Math.round(((Math.atan2(dy, dx) * 180) / Math.PI + 360) % 360);
          ctx.sfx.tone(240 + deg * 1.1, 0.04);
          render();
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      clickLayer.replaceChildren();

      // 12 rainbow wedges
      const nWedges = 12;
      for (let k = 0; k < nWedges; k++) {
        const a0 = ((k * 360) / nWedges - 15) * (Math.PI / 180);
        const a1 = (((k + 1) * 360) / nWedges - 15) * (Math.PI / 180);
        const x1 = ox + R * Math.cos(a0);
        const y1 = oy - R * Math.sin(a0);
        const x2 = ox + R * Math.cos(a1);
        const y2 = oy - R * Math.sin(a1);
        const hue = Math.round((k * 360) / nWedges);
        const wedge = makeClickable(
          ctx.shape(clickLayer, "path", {
            d: `M ${ox} ${oy} L ${x1.toFixed(1)} ${y1.toFixed(1)} A ${R} ${R} 0 0 0 ${x2.toFixed(1)} ${y2.toFixed(1)} Z`,
            fill: `hsl(${hue}, 78%, 55%)`,
            opacity: 0.28,
            stroke: "var(--cx-panel)",
            "stroke-width": 1.5,
          }),
          `Pick color angle ${hue} degrees`,
          () => {
            deg = hue;
            ctx.sfx.tone(240 + deg * 1.1, 0.08);
            render();
          },
        );
        void wedge;
      }

      ctx.shape(drawLayer, "circle", { cx: ox, cy: oy, r: R * 0.5, fill: "none", stroke: "var(--cx-grid)", "stroke-width": 1.4, "stroke-dasharray": "4 4" });
      ctx.shape(drawLayer, "circle", { cx: ox, cy: oy, r: R, fill: "none", stroke: "var(--cx-axis)", "stroke-width": 2 });

      const th = (deg * Math.PI) / 180;
      const hx = ox + rad * R * Math.cos(th);
      const hy = oy - rad * R * Math.sin(th);
      const dark = document.documentElement.dataset.theme === "dark";
      const hueColor = `hsl(${deg}, 82%, ${dark ? 62 : 38}%)`;
      drawArrow(ctx, drawLayer, ox, oy, hx, hy, hueColor, 5.5);
      moveHandle(spinHandle, hx, hy, hueColor);

      const re = rad * Math.cos(th);
      const im = rad * Math.sin(th);
      setStatus(ctx, `Angle ${deg}° paints hue ${deg}°!`, "");

      addReadout(ctx, [
        ["Number z", fmtComplex(re, im), "var(--cx-ink)"],
        ["Angle (Hue)", `${deg}°`],
        ["Length |z|", fmt(rad, 2)],
        ["Color Swatch", `hsl(${deg}°, 82%)`, "var(--cx-mint)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Spin +60°", () => { deg = (deg + 60) % 360; ctx.sfx.chime(); render(); }, { primary: true }),
      ctx.btn("Opposite +180°", () => { deg = (deg + 180) % 360; ctx.sfx.whoosh(); render(); }, { className: "cx-btn-violet" }),
      ctx.btn("Unit r = 1", () => { rad = 1.0; ctx.sfx.pop(); render(); }, { className: "cx-btn-mint" }),
    ]);

    render();
  }

  // 1.8 (3-6): Mystery Hidden Number
  function mountMysteryHiddenNumber(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Hot and cold sonar radar to discover a hidden complex number", "0 0 640 400");
    ctx.stage.append(svg);

    let guessRe = 0;
    let guessIm = 0;
    let secret = [2.5, -1.5];
    let found = false;

    const ox = 320;
    const oy = 200;
    const sc = 42;

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const probeHandle = ctx.handle(handleLayer, ox, oy, {
      color: "var(--cx-blue)",
      r: 13,
      hitR: 26,
      label: "?",
      pulse: true,
      attrs: { "aria-label": "Drag sonar explorer to find the mystery complex number" },
      onDrag: {
        onMove: (px, py) => {
          guessRe = clamp(Math.round(((px - ox) / sc) * 2) / 2, -5.0, 5.0);
          guessIm = clamp(Math.round(((oy - py) / sc) * 2) / 2, -3.0, 3.0);
          const d = Math.hypot(guessRe - secret[0], guessIm - secret[1]);
          if (d < 0.26) {
            if (!found) ctx.sfx.win();
            found = true;
          } else {
            found = false;
            ctx.sfx.tone(clamp(560 - d * 55, 190, 540), 0.04);
          }
          render();
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      drawPlane(ctx, drawLayer, ox, oy, sc, 5.5, 3.5);

      const gx = ox + guessRe * sc;
      const gy = oy - guessIm * sc;
      const dist = Math.hypot(guessRe - secret[0], guessIm - secret[1]);
      const ringCol = dist < 0.3 ? "var(--cx-mint)" : dist < 1.5 ? "var(--cx-amber)" : "var(--cx-blue)";

      // Radar pulse rings around guess
      for (const rr of [1, 2]) {
        ctx.shape(drawLayer, "circle", {
          cx: gx, cy: gy, r: clamp(dist * sc * rr * 0.45, 14, 150),
          fill: "none", stroke: ringCol, "stroke-width": 2, "stroke-dasharray": "5 4", opacity: 0.55,
        });
      }

      if (found) {
        const sx = ox + secret[0] * sc;
        const sy = oy - secret[1] * sc;
        ctx.shape(drawLayer, "circle", { cx: sx, cy: sy, r: 22, fill: "var(--cx-mint-fill)", stroke: "var(--cx-mint)", "stroke-width": 2.5 });
        ctx.shape(drawLayer, "text", { x: sx, y: sy - 26, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "var(--cx-mint)" }, `Found ${fmtComplex(secret[0], secret[1], 1)}!`);
      }

      drawArrow(ctx, drawLayer, ox, oy, gx, gy, ringCol, 4);
      moveHandle(probeHandle, gx, gy, ringCol, found ? "🎁" : "?");

      const warmth = dist < 0.3 ? "Jackpot!" : dist < 1.1 ? "Super Hot!" : dist < 2.2 ? "Warm!" : "Chilly!";
      setStatus(ctx, found ? `You found ${fmtComplex(secret[0], secret[1], 1)}!` : `${warmth} Distance = ${fmt(dist, 2)}`, found ? "good" : "");

      addReadout(ctx, [
        ["Your Spot z", fmtComplex(guessRe, guessIm, 1), ringCol],
        ["Distance |z−z*|", fmt(dist, 2), ringCol],
        ["Sonar Clue", warmth],
        ["Real vs Secret", guessRe === secret[0] ? "Matched!" : guessRe < secret[0] ? "Go East ▶" : "Go West ◀"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("🔊 Ping Hint", () => {
        const dx = secret[0] - guessRe;
        const dy = secret[1] - guessIm;
        const hintX = dx === 0 ? "" : dx > 0 ? "East" : "West";
        const hintY = dy === 0 ? "" : dy > 0 ? "North (+i)" : "South (−i)";
        ctx.sfx.chime();
        setStatus(ctx, [hintX, hintY].filter(Boolean).join(" & ") || "Right here!");
      }, { className: "cx-btn-sky" }),
      ctx.btn("🎲 Hide New Gift", () => {
        const spots = [[2.5, -1.5], [-3.0, 2.0], [1.5, 2.5], [-2.0, -2.0], [3.5, 1.0]];
        const idx = Math.floor(Math.random() * spots.length);
        secret = spots[idx][0] === secret[0] && spots[idx][1] === secret[1] ? spots[(idx + 1) % spots.length] : spots[idx];
        found = false;
        ctx.sfx.pop();
        render();
      }, { primary: true }),
    ]);

    render();
  }

  // Expose shared helpers & Unit 1 chapters for lazy unit packs and u1-early-turns.js
  const initialChapters = [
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
      id: "argand-treasure-map",
      tier: "3-6",
      icon: "🗺️",
      title: "Argand Treasure Map",
      prompt: "Sail East or West, then North or South, to land right on the hidden gem!",
      speech: {
        en: "Count sideways steps for the real part and up or down steps for i to find the sparkling gem!",
        fr: "Compte les pas horizontaux pour la partie réelle et verticaux pour i afin de trouver le joyau !",
        zh: "先横着走实数步，再竖着走 i 的步数，就能找到闪亮的宝石！",
        yue: "先橫行實數步，再直行 i 嘅步數，就可以搵到閃令令嘅寶石！",
      },
      biggerIdea: {
        summary: "Every spot on a flat treasure map has two clues: how far sideways to walk on the real street, and how far up or down to climb on the imaginary street.",
        formula: "z = a + bi   (a = East/West,  b = North/South)",
        note: "Real numbers sit on the flat middle line; adding bi lifts you into the whole plane.",
      },
      mount: mountArgandTreasureMap,
    },
    {
      id: "mirror-conjugate-flips",
      tier: "3-6",
      icon: "🦋",
      title: "Mirror Butterfly Flips",
      prompt: "Fly the butterfly above the river and watch its mirror twin dive below!",
      speech: {
        en: "Drag the butterfly over the blue river to see its mirror twin appear at the exact opposite height!",
        fr: "Fais voler le papillon au-dessus de la rivière pour voir son jumeau miroir apparaître en dessous !",
        zh: "拖动小蝴蝶飞过蓝色小河，看看水里倒映出刚好相反高度的镜子双胞胎！",
        yue: "拉動蝴蝶飛過藍色小河，睇下水裡面倒映出啱啱好相反高度嘅孖生鏡像！",
      },
      biggerIdea: {
        summary: "The horizontal real line works like a calm mirror river. Flipping across it keeps your sideways spot the same and turns up-steps into matching down-steps.",
        formula: "z = a + bi  ⟹  z̄ = a − bi",
        note: "This mirror twin is called the complex conjugate.",
      },
      mount: mountMirrorButterfly,
    },
    {
      id: "growing-shrinking-spirals",
      tier: "3-6",
      icon: "🐚",
      title: "Growing & Shrinking Spirals",
      prompt: "Stretch bigger than 1 to bloom outward, or shrink below 1 to curl inward!",
      speech: {
        en: "Drag the shell step! Stretching past one blooms a giant spiral, and shrinking under one curls home!",
        fr: "Fais glisser le pas du coquillage ! Plus grand que un, la spirale grandit ; plus petit, elle s’enroule !",
        zh: "拖动贝壳步长！比 1 大就会越转越大，比 1 小就会一圈圈卷回中心！",
        yue: "拉動貝殼步長！大過 1 就會越轉越大，細過 1 就會一圈圈捲返入中心！",
      },
      biggerIdea: {
        summary: "Repeating the same turn and stretch builds a seashell spiral! When every hop is longer than 1, the spiral blooms wide; when every hop is shorter than 1, it tiptoes inward to zero.",
        formula: "zₙ = (r ∠ θ)ⁿ = rⁿ ∠ (nθ)",
        note: "Exact length r = 1 keeps every stepping stone on the circle forever.",
      },
      mount: mountGrowingShrinkingSpirals,
    },
    {
      id: "four-beat-i-cycle",
      tier: "3-6",
      icon: "🥁",
      title: "4-Beat i Power Cycle",
      prompt: "Tap the drum to march around 1, i, −1, and −i in a 4-beat rhythm!",
      speech: {
        en: "Tap the drum! Every multiply by i beats a four-step rhythm: one, i, minus one, minus i, back to one!",
        fr: "Tape sur le tambour ! Multiplier par i suit un rythme à quatre temps : un, i, moins un, moins i !",
        zh: "敲敲小鼓！每次乘以 i 都会按四拍节奏跳：1、i、负 1、负 i，然后回到 1！",
        yue: "敲下小鼓！每次乘以 i 都會跟住四拍節奏跳：1、i、負 1、負 i，跟住返到 1！",
      },
      biggerIdea: {
        summary: "Just like a four-beat song, multiplying by i repeats every four claps. No matter how high the power gets, only the remainder after dividing by 4 matters!",
        formula: "i⁰ = 1,  i¹ = i,  i² = −1,  i³ = −i,  i⁴ = 1\niⁿ = i^(n mod 4)",
        note: "Two quarter-turns make a half-turn, which is why i² = −1.",
      },
      mount: mountFourBeatCycle,
    },
    {
      id: "rainbow-spin-wheel",
      tier: "3-6",
      icon: "🌈",
      title: "Rainbow Spin Wheel",
      prompt: "Spin the arrow around the color wheel to paint angles as rainbow hues!",
      speech: {
        en: "Spin the arrow around the rainbow wheel! Every turning angle matches a glowing color!",
        fr: "Fais tourner la flèche sur la roue arc-en-ciel ! Chaque angle correspond à une couleur lumineuse !",
        zh: "转动彩色轮盘上的箭头！每一个旋转角度都对应一种亮丽的彩虹颜色！",
        yue: "轉動彩虹輪盤上面嘅箭嘴！每一個轉動角度都配對一種靚靚彩虹顏色！",
      },
      biggerIdea: {
        summary: "Mathematicians often color the complex plane like a rainbow wheel: the direction angle picks the color hue, and the arrow length tells how bright or far out the point sits.",
        formula: "z = r(cos θ + i sin θ)   ↦   Hue = θ",
        note: "This idea is called domain coloring and lets us see complex functions as glowing murals.",
      },
      mount: mountRainbowSpinWheel,
    },
    {
      id: "mystery-hidden-number",
      tier: "3-6",
      icon: "🎁",
      title: "Mystery Hidden Number",
      prompt: "Follow the hot-and-cold radar rings to uncover the hidden complex gift!",
      speech: {
        en: "Slide your radar explorer across the map! Follow warmer rings until you uncover the hidden gift!",
        fr: "Déplace ton radar sur la carte ! Suis les cercles les plus chauds pour découvrir le cadeau caché !",
        zh: "在地图上拖动声呐探测器！跟着越来越暖的雷达圆环找到藏起来的神秘复数！",
        yue: "喺地圖上面拖動聲納探測器！跟住越嚟越暖嘅雷達圓圈搵出收埋嘅神秘複數！",
      },
      biggerIdea: {
        summary: "Distance between two complex numbers is just the straight crow-flight gap between their spots on the map. As that gap shrinks toward zero, your radar turns bright green!",
        formula: "d(z, z*) = |z − z*| = √((a − a*)² + (b − b*)²)",
        note: "Modulus |z − z*| measures 2D Euclidean distance in a single tidy formula.",
      },
      mount: mountMysteryHiddenNumber,
    },
  ];

  window.ComplexLab = {
    clamp,
    safeDiv,
    fmt,
    fmtComplex,
    cAdd,
    cSub,
    cMul,
    cDiv,
    cConj,
    cAbs2,
    cAbs,
    cArg,
    cExp,
    cLog,
    cPowInt,
    cSqrt,
    cSin,
    cCos,
    wrapCtx,
    setStatus,
    makeClickable,
    moveHandle,
    addReadout,
    ctrlRow,
    drawArrow,
    drawArcPath,
    clipSegment,
    buildClippedPath,
    drawPlane,
    initialChapters,
  };

  S.create({
    id: "complex_numbers",
    title: "Complex Numbers · Turning Numbers",
    icon: "🧭",
    subtitle: "66 interactive chapters — from quarter-turns and Argand treasure maps to Riemann surfaces and fluid flow.",
    help: "Drag handles, tap unit nodes, and inspect live Argand, polar, conformal, and fractal canvases from Ages 3–6 to PhD.",
    initialChapters,
    units: [
      {
        id: "u1-early-turns",
        level: "3-6",
        course: "Early Turning Numbers",
        title: "Unit 1 · Quarter-Turns, Walks & Spirals",
        shortTitle: "Unit 1 · Turns",
        icon: "🧭",
        script: "units/u1-early-turns.js",
        chapters: initialChapters.map((c) => ({
          id: c.id,
          tier: c.tier,
          title: c.title,
          icon: c.icon,
          prompt: c.prompt,
          formula: c.biggerIdea.formula,
        })),
      },
      {
        id: "u2-argand-arithmetic",
        level: "7-12",
        course: "Argand Plane & Complex Arithmetic",
        title: "Unit 2 · Coordinates, Conjugates & Spirals",
        shortTitle: "Unit 2 · Argand",
        icon: "🌀",
        script: "units/u2-argand-arithmetic.js",
        chapters: [
          { id: "argand-coordinates", tier: "7-12", title: "Argand Coordinates a + bi", icon: "📍", prompt: "Drag point z across all four quadrants to read its real and imaginary coordinates!", formula: "z = a + bi, a = Re(z), b = Im(z)" },
          { id: "complex-addition-parallelograms", tier: "7-12", title: "Addition Parallelograms", icon: "🔷", prompt: "Drag z and w to reshape the parallelogram and compare z + w with z − w!", formula: "(a+bi) ± (c+di) = (a±c) + (b±d)i" },
          { id: "conjugate-mirror", tier: "7-12", title: "Conjugate Mirror z̄", icon: "✨", prompt: "Peek into the real-axis mirror! Watch imaginary twins cancel.", formula: "z̄ = a − bi, z + z̄ = 2a, z·z̄ = |z|²" },
          { id: "stretch-and-spin", tier: "7-12", title: "Multiply: Stretch & Spin", icon: "🌀", prompt: "Drag both arrows and watch multiplication stretch lengths and add angles!", formula: "(r₁∠θ₁)·(r₂∠θ₂) = (r₁r₂)∠(θ₁+θ₂)" },
          { id: "modulus-circles", tier: "7-12", title: "Modulus |z| Circles", icon: "⭕", prompt: "Drag center z₀ and point z to trace |z − z₀| = R and test the triangle inequality!", formula: "|z₁ + z₂| ≤ |z₁| + |z₂|" },
          { id: "square-roots-of-negatives", tier: "7-12", title: "Square Roots of Negatives", icon: "🌱", prompt: "Slide a below zero and watch √a step sideways onto the ±i axis!", formula: "√(−a) = ±i√a for a > 0" },
          { id: "gaussian-integer-lattice", tier: "7-12", title: "Gaussian Integer Lattice", icon: "🧱", prompt: "Multiply Gaussian integers on ℤ[i] and see norms N(z·w) = N(z)N(w)!", formula: "N(a + bi) = a² + b²" },
          { id: "spiral-staircases-zn", tier: "7-12", title: "Spiral Staircases zⁿ", icon: "🗼", prompt: "Drag base z inside, on, or outside the unit circle and step powers z, z², z³, …!", formula: "|zⁿ| = |z|ⁿ, arg(zⁿ) = n·arg(z)" },
        ],
      },
      {
        id: "u3-polar-euler-roots",
        level: "hs",
        course: "Polar Form, Euler & Polynomials",
        title: "Unit 3 · Polar, De Moivre & Euler",
        shortTitle: "Unit 3 · Polar & Euler",
        icon: "🎯",
        script: "units/u3-polar-euler-roots.js",
        chapters: [
          { id: "polar-unit-circle", tier: "hs", title: "Polar r∠θ ↔ x + iy", icon: "🎯", prompt: "Measure the same point by crow-flight radius and angle or street blocks!", formula: "z = r(cos θ + i sin θ)" },
          { id: "de-moivre-powers", tier: "hs", title: "De Moivre's Theorem", icon: "🎡", prompt: "Drag z and step exponent n to watch (cos θ + i sin θ)ⁿ spin n times faster!", formula: "(r(cos θ + i sin θ))ⁿ = rⁿ(cos nθ + i sin nθ)" },
          { id: "roots-of-unity", tier: "hs", title: "Roots of Unity (zⁿ = 1)", icon: "🌸", prompt: "Pick polygon sides n and hop around the unit circle back to 1!", formula: "ζ_k = e^(2πik/n)" },
          { id: "eulers-formula-spiral", tier: "hs", title: "Euler's Formula & Spirals", icon: "🐚", prompt: "Drag pole s = a + ib and scrub time t to bloom, orbit, or decay!", formula: "e^((a+ib)t) = e^(at)(cos bt + i sin bt)" },
          { id: "polynomial-roots-argand", tier: "hs", title: "Roots Collide & Split Off Axis", icon: "⚖️", prompt: "Lift the parabola above the ground and watch real roots fly off vertically!", formula: "Δ = b² − 4c < 0 ⇒ z = h ± i√(−Δ)/2" },
          { id: "phasor-wave-addition", tier: "hs", title: "Phasor Wave Addition", icon: "〰️", prompt: "Drag two rotating phasors to watch waves reinforce or cancel completely!", formula: "A₁e^(iφ₁) + A₂e^(iφ₂) = A_sum e^(iφ_sum)" },
          { id: "complex-division-inversion", tier: "hs", title: "Complex Division & Inversion", icon: "🔄", prompt: "Drag z₁ and z₂ to see 1/z₂ flip across the unit circle and subtract angles!", formula: "z₁/z₂ = (r₁/r₂)∠(θ₁ − θ₂) = z₁z̄₂/|z₂|²" },
          { id: "rotating-triangle-similarities", tier: "hs", title: "Rotating Triangle Similarities", icon: "📐", prompt: "Drag multiplier w to spin and scale an entire triangle without warping any angle!", formula: "z ↦ w·z + b (spiral similarity)" },
        ],
      },
      {
        id: "u4-complex-analysis",
        level: "ug",
        course: "Undergraduate Complex Analysis",
        title: "Unit 4 · Holomorphic Maps, Contours & Residues",
        shortTitle: "Unit 4 · Analysis",
        icon: "🗺️",
        script: "units/u4-complex-analysis.js",
        chapters: [
          { id: "complex-log-branch-cuts", tier: "ug", title: "Logarithm Branch Cuts", icon: "✂️", prompt: "Drag z around 0 and watch Log(z) jump by 2πi when crossing the branch cut!", formula: "Log(z) = ln|z| + i Arg(z), Arg ∈ (−π, π]" },
          { id: "cauchy-riemann-conformality", tier: "ug", title: "Cauchy-Riemann Conformality", icon: "🧭", prompt: "Compare holomorphic z² against non-holomorphic z̄ on a tiny probe square!", formula: "u_x = v_y, u_y = −v_x" },
          { id: "mobius-conformal-map", tier: "ug", title: "Conformal Maps: z², 1/z, Möbius", icon: "🗺️", prompt: "Slide the probe grid across complex maps—lines bend while right angles stay 90°!", formula: "f(z) = (az+b)/(cz+d), ad − bc ≠ 0" },
          { id: "joukowsky-airfoil-map", tier: "ug", title: "Joukowsky Airfoil Map", icon: "✈️", prompt: "Offset the circle center in z and watch w = z + 1/z sculpt a sleek airplane wing!", formula: "w = z + 1/z" },
          { id: "cauchy-contour-winding", tier: "ug", title: "Cauchy Contour & Poles", icon: "🌀", prompt: "Lasso poles with your contour loop to count winding numbers and residues!", formula: "∮ f(z)dz = 2πi Σ n(γ, p_k) Res(f, p_k)" },
          { id: "winding-numbers-argument-principle", tier: "ug", title: "Winding & Argument Principle", icon: "🎯", prompt: "Drag zero z₀ and pole p₀ across the unit loop to count N − P wraps around 0!", formula: "(1/2πi) ∮ (f'/f)dz = N − P" },
          { id: "taylor-vs-laurent-annuli", tier: "ug", title: "Taylor vs Laurent Annuli", icon: "🍩", prompt: "Step degree N and drag z inside or outside the pole ring to watch Taylor vs Laurent converge!", formula: "1/(z−a) = Σ_{k≥0} a^k/z^{k+1} (|z|>|a|)" },
          { id: "residue-theorem-poles", tier: "ug", title: "Residue Theorem & Real Integrals", icon: "⚡", prompt: "Drag upper-plane pole p = a + ib to evaluate ∫ dx/((x−a)² + b²) via one residue!", formula: "∫_{−∞}^∞ dx/((x−a)²+b²) = π/b" },
          { id: "maximum-modulus-liouville", tier: "ug", title: "Maximum Modulus Principle", icon: "🏔️", prompt: "Explore inside the closed disk |z| ≤ R—the peak of |f(z)| always sits on the rim!", formula: "max_{|z|≤R}|f(z)| = max_{|z|=R}|f(z)|" },
        ],
      },
      {
        id: "u5-dynamics-geometric-analysis",
        level: "ms",
        course: "Geometric Function Theory & Dynamics",
        title: "Unit 5 · Riemann Sphere, Fractals & Automorphisms",
        shortTitle: "Unit 5 · Dynamics",
        icon: "🌌",
        script: "units/u5-dynamics-geometric-analysis.js",
        chapters: [
          { id: "riemann-sphere-proj", tier: "ms", title: "Riemann Sphere Projection", icon: "🌐", prompt: "Aim light rays from the North Pole N = ∞ onto the unit sphere and plane!", formula: "P = (2x/(r²+1), 2y/(r²+1), (r²−1)/(r²+1))" },
          { id: "schwarz-reflection-harmonic", tier: "ms", title: "Schwarz Reflection & Harmonics", icon: "🦋", prompt: "Drag the upper-plane probe to mirror holomorphic arcs across ℝ and inspect u ⊥ v contours!", formula: "f(z̄) = conj(f(z)), ∇²u = 0" },
          { id: "analytic-continuation-disks", tier: "ms", title: "Analytic Continuation Chain", icon: "🔗", prompt: "Drag overlapping convergence disks around the pole z = −1 to continue the Taylor germ!", formula: "f₁(z) = f₂(z) on D₁ ∩ D₂" },
          { id: "mandelbrot-orbit-tracer", tier: "ms", title: "Mandelbrot Orbit Tracer", icon: "🌌", prompt: "Drag seed c into bulbs and filaments to see orbits dance or shoot off to ∞!", formula: "z_{k+1} = z_k² + c, z₀ = 0" },
          { id: "dirichlet-gamma-strips", tier: "ms", title: "Gamma & Reflection Strips", icon: "📊", prompt: "Drag s = σ + it in the strip to spot Γ(s) poles and test Euler's reflection identity!", formula: "Γ(s)Γ(1−s) = π / sin(πs)" },
          { id: "blaschke-disk-automorphisms", tier: "ms", title: "Blaschke Disk Automorphisms", icon: "💿", prompt: "Drag zeros a₁, a₂ inside the unit disk and watch B(z) map ∂𝔻 onto ∂𝔻 twice!", formula: "B(z) = ∏ (z−a_k)/(1−ā_k z)" },
          { id: "schwarz-christoffel-polygons", tier: "ms", title: "Schwarz-Christoffel Polygons", icon: "🔷", prompt: "Drag real-axis pre-vertices to bend the upper half-plane into a sharp polygonal corner!", formula: "f'(z) = C ∏ (z − x_k)^{α_k − 1}" },
          { id: "fft-twiddle-factors", tier: "ms", title: "FFT Twiddle Roots of Unity", icon: "🎛️", prompt: "Tap frequency bins and inspect ω_N^k twiddle rotations powering the Cooley-Tukey FFT!", formula: "X[k] = Σ x[n] ω_N^{nk}, ω_N = e^{−2πi/N}" },
        ],
      },
      {
        id: "u6-advanced-analytic-theory",
        level: "ms",
        course: "Advanced Complex & Elliptic Theory",
        title: "Unit 6 · Elliptic Tori, Modular j & Zeta",
        shortTitle: "Unit 6 · Elliptic & Zeta",
        icon: "🍩",
        script: "units/u6-advanced-analytic-theory.js",
        chapters: [
          { id: "elliptic-weierstrass-torus", tier: "ms", title: "Elliptic Functions on a Torus", icon: "🍩", prompt: "Drag lattice period τ and probe z to see doubly periodic ℘(z; τ) wrap onto a torus!", formula: "℘(z + m + nτ) = ℘(z)" },
          { id: "modular-j-invariant-sl2z", tier: "ms", title: "Modular j & SL₂(ℤ) Domain", icon: "🏛️", prompt: "Drag τ in the upper half-plane and apply T: τ+1 and S: −1/τ to fold into the keyhole!", formula: "F = {τ∈ℍ : |τ|≥1, |Re τ|≤1/2}" },
          { id: "picard-essential-singularity", tier: "phd", title: "Picard's Great Theorem", icon: "🎇", prompt: "Zoom around z = 0 for e^(1/z) and drag target w₀—solutions crowd every neighborhood!", formula: "e^{1/z} = w₀ ⇒ z_k = 1/(ln|w₀| + i(θ+2πk))" },
          { id: "riemann-zeta-critical-strip", tier: "phd", title: "Riemann Zeta Critical Strip", icon: "📉", prompt: "Scrub t along s = 1/2 + it and watch ζ(s) pass straight through 0 at non-trivial zeros!", formula: "ζ(s) = Σ n^{−s}, Re(s) = 1/2" },
          { id: "hardy-spaces-poisson-kernel", tier: "ms", title: "Hardy Spaces & Poisson Kernel", icon: "🌊", prompt: "Drag interior point z = re^{iθ} toward the rim to watch the Poisson kernel peak sharply!", formula: "P_r(φ) = (1 − r²)/(1 − 2r cos φ + r²)" },
          { id: "mittag-leffler-pole-series", tier: "phd", title: "Mittag-Leffler Pole Expansions", icon: "🎹", prompt: "Add integer poles ±1, ±2, … to watch the partial-fraction series converge to π cot(πz)!", formula: "π cot(πz) = 1/z + Σ 2z/(z² − n²)" },
          { id: "complex-projective-cp1", tier: "phd", title: "Complex Projective Line ℂℙ¹", icon: "🌐", prompt: "Drag point z between Chart U₀ and Chart U₁ (w = 1/z) to glue infinity seamlessly!", formula: "[z₀ : z₁] ∼ [1 : z] ∼ [w : 1], w = 1/z" },
          { id: "nevanlinna-value-distribution", tier: "phd", title: "Nevanlinna Value Distribution", icon: "🎯", prompt: "Drag radius r and target a to balance proximity m(r,a) and zero-counting N(r,a)!", formula: "m(r,a) + N(r,a) = T(r,f) + O(1)" },
        ],
      },
      {
        id: "u7-phd-riemann-teichmuller",
        level: "phd",
        course: "Riemann Surfaces, Sheaves & Gauge Toys",
        title: "Unit 7 · Teichmüller, Sheaves & Moduli",
        shortTitle: "Unit 7 · PhD Surfaces",
        icon: "💎",
        script: "units/u7-phd-riemann-teichmuller.js",
        chapters: [
          { id: "teichmuller-quasiconformal", tier: "phd", title: "Teichmüller Quasiconformal Ellipses", icon: "🥚", prompt: "Drag Beltrami μ inside the unit disk to stretch circles into tilted K-quasiconformal ellipses!", formula: "∂_z̄ f = μ ∂_z f, K = (1+|μ|)/(1−|μ|)" },
          { id: "riemann-surfaces-branch-gluing", tier: "phd", title: "Riemann Surfaces & Branch Cuts", icon: "🌀", prompt: "Loop z around branch point ±1 of √(z² − 1) to watch your point swap sheets across the cut!", formula: "w² = z² − 1 (two-sheeted cover)" },
          { id: "sheaf-cech-cocycles", tier: "phd", title: "Sheaf Cohomology & Čech Cocycles", icon: "🧩", prompt: "Adjust transition integers g₁₂, g₂₃, g₃₁ on overlapping cover disks to test H¹ obstruction!", formula: "(δg)₁₂₃ = g₁₂ + g₂₃ + g₃₁ ∈ ℤ" },
          { id: "hodge-decomposition-torus", tier: "phd", title: "Hodge Decomposition on Tori", icon: "🎼", prompt: "Split a periodic 1-form on the torus into exact df, coexact δβ, and harmonic h = a dx + b dy!", formula: "ω = df + δβ + h, Δh = 0" },
          { id: "bergman-kernel-reproducing", tier: "phd", title: "Bergman Kernel & Reproducing Disk", icon: "💎", prompt: "Drag base point w toward ∂𝔻 to watch the reproducing kernel K(z,w) spike near the rim!", formula: "K_𝔻(z,w) = 1 / (π(1 − z w̄)²)" },
          { id: "padic-complex-cp-contrast", tier: "phd", title: "p-Adic Complex Plane ℂ_p", icon: "🌳", prompt: "Explore ultrametric balls in ℂ_p where every interior point is the center of its own disk!", formula: "|x + y|_p ≤ max(|x|_p, |y|_p)" },
          { id: "seiberg-witten-holomorphicity", tier: "phd", title: "Holomorphic Gauge & Monodromy", icon: "⚡", prompt: "Loop modulus u around the monopole and dyon points ±Λ² to trigger SL₂(ℤ) monodromy!", formula: "a_D = ∂ℱ/∂a, M_∞ = −T⁻²" },
          { id: "kleinian-limit-sets", tier: "phd", title: "Kleinian Groups & Limit Sets", icon: "❄️", prompt: "Drag paired Schottky circles closer to touch and watch a fractal Kleinian limit set bloom!", formula: "Λ(Γ) ⊂ ℂ̂ (Indra's necklace)" },
        ],
      },
      {
        id: "u8-extra-complex-applications",
        level: "ug",
        isExtra: true,
        course: "Extra Material · Engineering, Physics & Challenges",
        title: "Unit 8 · Circuits, Quantum, Droste & Fluids",
        shortTitle: "Unit 8 · Extra Labs",
        icon: "🌟",
        script: "units/u8-extra-complex-applications.js",
        chapters: [
          { id: "escher-droste-conformal-spiral", tier: "3-6", isExtra: true, title: "Escher Droste Conformal Spiral", icon: "🌀", prompt: "Drag the spiral twist handle to warp nested frames into an infinite Droste whirlpool!", formula: "w = exp(c · log z)" },
          { id: "challenge-mandelbrot-bulb-hunter", tier: "7-12", isExtra: true, title: "Challenge: Mandelbrot Bulb Hunter", icon: "🔍", prompt: "Pick a target period p and drag seed c into the Mandelbrot bulb that dances in a p-loop!", formula: "z₀ = 0, z_{k+p} ≈ z_k" },
          { id: "quantum-probability-amplitudes", tier: "hs", isExtra: true, title: "Quantum Amplitude Interference", icon: "⚛️", prompt: "Spin the relative phase φ between two complex paths to switch constructive glow to dark!", formula: "P = |ψ₁ + ψ₂|² = |ψ₁|² + |ψ₂|² + 2Re(ψ₁ψ̄₂)" },
          { id: "audio-phase-vocoder", tier: "hs", isExtra: true, title: "Audio Phase Vocoder Harmonics", icon: "🎵", prompt: "Drag the harmonic phasor speed and listen to complex rotating tones synthesize chords!", formula: "x(t) = Re Σ A_k e^{i(ω_k t + φ_k)}" },
          { id: "ac-impedance-phasors", tier: "ug", isExtra: true, title: "AC Circuit Impedance Phasors", icon: "🔌", prompt: "Drag AC frequency ω to balance inductive jωL against capacitive 1/(jωC) at resonance!", formula: "Z = R + j(ωL − 1/(ωC))" },
          { id: "hilbert-analytic-signal", tier: "ug", isExtra: true, title: "Analytic Hilbert Signal", icon: "📡", prompt: "Toggle modulation and scrub time t to see real wave x(t) spin as z_a(t) = x(t) + iℋ{x}(t)!", formula: "z_a(t) = A(t) e^{iφ(t)}" },
          { id: "nyquist-pole-zero-stability", tier: "ms", isExtra: true, title: "Control Nyquist & Pole-Zero", icon: "🎛️", prompt: "Drag open-loop pole s across the imaginary axis and watch the Nyquist loop circle −1!", formula: "1 + K·G(s) = 0 (Nyquist criterion)" },
          { id: "mri-kspace-phase-encoding", tier: "ms", isExtra: true, title: "MRI k-Space Phase Encoding", icon: "🧲", prompt: "Drag gradient (k_x, k_y) in complex k-space to paint standing phase waves across the slice!", formula: "S(k_x, k_y) = ∬ ρ(x,y) e^{−i(k_x x + k_y y)} dxdy" },
          { id: "fluid-potential-flow-cylinder", tier: "phd", isExtra: true, title: "Fluid Flow & Kutta-Joukowsky Lift", icon: "🌊", prompt: "Drag circulation Γ around the cylinder to bend streamlines and generate aerodynamic lift!", formula: "w(z) = U(z + R²/z) + (iΓ/2π) ln z" },
        ],
      },
    ],
  });

  document.title = "Complex Numbers · Turning Numbers · Baby Apps";
})();
