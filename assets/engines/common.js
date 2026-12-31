/* Shared numerical, SVG, and UI utilities for StemEngines modules. */
(() => {
  const root = (window.StemEngines = window.StemEngines || {});
  const SVG_NS = "http://www.w3.org/2000/svg";

  function clamp(v, lo, hi) {
    const min = Math.min(lo, hi);
    const max = Math.max(lo, hi);
    if (!Number.isFinite(v)) return min;
    return Math.max(min, Math.min(max, v));
  }

  function lerp(a, b, t) {
    if (!Number.isFinite(a) || !Number.isFinite(b) || !Number.isFinite(t)) {
      return Number.isFinite(a) ? a : 0;
    }
    return a + (b - a) * t;
  }

  function safeDiv(n, d, fallback = 0) {
    if (!Number.isFinite(n) || !Number.isFinite(d) || d === 0) return fallback;
    const out = n / d;
    return Number.isFinite(out) ? out : fallback;
  }

  function fmt(v, digits = 2, fallback = "0") {
    if (typeof v === "string") {
      const trimmed = v.trim();
      if (!trimmed || trimmed === "NaN" || trimmed === "Infinity" || trimmed === "-Infinity" || trimmed === "undefined") {
        return fallback;
      }
      return trimmed;
    }
    if (!Number.isFinite(v)) return fallback;
    const d = clamp(Math.trunc(digits), 0, 8);
    const eps = 0.5 * Math.pow(10, -(d + 2));
    const clean = Math.abs(v) < eps ? 0 : v;
    if (clean !== 0 && (Math.abs(clean) >= 1e6 || (Math.abs(clean) < Math.pow(10, -d) && d > 0))) {
      const exp = clean.toExponential(Math.min(d, 2));
      return exp === "NaN" || exp.includes("Infinity") ? fallback : exp;
    }
    const str = clean.toFixed(d);
    if (str === "-0" || /^-0\.0+$/.test(str)) return (0).toFixed(d);
    return str;
  }

  function sanitizeText(val, fallback = "0") {
    if (val === null || val === undefined) return fallback;
    if (typeof val === "number") return fmt(val, 2, fallback);
    const s = String(val);
    if (!s || s === "NaN" || s === "Infinity" || s === "-Infinity" || s === "undefined") {
      return fallback;
    }
    return s.replace(/\b(?:NaN|Infinity|-Infinity|undefined)\b/g, fallback);
  }

  function makeEl(ctx, tag, attrs = {}, children = []) {
    if (ctx && typeof ctx.E === "function") {
      return ctx.E(tag, attrs, children);
    }
    if (window.BabyApps && typeof window.BabyApps.el === "function") {
      return window.BabyApps.el(tag, attrs, children);
    }
    const node = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (v === null || v === undefined || v === false) continue;
      if (k === "text") node.textContent = String(v);
      else if (k.startsWith("on") && typeof v === "function") {
        node.addEventListener(k.slice(2), v);
      } else {
        node.setAttribute(k, String(v));
      }
    }
    for (const c of children || []) {
      if (c !== null && c !== undefined) node.append(c);
    }
    return node;
  }

  function svgEl(ctx, parent, tag, attrs = {}, text = undefined) {
    const merged = text !== undefined ? { ...(attrs || {}), text } : attrs || {};
    if (ctx && typeof ctx.shape === "function") {
      return ctx.shape(parent, tag, attrs, text);
    }
    if (ctx && typeof ctx.el === "function") {
      return ctx.el(tag, merged, parent);
    }
    const node = document.createElementNS(SVG_NS, tag);
    for (const [k, v] of Object.entries(merged)) {
      if (v === null || v === undefined || v === false) continue;
      if (k === "text") node.textContent = String(v);
      else if (k.startsWith("on") && typeof v === "function") {
        node.addEventListener(k.slice(2), v);
      } else {
        node.setAttribute(k, String(v));
      }
    }
    if (parent) parent.append(node);
    return node;
  }

  function readout(ctx, rows) {
    if (!ctx || !ctx.readout) return;
    ctx.readout.replaceChildren();
    if (!Array.isArray(rows)) return;
    for (const row of rows) {
      if (!row) continue;
      const label = Array.isArray(row) ? row[0] : row.label;
      const rawVal = Array.isArray(row) ? row[1] : row.value;
      const color = Array.isArray(row) ? row[2] : row.color;
      const valText = sanitizeText(rawVal, "—");
      const valNode = makeEl(ctx, "span", {
        class: "stem-readout-val",
        text: valText,
      });
      if (color) valNode.style.color = color;
      ctx.readout.append(
        makeEl(ctx, "div", { class: "stem-readout-row" }, [
          makeEl(ctx, "span", {
            class: "stem-readout-label",
            text: sanitizeText(label, ""),
          }),
          valNode,
        ]),
      );
    }
  }

  function estimateTextWidth(text, fontSize, fontWeight = 700) {
    const s = String(text || "");
    let units = 0;
    for (let i = 0; i < s.length; i++) {
      const ch = s[i];
      const code = s.charCodeAt(i);
      if (code > 0x2e00) units += 1.05;
      else if ("mwMW@#%&QOGΔΣΩΦΨΠ".includes(ch)) units += 0.88;
      else if (ch >= "A" && ch <= "Z") units += 0.74;
      else if ("ijlI1.,!|:;'` ".includes(ch)) units += 0.42;
      else if (code >= 0x0370 || "−±×÷≈≠≤≥∞√∫∂∇∈∉∪∩→←↔°′″".includes(ch)) units += 0.72;
      else units += 0.62;
    }
    const weightScale = fontWeight >= 700 ? 1.12 : fontWeight >= 600 ? 1.06 : 1.0;
    return Math.max(fontSize * 1.5, units * fontSize * weightScale);
  }

  function callout(ctx, parent, x, y, text, opts = {}) {
    const cleanText = sanitizeText(text, "");
    const fontSize = clamp(opts.fontSize ?? 12, 9, 24);
    const fontWeight = opts.fontWeight ?? 700;
    const padX = clamp(opts.padX ?? 10, 5, 24);
    const padY = clamp(opts.padY ?? 5, 2, 16);
    const bounds = opts.bounds || { minX: 10, maxX: 630, minY: 14, maxY: 386 };
    const minX = Number.isFinite(bounds.minX) ? bounds.minX : 10;
    const maxX = Number.isFinite(bounds.maxX) ? bounds.maxX : 630;
    const minY = Number.isFinite(bounds.minY) ? bounds.minY : 14;
    const maxY = Number.isFinite(bounds.maxY) ? bounds.maxY : 386;

    const maxAllowedW = Math.max(36, maxX - minX);
    const rawW = estimateTextWidth(cleanText, fontSize, fontWeight) + padX * 2;
    let w = clamp(rawW, 30, maxAllowedW);
    let h = clamp(fontSize * 1.35 + padY * 2, 20, maxY - minY);

    const anchor = opts.anchor || "center";
    function computeBx(boxW) {
      let raw;
      if (anchor === "start" || anchor === "left") raw = (Number.isFinite(x) ? x : minX) + (opts.dx || 0);
      else if (anchor === "end" || anchor === "right") raw = (Number.isFinite(x) ? x : maxX) - boxW + (opts.dx || 0);
      else raw = (Number.isFinite(x) ? x : (minX + maxX) * 0.5) - boxW * 0.5 + (opts.dx || 0);
      return clamp(raw, minX, maxX - boxW);
    }

    let bx = computeBx(w);
    let by = clamp((Number.isFinite(y) ? y : (minY + maxY) * 0.5) - h * 0.5 + (opts.dy || 0), minY, maxY - h);

    // Trim displayed text if box was forced narrower than measured string
    let display = cleanText;
    const innerMaxW = w - padX * 2;
    if (estimateTextWidth(display, fontSize, fontWeight) > innerMaxW && display.length > 4) {
      let lo = 1;
      let hi = display.length;
      while (lo < hi) {
        const mid = Math.ceil((lo + hi) / 2);
        if (estimateTextWidth(display.slice(0, mid) + "…", fontSize, fontWeight) <= innerMaxW) lo = mid;
        else hi = mid - 1;
      }
      display = display.slice(0, Math.max(1, lo)) + "…";
    }

    const g = svgEl(ctx, parent, "g", {
      class: ("stem-callout " + (opts.className || "")).trim(),
      "pointer-events": opts.pointerEvents || "none",
    });

    const rect = svgEl(ctx, g, "rect", {
      x: fmt(bx, 1),
      y: fmt(by, 1),
      width: fmt(w, 1),
      height: fmt(h, 1),
      rx: opts.rx ?? 8,
      fill: opts.bg || "var(--surface)",
      stroke: opts.stroke || "var(--line-strong, var(--line))",
      "stroke-width": opts.strokeWidth ?? 1.5,
      opacity: opts.opacity ?? 0.96,
    });

    const label = svgEl(
      ctx,
      g,
      "text",
      {
        x: fmt(bx + w * 0.5, 1),
        y: fmt(by + h * 0.5 + fontSize * 0.35, 1),
        "text-anchor": "middle",
        "font-size": fontSize,
        "font-weight": fontWeight,
        fill: opts.color || "var(--ink)",
        "pointer-events": "none",
      },
      display,
    );

    // Live SVG BBox measurement & auto-widening so bold/Unicode/math glyphs never overflow rect
    try {
      if (typeof label.getBBox === "function") {
        const bbox = label.getBBox();
        if (bbox && Number.isFinite(bbox.width) && bbox.width > 0) {
          const neededW = Math.ceil(bbox.width + padX * 2);
          if (neededW > w) {
            w = clamp(neededW, 30, maxAllowedW);
            const maxInner = w - padX * 2;
            if (bbox.width > maxInner && display.length > 4) {
              const ratio = Math.max(0.15, (maxInner - fontSize) / bbox.width);
              display = display.slice(0, Math.max(1, Math.floor(display.length * ratio))) + "…";
              label.textContent = display;
            }
            bx = computeBx(w);
            rect.setAttribute("x", fmt(bx, 1));
            rect.setAttribute("width", fmt(w, 1));
            label.setAttribute("x", fmt(bx + w * 0.5, 1));
          }
          if (Number.isFinite(bbox.height) && bbox.height > 0) {
            const neededH = Math.ceil(bbox.height + padY * 2);
            if (neededH > h) {
              h = clamp(neededH, 20, maxY - minY);
              by = clamp((Number.isFinite(y) ? y : (minY + maxY) * 0.5) - h * 0.5 + (opts.dy || 0), minY, maxY - h);
              rect.setAttribute("y", fmt(by, 1));
              rect.setAttribute("height", fmt(h, 1));
              label.setAttribute("y", fmt(by + h * 0.5 + fontSize * 0.35, 1));
            }
          }
        }
      }
    } catch {}

    return { g, rect, label, x: bx, y: by, width: w, height: h, cx: bx + w * 0.5, cy: by + h * 0.5 };
  }

  function niceStep(span, targetTicks = 6) {
    if (!Number.isFinite(span) || span <= 0) return 1;
    const raw = span / Math.max(2, targetTicks);
    const pow = Math.pow(10, Math.floor(Math.log10(raw)));
    const norm = raw / pow;
    let step = 1;
    if (norm >= 5) step = 10;
    else if (norm >= 2) step = 5;
    else if (norm >= 1.2) step = 2;
    return step * pow;
  }

  function buildTicks(min, max, step) {
    if (!Number.isFinite(min) || !Number.isFinite(max) || !Number.isFinite(step) || step <= 0 || max <= min) {
      return [];
    }
    const ticks = [];
    const start = Math.ceil((min - 1e-9) / step) * step;
    let guard = 0;
    for (let v = start; v <= max + 1e-9 && guard < 40; v += step, guard++) {
      const clean = Math.abs(v) < step * 1e-6 ? 0 : v;
      ticks.push(clean);
    }
    return ticks;
  }

  function normalizeRect(rect) {
    if (!rect) return { x: 56, y: 24, w: 560, h: 336 };
    const x = Number.isFinite(rect.x) ? rect.x : Number.isFinite(rect.x1) ? rect.x1 : 56;
    const y = Number.isFinite(rect.y) ? rect.y : Number.isFinite(rect.y1) ? rect.y1 : 24;
    const w = Number.isFinite(rect.w)
      ? rect.w
      : Number.isFinite(rect.width)
      ? rect.width
      : Number.isFinite(rect.x2)
      ? rect.x2 - x
      : 560;
    const h = Number.isFinite(rect.h)
      ? rect.h
      : Number.isFinite(rect.height)
      ? rect.height
      : Number.isFinite(rect.y2)
      ? rect.y2 - y
      : 336;
    return {
      x: clamp(x, 12, 600),
      y: clamp(y, 12, 360),
      w: clamp(w, 40, 616 - clamp(x, 12, 600)),
      h: clamp(h, 40, 380 - clamp(y, 12, 360)),
    };
  }

  function normalizeDomain(pair, fallback = [-5, 5]) {
    const a = Array.isArray(pair) && Number.isFinite(pair[0]) ? pair[0] : fallback[0];
    const b = Array.isArray(pair) && Number.isFinite(pair[1]) ? pair[1] : fallback[1];
    if (Math.abs(b - a) < 1e-9) return [a - 1, a + 1];
    return a < b ? [a, b] : [b, a];
  }

  function axes(ctx, parent, rectInput, domainInput = {}, opts = {}) {
    const r = normalizeRect(rectInput);
    const xDom = normalizeDomain(
      Array.isArray(domainInput) ? domainInput : domainInput.x || domainInput.xDomain,
      [-5, 5],
    );
    const yDom = normalizeDomain(
      Array.isArray(domainInput) ? opts.yDomain || [-5, 5] : domainInput.y || domainInput.yDomain || opts.yDomain,
      [-5, 5],
    );

    const toSvgX = (vx) => {
      if (!Number.isFinite(vx)) return r.x;
      return r.x + safeDiv(vx - xDom[0], xDom[1] - xDom[0], 0.5) * r.w;
    };
    const toSvgY = (vy) => {
      if (!Number.isFinite(vy)) return r.y + r.h;
      return r.y + r.h - safeDiv(vy - yDom[0], yDom[1] - yDom[0], 0.5) * r.h;
    };
    const toDataX = (sx) => {
      if (!Number.isFinite(sx)) return xDom[0];
      return xDom[0] + safeDiv(sx - r.x, r.w, 0) * (xDom[1] - xDom[0]);
    };
    const toDataY = (sy) => {
      if (!Number.isFinite(sy)) return yDom[0];
      return yDom[0] + safeDiv(r.y + r.h - sy, r.h, 0) * (yDom[1] - yDom[0]);
    };

    const g = svgEl(ctx, parent, "g", { class: "stem-axes" });

    if (opts.frame !== false) {
      svgEl(ctx, g, "rect", {
        x: fmt(r.x, 1),
        y: fmt(r.y, 1),
        width: fmt(r.w, 1),
        height: fmt(r.h, 1),
        rx: opts.rx ?? 8,
        fill: opts.bg || "var(--surface-lowest, var(--surface))",
        stroke: "var(--line)",
        "stroke-width": 1.2,
      });
    }

    const xStep = opts.xStep || niceStep(xDom[1] - xDom[0], opts.xTicks || 6);
    const yStep = opts.yStep || niceStep(yDom[1] - yDom[0], opts.yTicks || 5);
    const xTicks = buildTicks(xDom[0], xDom[1], xStep);
    const yTicks = buildTicks(yDom[0], yDom[1], yStep);

    const xDecimals = xStep < 1 ? Math.min(3, Math.ceil(-Math.log10(xStep))) : 0;
    const yDecimals = yStep < 1 ? Math.min(3, Math.ceil(-Math.log10(yStep))) : 0;

    if (opts.grid !== false) {
      for (const tx of xTicks) {
        const sx = toSvgX(tx);
        svgEl(ctx, g, "line", {
          x1: fmt(sx, 1),
          y1: fmt(r.y, 1),
          x2: fmt(sx, 1),
          y2: fmt(r.y + r.h, 1),
          stroke: "var(--line)",
          "stroke-width": 1,
          opacity: 0.55,
        });
      }
      for (const ty of yTicks) {
        const sy = toSvgY(ty);
        svgEl(ctx, g, "line", {
          x1: fmt(r.x, 1),
          y1: fmt(sy, 1),
          x2: fmt(r.x + r.w, 1),
          y2: fmt(sy, 1),
          stroke: "var(--line)",
          "stroke-width": 1,
          opacity: 0.55,
        });
      }
    }

    // Zero axes inside plot rect
    const zeroXIn = xDom[0] <= 0 && xDom[1] >= 0;
    const zeroYIn = yDom[0] <= 0 && yDom[1] >= 0;
    const axisY = zeroYIn ? toSvgY(0) : r.y + r.h;
    const axisX = zeroXIn ? toSvgX(0) : r.x;

    if (zeroYIn) {
      svgEl(ctx, g, "line", {
        x1: fmt(r.x, 1),
        y1: fmt(axisY, 1),
        x2: fmt(r.x + r.w, 1),
        y2: fmt(axisY, 1),
        stroke: "var(--line-strong, var(--muted))",
        "stroke-width": 1.6,
      });
    }
    if (zeroXIn) {
      svgEl(ctx, g, "line", {
        x1: fmt(axisX, 1),
        y1: fmt(r.y, 1),
        x2: fmt(axisX, 1),
        y2: fmt(r.y + r.h, 1),
        stroke: "var(--line-strong, var(--muted))",
        "stroke-width": 1.6,
      });
    }

    const xLabelText = opts.xLabel ? sanitizeText(opts.xLabel, "x") : "";
    const xLabelPosY = clamp(axisY - 6, r.y + 14, r.y + r.h - 18);
    let xLabelLeftEdge = r.x + r.w;
    if (xLabelText) {
      const estW = estimateTextWidth(xLabelText, 11.5, 800);
      xLabelLeftEdge = r.x + r.w - 8 - estW - 14;
      const xLabelNode = svgEl(
        ctx,
        g,
        "text",
        {
          x: fmt(r.x + r.w - 8, 1),
          y: fmt(xLabelPosY, 1),
          "text-anchor": "end",
          "font-size": 11.5,
          "font-weight": 800,
          fill: "var(--ink)",
          "pointer-events": "none",
        },
        xLabelText,
      );
      try {
        if (typeof xLabelNode.getBBox === "function") {
          const xb = xLabelNode.getBBox();
          if (xb && Number.isFinite(xb.width) && xb.width > 0) {
            xLabelLeftEdge = Math.min(xLabelLeftEdge, xb.x - 10);
          }
        }
      } catch {}
    }

    if (opts.ticks !== false) {
      const yAnchorLeft = zeroXIn && axisX - 30 > r.x + 6;
      const yLabelX = yAnchorLeft ? axisX - 6 : r.x + 6;
      const yTextAnchor = yAnchorLeft ? "end" : "start";
      let topYTickRightEdge = 0;
      const yTickBoxes = [];

      for (const ty of yTicks) {
        if (zeroXIn && zeroYIn && Math.abs(ty) < yStep * 1e-5) continue;
        const tickStr = opts.yTickFmt ? opts.yTickFmt(ty) : fmt(ty, yDecimals);
        const sy = clamp(toSvgY(ty) + 3.5, r.y + 12, r.y + r.h - 6);
        const yNode = svgEl(
          ctx,
          g,
          "text",
          {
            x: fmt(yLabelX, 1),
            y: fmt(sy, 1),
            "text-anchor": yTextAnchor,
            "font-size": 10.5,
            "font-weight": 700,
            fill: "var(--muted)",
            "pointer-events": "none",
          },
          tickStr,
        );
        const estW = estimateTextWidth(tickStr, 10.5, 700);
        let box = {
          left: yAnchorLeft ? yLabelX - estW : yLabelX,
          right: yAnchorLeft ? yLabelX : yLabelX + estW,
          top: sy - 10.5,
          bottom: sy + 2.5,
          sy,
        };
        try {
          if (typeof yNode.getBBox === "function") {
            const yb = yNode.getBBox();
            if (yb && Number.isFinite(yb.width) && yb.width > 0) {
              box = {
                left: yb.x,
                right: yb.x + yb.width,
                top: yb.y,
                bottom: yb.y + yb.height,
                sy,
              };
            }
          }
        } catch {}
        yTickBoxes.push(box);
        if (!yAnchorLeft && sy < r.y + 34) {
          topYTickRightEdge = Math.max(topYTickRightEdge, box.right + 8);
        }
      }

      if (opts.yLabel) {
        const yTitleX = clamp(
          Math.max(axisX + 8, topYTickRightEdge),
          r.x + 8,
          r.x + r.w - 40,
        );
        svgEl(
          ctx,
          g,
          "text",
          {
            x: fmt(yTitleX, 1),
            y: fmt(r.y + 15, 1),
            "text-anchor": "start",
            "font-size": 11.5,
            "font-weight": 800,
            fill: "var(--ink)",
            "pointer-events": "none",
          },
          sanitizeText(opts.yLabel, "y"),
        );
      }

      // Place x tick labels inside bottom edge of rect or just below zero axis, clamped inside [r.y + 12, r.y + r.h - 4]
      const xLabelY = clamp(
        zeroYIn && axisY + 14 < r.y + r.h - 2 ? axisY + 14 : r.y + r.h - 5,
        r.y + 12,
        r.y + r.h - 4,
      );
      const nearXLabelVert = Boolean(xLabelText) && Math.abs(xLabelPosY - xLabelY) < 24;
      for (const tx of xTicks) {
        if (zeroXIn && zeroYIn && Math.abs(tx) < xStep * 1e-5) continue;
        const tickStr = opts.xTickFmt ? opts.xTickFmt(tx) : fmt(tx, xDecimals);
        const sx = clamp(toSvgX(tx), r.x + 14, r.x + r.w - 14);
        const tickHalfW = estimateTextWidth(tickStr, 10.5, 700) * 0.5 + 4;
        if (nearXLabelVert && sx + tickHalfW > xLabelLeftEdge) continue;
        const xTop = xLabelY - 11;
        const xBot = xLabelY + 3;
        const hitsYTick = yTickBoxes.some(
          (yb) =>
            xBot >= yb.top - 4 &&
            xTop <= yb.bottom + 4 &&
            sx - tickHalfW < yb.right + 8 &&
            sx + tickHalfW > yb.left - 8,
        );
        if (hitsYTick) continue;
        svgEl(
          ctx,
          g,
          "text",
          {
            x: fmt(sx, 1),
            y: fmt(xLabelY, 1),
            "text-anchor": "middle",
            "font-size": 10.5,
            "font-weight": 700,
            fill: "var(--muted)",
            "pointer-events": "none",
          },
          tickStr,
        );
      }
    } else if (opts.yLabel) {
      svgEl(
        ctx,
        g,
        "text",
        {
          x: fmt(clamp(axisX + 8, r.x + 8, r.x + r.w - 40), 1),
          y: fmt(r.y + 15, 1),
          "text-anchor": "start",
          "font-size": 11.5,
          "font-weight": 800,
          fill: "var(--ink)",
          "pointer-events": "none",
        },
        sanitizeText(opts.yLabel, "y"),
      );
    }

    return {
      group: g,
      rect: r,
      xDomain: xDom,
      yDomain: yDom,
      toSvgX,
      toSvgY,
      toDataX,
      toDataY,
      clampSvgX: (sx) => clamp(sx, r.x, r.x + r.w),
      clampSvgY: (sy) => clamp(sy, r.y, r.y + r.h),
      clampDataX: (vx) => clamp(vx, xDom[0], xDom[1]),
      clampDataY: (vy) => clamp(vy, yDom[0], yDom[1]),
    };
  }

  function rafLoop(ctx, fn) {
    let id = 0;
    let last = performance.now();
    let stopped = false;
    function tick(now) {
      if (stopped) return;
      const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
      last = now;
      fn(dt, now / 1000);
      if (!stopped) id = requestAnimationFrame(tick);
    }
    id = requestAnimationFrame(tick);
    if (ctx && typeof ctx.onCleanup === "function") {
      ctx.onCleanup(() => {
        stopped = true;
        cancelAnimationFrame(id);
      });
    }
    return () => {
      stopped = true;
      cancelAnimationFrame(id);
    };
  }

  function updateHandle(g, x, y, opts = {}) {
    if (!g) return g;
    const fx = fmt(x, 1);
    const fy = fmt(y, 1);
    const fyText = fmt(y + 5, 1);
    const circles = g.querySelectorAll("circle");
    circles.forEach((c) => {
      c.setAttribute("cx", fx);
      c.setAttribute("cy", fy);
    });
    if (opts.color) {
      const halo = g.querySelector(".stem-handle-halo");
      const core = g.querySelector(".stem-handle-core");
      if (halo) halo.setAttribute("fill", opts.color);
      if (core) core.setAttribute("stroke", opts.color);
    }
    const labelEl = g.querySelector("text");
    if (labelEl) {
      labelEl.setAttribute("x", fx);
      labelEl.setAttribute("y", fyText);
      if (opts.label !== undefined && labelEl.textContent !== String(opts.label)) {
        labelEl.textContent = String(opts.label);
      }
    }
    return g;
  }

  function syncHandle(ctx, layer, cache, key, x, y, opts = {}) {
    const id = String(key);
    let entry = cache.get(id);
    if (!entry || !entry.g || entry.g.parentNode !== layer) {
      entry = { onDrag: opts.onDrag, g: null };
      const dragProxy = {
        onStart: (px, py, ev) => {
          const h = entry.onDrag;
          if (typeof h === "function") h(px, py, ev);
          else if (h && typeof h.onStart === "function") h.onStart(px, py, ev);
          else if (h && typeof h.onMove === "function") h.onMove(px, py, ev);
        },
        onMove: (px, py, ev) => {
          const h = entry.onDrag;
          if (typeof h === "function") h(px, py, ev);
          else if (h && typeof h.onMove === "function") h.onMove(px, py, ev);
        },
        onEnd: (px, py, ev) => {
          const h = entry.onDrag;
          if (h && typeof h.onEnd === "function") h.onEnd(px, py, ev);
        },
      };
      entry.g = ctx.handle(layer, x, y, {
        ...opts,
        hitR: Math.max(24, Number(opts.hitR) || 24),
        onDrag: opts.onDrag ? dragProxy : null,
      });
      cache.set(id, entry);
      return entry.g;
    }
    entry.onDrag = opts.onDrag;
    updateHandle(entry.g, x, y, opts);
    return entry.g;
  }

  function pruneHandles(cache, activeKeys) {
    if (!cache) return;
    for (const [key, entry] of cache.entries()) {
      if (!activeKeys || !activeKeys.has(key)) {
        try {
          entry?.g?.remove?.();
        } catch {}
        cache.delete(key);
      }
    }
  }

  root.common = {
    clamp,
    lerp,
    safeDiv,
    fmt,
    sanitizeText,
    readout,
    callout,
    axes,
    svgEl,
    makeEl,
    niceStep,
    rafLoop,
    updateHandle,
    syncHandle,
    pruneHandles,
  };
})();
