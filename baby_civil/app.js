/* Structure Lab — Civil & Structural Engineering Workbench (68 interactive chapters across 8 units). */
(() => {
  const S = window.StemStudio;
  const EC = window.StemEngines?.common;
  const clamp = (v, lo, hi) => (EC ? EC.clamp(v, lo, hi) : Math.max(lo, Math.min(hi, v)));
  const lerp = (a, b, t) => (EC ? EC.lerp(a, b, t) : a + (b - a) * t);
  const safeDiv = (n, d, fb = 0) =>
    EC ? EC.safeDiv(n, d, fb) : !Number.isFinite(n) || !Number.isFinite(d) || d === 0 ? fb : n / d;
  const fmt = (v, d = 2, fb = "0") => {
    if (EC) return EC.fmt(v, d, fb);
    if (!Number.isFinite(v)) return fb;
    const n = Math.abs(v) < 1e-9 ? 0 : v;
    return n.toFixed(d);
  };
  const fmtInt = (v) => {
    if (!Number.isFinite(v)) return "0";
    const r = Math.round(v * 10) / 10;
    return Math.abs(r - Math.round(r)) < 1e-6 ? String(Math.round(r)) : r.toFixed(1);
  };

  function solveLinear(A, b) {
    const n = b.length;
    const M = A.map((row, i) => [...row, b[i]]);
    for (let col = 0; col < n; col++) {
      let piv = col;
      let maxV = Math.abs(M[col][col]);
      for (let r = col + 1; r < n; r++) {
        const av = Math.abs(M[r][col]);
        if (av > maxV) {
          maxV = av;
          piv = r;
        }
      }
      if (maxV < 1e-12) continue;
      if (piv !== col) {
        const tmp = M[col];
        M[col] = M[piv];
        M[piv] = tmp;
      }
      const diag = M[col][col];
      for (let r = col + 1; r < n; r++) {
        const f = M[r][col] / diag;
        if (f === 0) continue;
        for (let c = col; c <= n; c++) M[r][c] -= f * M[col][c];
      }
    }
    const x = new Array(n).fill(0);
    for (let r = n - 1; r >= 0; r--) {
      if (Math.abs(M[r][r]) < 1e-12) continue;
      let s = M[r][n];
      for (let c = r + 1; c < n; c++) s -= M[r][c] * x[c];
      x[r] = Number.isFinite(s / M[r][r]) ? s / M[r][r] : 0;
    }
    return x;
  }

  function normCdf(z) {
    if (!Number.isFinite(z)) return 0.5;
    const t = 1 / (1 + 0.2316419 * Math.abs(z));
    const d = 0.39894228 * Math.exp((-z * z) / 2);
    const p =
      d *
      t *
      (0.3193815 +
        t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274))));
    return z > 0 ? 1 - p : p;
  }

  function erfApprox(x) {
    const s = x >= 0 ? 1 : -1;
    const ax = Math.abs(x);
    const t = 1 / (1 + 0.3275911 * ax);
    const y =
      1 -
      ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) *
        t *
        Math.exp(-ax * ax);
    return s * y;
  }

  function wrapCtx(ctx) {
    if (ctx._civWrapped) return ctx;
    const origShape = ctx.shape;
    ctx.shape = (parent, tag, attrs, text) =>
      origShape(
        parent,
        tag,
        tag === "text" ? { fill: "var(--civ-svg-ink)", ...(attrs || {}) } : attrs,
        text,
      );
    const origHandle = ctx.handle;
    ctx.handle = (parent, x, y, opts = {}) => {
      const lbl = String(opts.label || "");
      const nextOpts =
        lbl.length >= 2 && (opts.r == null || opts.r < 14)
          ? { ...opts, r: 14, hitR: Math.max(25, opts.hitR || 25) }
          : opts;
      const g = origHandle(parent, x, y, nextOpts);
      if (lbl.length >= 2) {
        const t = g.querySelector("text");
        if (t) {
          t.setAttribute("font-size", lbl.length >= 3 ? "9.5" : "10.5");
          t.setAttribute("y", fmt(Number(y) + (lbl.length >= 3 ? 3.5 : 4), 1));
        }
      }
      return g;
    };
    const origStatus = ctx.status;
    ctx.status = (msg, tone = "") => {
      const s = String(msg || "");
      origStatus(s.length > 78 ? s.slice(0, 77) + "…" : s, tone);
    };
    ctx._civWrapped = true;
    return ctx;
  }

  function moveHandle(g, x, y, color = null) {
    if (!g || !Number.isFinite(x) || !Number.isFinite(y)) return;
    for (const c of g.querySelectorAll("circle")) {
      c.setAttribute("cx", fmt(x, 1));
      c.setAttribute("cy", fmt(y, 1));
      if (color) {
        if (c.classList.contains("stem-handle-halo")) c.setAttribute("fill", color);
        if (c.classList.contains("stem-handle-core")) c.setAttribute("stroke", color);
      }
    }
    const t = g.querySelector("text");
    if (t) {
      const fs = Number(t.getAttribute("font-size") || 12);
      const dy = fs <= 10 ? 3.5 : fs <= 11 ? 4 : 5;
      t.setAttribute("x", fmt(x, 1));
      t.setAttribute("y", fmt(Number(y) + dy, 1));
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
    for (const n of nodes) {
      if (n && n.tagName === "BUTTON") {
        n.style.flex = "1 1 auto";
        n.style.whiteSpace = "normal";
        n.style.lineHeight = "1.15";
      }
    }
    const row = ctx.E("div", { class: "civ-ctrl-row" }, nodes);
    ctx.controls.append(row);
    return row;
  }

  function pathFromPoints(pts) {
    if (!Array.isArray(pts) || !pts.length) return "";
    const out = [];
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i];
      if (!p || !Number.isFinite(p[0]) || !Number.isFinite(p[1])) continue;
      out.push((out.length === 0 ? "M " : "L ") + p[0].toFixed(1) + " " + p[1].toFixed(1));
    }
    return out.join(" ");
  }

  function makeClip(ctx, svg, id, x = 32, y = 16, width = 576, height = 368, rx = 14) {
    const defs = ctx.shape(svg, "defs", {});
    const clip = ctx.shape(defs, "clipPath", { id });
    ctx.shape(clip, "rect", { x, y, width, height, rx });
    return `url(#${id})`;
  }

  function drawArrow(ctx, parent, x1, y1, x2, y2, color, opts = {}) {
    const { width = 3.5, dash = "", headSize = 11, opacity = 1 } = opts;
    if (!Number.isFinite(x1) || !Number.isFinite(y1) || !Number.isFinite(x2) || !Number.isFinite(y2)) return;
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len = Math.hypot(dx, dy);
    if (len < 2) {
      ctx.shape(parent, "circle", { cx: fmt(x1, 1), cy: fmt(y1, 1), r: 4, fill: color, opacity });
      return;
    }
    const ux = dx / len;
    const uy = dy / len;
    const hs = Math.min(headSize, len * 0.65);
    const sx = x2 - ux * (hs * 0.72);
    const sy = y2 - uy * (hs * 0.72);
    const attrs = {
      x1: fmt(x1, 1),
      y1: fmt(y1, 1),
      x2: fmt(sx, 1),
      y2: fmt(sy, 1),
      stroke: color,
      "stroke-width": width,
      "stroke-linecap": "round",
      opacity,
    };
    if (dash) attrs["stroke-dasharray"] = dash;
    ctx.shape(parent, "line", attrs);
    const ang = Math.atan2(dy, dx);
    const p1 = `${x2.toFixed(1)},${y2.toFixed(1)}`;
    const p2 = `${(x2 - hs * Math.cos(ang - 0.44)).toFixed(1)},${(y2 - hs * Math.sin(ang - 0.44)).toFixed(1)}`;
    const p3 = `${(x2 - hs * Math.cos(ang + 0.44)).toFixed(1)},${(y2 - hs * Math.sin(ang + 0.44)).toFixed(1)}`;
    ctx.shape(parent, "polygon", { points: `${p1} ${p2} ${p3}`, fill: color, opacity });
  }

  function callout(ctx, parent, x, y, text, opts = {}) {
    if (EC?.callout) {
      return EC.callout(ctx, parent, x, y, text, {
        bg: "var(--civ-svg-panel)",
        stroke: "var(--civ-svg-panel-stroke)",
        color: "var(--civ-svg-ink)",
        ...opts,
      });
    }
    return ctx.shape(
      parent,
      "text",
      {
        x: clamp(x, 42, 598),
        y: clamp(y, 24, 378),
        "text-anchor": "middle",
        "font-size": opts.fontSize || 12,
        "font-weight": 800,
        fill: opts.color || "var(--civ-svg-ink)",
      },
      text,
    );
  }

  function svgBtn(ctx, parent, ariaLabel, onActivate, attrs = {}) {
    const g = ctx.shape(parent, "g", {
      class: "civ-svg-btn",
      role: "button",
      tabindex: "0",
      "aria-label": ariaLabel,
      ...attrs,
    });
    const handler = (ev) => {
      if (ev.type === "keydown") {
        if (ev.key !== "Enter" && ev.key !== " ") return;
        ev.preventDefault();
      }
      onActivate(ev);
    };
    g.addEventListener("click", handler);
    g.addEventListener("keydown", handler);
    return g;
  }

  function drawSupport(ctx, parent, x, y, kind = "pin") {
    if (kind === "fixed") {
      ctx.shape(parent, "rect", { x: x - 18, y, width: 36, height: 12, rx: 3, fill: "var(--civ-svg-slate)" });
    } else if (kind === "pin") {
      ctx.shape(parent, "polygon", { points: `${x},${y} ${x - 13},${y + 18} ${x + 13},${y + 18}`, fill: "var(--civ-svg-slate)" });
    } else {
      ctx.shape(parent, "polygon", { points: `${x},${y} ${x - 11},${y + 14} ${x + 11},${y + 14}`, fill: "var(--civ-svg-slate)" });
      ctx.shape(parent, "circle", { cx: x - 6, cy: y + 19, r: 3.5, fill: "var(--civ-svg-slate)" });
      ctx.shape(parent, "circle", { cx: x + 6, cy: y + 19, r: 3.5, fill: "var(--civ-svg-slate)" });
    }
  }

  window.BabyCivilKit = {
    clamp,
    lerp,
    safeDiv,
    fmt,
    fmtInt,
    solveLinear,
    normCdf,
    erfApprox,
    wrapCtx,
    moveHandle,
    addReadout,
    ctrlRow,
    pathFromPoints,
    makeClip,
    drawArrow,
    callout,
    svgBtn,
    drawSupport,
  };

  // =========================================================================
  // UNIT 1 (Ages 3–6, Synchronous): Foundations, Bridges & Water Walls (8 ch)
  // =========================================================================

  // 1.1 (Preserved Ch.0): Soil & Foundations
  function mountSoilFoundations(ctx) {
    const svg = ctx.svg("Soil bearing capacity and foundation simulator", "0 0 640 400");
    ctx.stage.append(svg);

    const SOILS = {
      mud: { name: "Soft Mud", qAllow: 40, color: "#7c4a1d", sub: "#522e0e" },
      sand: { name: "Firm Sand", qAllow: 120, color: "#b45309", sub: "#78350f" },
      rock: { name: "Bedrock", qAllow: 400, color: "#475569", sub: "#334155" },
    };
    let soilKey = "mud";
    let floors = 3;
    let footingW = 120;
    const groundY = 274;

    ctx.shape(svg, "rect", { x: 20, y: 20, width: 600, height: groundY - 20, rx: 16, fill: "var(--civ-svg-panel-alt)", stroke: "var(--civ-svg-panel-stroke)" });
    const soilRect = ctx.shape(svg, "rect", { x: 20, y: groundY, width: 600, height: 106, rx: 12 });
    const soilDots = ctx.shape(svg, "g", { "pointer-events": "none" });
    const buildingGroup = ctx.shape(svg, "g", { "pointer-events": "none" });
    const pressureArrows = ctx.shape(svg, "g", { "pointer-events": "none" });

    // Tap soil to cycle soil type directly on stage
    const soilHit = svgBtn(ctx, svg, "Tap ground to switch Mud, Sand, or Bedrock", () => {
      const order = ["mud", "sand", "rock"];
      soilKey = order[(order.indexOf(soilKey) + 1) % order.length];
      soilChips.setValue(soilKey);
      ctx.sfx.pop();
      render();
    });
    ctx.shape(soilHit, "rect", { x: 20, y: groundY, width: 600, height: 106, rx: 12, fill: "transparent" });

    const widthHandle = ctx.handle(svg, 320 + footingW / 2, groundY + 12, {
      color: "#0369a1",
      r: 12,
      hitR: 26,
      label: "↔",
      pulse: true,
      attrs: { "aria-label": "Widen concrete footing pad" },
      onDrag: {
        onMove(x) {
          footingW = Math.round(clamp((x - 320) * 2, 72, 280));
          render();
        },
      },
    });

    function render() {
      const soil = SOILS[soilKey];
      soilRect.setAttribute("fill", soil.color);

      soilDots.replaceChildren();
      for (let i = 0; i < 18; i++) {
        ctx.shape(soilDots, "circle", {
          cx: 48 + ((i * 33) % 550),
          cy: groundY + 26 + ((i * 29) % 58),
          r: soilKey === "rock" ? 7 : 3.5,
          fill: soil.sub,
          opacity: 0.75,
        });
      }

      const loadKN = floors * 80;
      const areaM2 = Math.pow(footingW / 50, 2);
      const qApplied = loadKN / areaM2;
      const ratio = qApplied / soil.qAllow;
      const sinking = ratio > 1.0;
      const sinkPx = sinking ? clamp((ratio - 1) * 34, 6, 42) : 0;
      const tiltDeg = sinking ? clamp((ratio - 1) * 5.5, 1, 6.5) : 0;

      buildingGroup.replaceChildren();
      buildingGroup.setAttribute("transform", `translate(320, ${groundY + sinkPx}) rotate(${tiltDeg.toFixed(1)})`);
      ctx.shape(buildingGroup, "rect", {
        x: -footingW / 2,
        y: -18,
        width: footingW,
        height: 24,
        rx: 4,
        fill: "var(--civ-svg-concrete)",
        stroke: "var(--civ-svg-concrete-stroke)",
        "stroke-width": 2.5,
      });
      for (let f = 0; f < floors; f++) {
        const fy = -18 - (f + 1) * 36;
        ctx.shape(buildingGroup, "rect", {
          x: -44,
          y: fy,
          width: 88,
          height: 34,
          rx: 5,
          fill: f % 2 ? "#0284c7" : "#0369a1",
          stroke: "#0f172a",
          "stroke-width": 2,
        });
        ctx.shape(buildingGroup, "rect", { x: -28, y: fy + 9, width: 18, height: 14, rx: 3, fill: "#fef3c7" });
        ctx.shape(buildingGroup, "rect", { x: 10, y: fy + 9, width: 18, height: 14, rx: 3, fill: "#fef3c7" });
      }

      pressureArrows.replaceChildren();
      const pCol = sinking ? "#fb7185" : "#34d399";
      for (let k = -2; k <= 2; k++) {
        const ax = 320 + (k / 2.5) * (footingW / 2);
        const ay0 = groundY + sinkPx + 28;
        ctx.shape(pressureArrows, "line", { x1: ax, y1: ay0, x2: ax, y2: ay0 - clamp(ratio * 15, 6, 20), stroke: pCol, "stroke-width": 3.5, "stroke-linecap": "round" });
      }
      callout(ctx, pressureArrows, 96, groundY + 26, soil.name, { fontSize: 12 });

      moveHandle(widthHandle, 320 + footingW / 2, groundY + 12);

      addReadout(ctx, [
        ["Ground", `${soil.name} (${soil.qAllow} kPa)`],
        ["Tower Load", `${floors} floors (${loadKN} kN)`],
        ["Footing Area", `${areaM2.toFixed(1)} m²`],
        ["Bearing Stress q", `${qApplied.toFixed(1)} kPa`, sinking ? "var(--civ-svg-coral)" : "var(--civ-svg-green)"],
      ]);
      ctx.status(
        sinking ? `⚠️ Sinking! Stress ${qApplied.toFixed(0)} > ${soil.qAllow} kPa — widen pad!` : `🏛️ Solid! Stress ${qApplied.toFixed(0)} ≤ ${soil.qAllow} kPa`,
        sinking ? "danger" : "good",
      );
    }

    const soilChips = ctx.chipGroup(
      [
        { value: "mud", label: "Mud" },
        { value: "sand", label: "Sand" },
        { value: "rock", label: "Bedrock" },
      ],
      "mud",
      (val) => {
        soilKey = val;
        render();
      },
    );
    const addBtn = ctx.btn("+ Floor", () => {
      if (floors < 6) {
        floors++;
        ctx.sfx.pop();
        render();
      }
    }, { primary: true });
    const remBtn = ctx.btn("− Floor", () => {
      if (floors > 1) {
        floors--;
        ctx.sfx.whoosh();
        render();
      }
    });
    ctrlRow(ctx, [soilChips]);
    ctrlRow(ctx, [addBtn, remBtn]);
    render();
  }

  // 1.2: Triangle Truss Bridge Play
  function mountTriangleTrussPlay(ctx) {
    const svg = ctx.svg("Square vs triangle bridge stability playground", "0 0 640 400");
    ctx.stage.append(svg);

    let braced = [false, false]; // 2 bays
    let pushX = 36; // 0 .. 85 sideways push

    ctx.shape(svg, "rect", { x: 20, y: 20, width: 600, height: 360, rx: 16, fill: "var(--civ-svg-panel-alt)", stroke: "var(--civ-svg-panel-stroke)" });
    ctx.shape(svg, "rect", { x: 20, y: 292, width: 100, height: 88, rx: 8, fill: "var(--civ-svg-slate)" });
    ctx.shape(svg, "rect", { x: 520, y: 292, width: 100, height: 88, rx: 8, fill: "var(--civ-svg-slate)" });
    ctx.shape(svg, "rect", { x: 120, y: 326, width: 400, height: 54, fill: "var(--civ-svg-water)", opacity: 0.4 });

    const frameLayer = ctx.shape(svg, "g", {});
    const labelLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const baseY = 292, topY = 148, x0 = 130, bayW = 190;

    const pushHandle = ctx.handle(svg, x0 - 28, topY, {
      color: "#9a4708",
      r: 13,
      hitR: 26,
      label: "→",
      pulse: true,
      attrs: { "aria-label": "Drag sideways push on bridge top" },
      onDrag: {
        onMove(x) {
          pushX = clamp(x - (x0 - 28), 0, 96);
          render();
        },
      },
    });

    function render() {
      frameLayer.replaceChildren();
      labelLayer.replaceChildren();
      const locked = braced[0] && braced[1];
      const sway = locked ? 0 : pushX * (braced[0] || braced[1] ? 0.32 : 1.0);
      const drop = locked ? 0 : sway * 0.38;

      for (let i = 0; i < 2; i++) {
        const bx = x0 + i * bayW;
        const g = svgBtn(ctx, frameLayer, `Toggle diagonal brace in bay ${i + 1}`, () => {
          braced[i] = !braced[i];
          ctx.sfx[braced[i] ? "chime" : "pop"]();
          render();
        });
        ctx.shape(g, "rect", {
          x: bx,
          y: topY + drop,
          width: bayW,
          height: baseY - (topY + drop),
          fill: braced[i] ? "var(--civ-svg-green-soft)" : "var(--civ-svg-coral-soft)",
        });
        // Four outer bars
        ctx.shape(g, "line", { x1: bx, y1: baseY, x2: bx + bayW, y2: baseY, stroke: "var(--civ-svg-ink)", "stroke-width": 8, "stroke-linecap": "round" });
        ctx.shape(g, "line", { x1: bx + sway, y1: topY + drop, x2: bx + bayW + sway, y2: topY + drop, stroke: "var(--civ-svg-blue)", "stroke-width": 7, "stroke-linecap": "round" });
        ctx.shape(g, "line", { x1: bx, y1: baseY, x2: bx + sway, y2: topY + drop, stroke: "var(--civ-svg-slate)", "stroke-width": 6, "stroke-linecap": "round" });
        ctx.shape(g, "line", { x1: bx + bayW, y1: baseY, x2: bx + bayW + sway, y2: topY + drop, stroke: "var(--civ-svg-slate)", "stroke-width": 6, "stroke-linecap": "round" });

        if (braced[i]) {
          ctx.shape(g, "line", { x1: bx, y1: baseY, x2: bx + bayW + sway, y2: topY + drop, stroke: "var(--civ-svg-green)", "stroke-width": 7, "stroke-linecap": "round" });
          callout(ctx, labelLayer, bx + bayW / 2 + sway * 0.5, (baseY + topY + drop) / 2, "Locked △", { fontSize: 12, color: "var(--civ-svg-green)" });
        } else {
          ctx.shape(g, "line", { x1: bx + 8, y1: baseY - 8, x2: bx + bayW + sway - 8, y2: topY + drop + 8, stroke: "var(--civ-svg-coral)", "stroke-width": 3, "stroke-dasharray": "7 5" });
          callout(ctx, labelLayer, bx + bayW / 2 + sway * 0.5, (baseY + topY + drop) / 2, "+ Tap Stick", { fontSize: 12, color: "var(--civ-svg-coral)" });
        }
        // Pin joint circles
        for (const [jx, jy] of [[bx, baseY], [bx + bayW, baseY], [bx + sway, topY + drop], [bx + bayW + sway, topY + drop]]) {
          ctx.shape(labelLayer, "circle", { cx: jx, cy: jy, r: 6, fill: "var(--civ-svg-amber)", stroke: "var(--civ-svg-ink)", "stroke-width": 2 });
        }
      }

      drawArrow(ctx, labelLayer, x0 + sway - 46, topY + drop, x0 + sway - 10, topY + drop, "var(--civ-svg-amber)", { width: 5 });
      moveHandle(pushHandle, x0 + sway - 36, topY + drop);

      const nTri = (braced[0] ? 2 : 0) + (braced[1] ? 2 : 0);
      addReadout(ctx, [
        ["Triangles", `${nTri} / 4`, locked ? "var(--civ-svg-green)" : "var(--civ-svg-coral)"],
        ["Side Sway", `${sway.toFixed(0)} mm`],
        ["Bridge State", locked ? "RIGID!" : "Wobbly Square"],
      ]);
      ctx.status(locked ? "🔺 Rigid triangles! Sideways push cannot fold the bridge!" : "Tap the red dashed bays to snap diagonal triangle sticks!", locked ? "good" : "warn");
    }

    const snapAll = ctx.btn("Snap Both Triangles", () => {
      braced = [true, true];
      ctx.sfx.win();
      render();
    }, { primary: true });
    const clearBtn = ctx.btn("Remove Sticks", () => {
      braced = [false, false];
      pushX = 48;
      ctx.sfx.pop();
      render();
    });
    ctrlRow(ctx, [snapAll, clearBtn]);
    render();
  }

  // 1.3 (Preserved): Stone Arch & Keystone
  function mountArchKeystone(ctx) {
    const svg = ctx.svg("Interactive stone arch and keystone builder", "0 0 640 400");
    ctx.stage.append(svg);

    const N = 7;
    let placed = [true, true, true, false, true, true, true];
    let centeringUp = true;

    ctx.shape(svg, "rect", { x: 20, y: 20, width: 600, height: 360, rx: 16, fill: "var(--civ-svg-panel-alt)", stroke: "var(--civ-svg-panel-stroke)" });
    ctx.shape(svg, "rect", { x: 64, y: 245, width: 96, height: 120, rx: 6, fill: "var(--civ-svg-slate)", stroke: "var(--civ-svg-ink)", "stroke-width": 2 });
    ctx.shape(svg, "rect", { x: 480, y: 245, width: 96, height: 120, rx: 6, fill: "var(--civ-svg-slate)", stroke: "var(--civ-svg-ink)", "stroke-width": 2 });

    const timberGroup = ctx.shape(svg, "g", { "pointer-events": "none" });
    const stoneLayer = ctx.shape(svg, "g", {});
    const thrustPath = ctx.shape(svg, "path", { fill: "none", stroke: "#0f6e56", "stroke-width": 5, "stroke-linecap": "round", "stroke-dasharray": "8 5" });
    const cx = 320, cy = 265, rIn = 128, rOut = 178;

    function stonePoly(idx) {
      const a0 = Math.PI - (idx / N) * Math.PI;
      const a1 = Math.PI - ((idx + 1) / N) * Math.PI;
      const am = (a0 + a1) / 2;
      const pad = 0.014;
      const b0 = a0 - pad, b1 = a1 + pad;
      const pts = [
        [cx + rIn * Math.cos(b0), cy - rIn * Math.sin(b0)],
        [cx + rOut * Math.cos(b0), cy - rOut * Math.sin(b0)],
        [cx + rOut * Math.cos(b1), cy - rOut * Math.sin(b1)],
        [cx + rIn * Math.cos(b1), cy - rIn * Math.sin(b1)],
      ];
      return {
        pts: pts.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(" "),
        mx: cx + ((rIn + rOut) / 2) * Math.cos(am),
        my: cy - ((rIn + rOut) / 2) * Math.sin(am),
      };
    }

    function render() {
      timberGroup.replaceChildren();
      const tShift = centeringUp ? 0 : 72;
      timberGroup.setAttribute("transform", `translate(0, ${tShift})`);
      timberGroup.setAttribute("opacity", centeringUp ? "1" : "0.35");
      ctx.shape(timberGroup, "path", {
        d: `M ${cx - rIn} ${cy} A ${rIn} ${rIn} 0 0 1 ${cx + rIn} ${cy} L ${cx + rIn} ${cy + 16} L ${cx - rIn} ${cy + 16} Z`,
        fill: "#92400e",
        stroke: "#451a03",
        "stroke-width": 2.5,
      });
      ctx.shape(timberGroup, "line", { x1: 250, y1: cy + 16, x2: 250, y2: 360, stroke: "#78350f", "stroke-width": 8 });
      ctx.shape(timberGroup, "line", { x1: 390, y1: cy + 16, x2: 390, y2: 360, stroke: "#78350f", "stroke-width": 8 });

      const allIn = placed.every(Boolean);
      const collapsed = !centeringUp && !allIn;

      stoneLayer.replaceChildren();
      for (let i = 0; i < N; i++) {
        const isKeystone = i === 3;
        const dropY = collapsed ? 46 + (3 - Math.abs(3 - i)) * 18 : 0;
        const rot = collapsed ? (i < 3 ? -12 : i > 3 ? 12 : 0) : 0;
        const info = stonePoly(i);
        const g = svgBtn(ctx, stoneLayer, isKeystone ? "Place or remove crown keystone" : `Toggle arch stone ${i + 1}`, () => {
          if (!centeringUp) centeringUp = true;
          placed[i] = !placed[i];
          ctx.sfx.pop();
          render();
        });
        if (placed[i]) {
          const fill = collapsed ? "#991b1b" : isKeystone ? "#9a4708" : "#475569";
          ctx.shape(g, "polygon", {
            points: info.pts,
            fill,
            stroke: "#0f172a",
            "stroke-width": 2.2,
            transform: collapsed ? `translate(0, ${dropY}) rotate(${rot} ${info.mx} ${info.my})` : "",
          });
          if (isKeystone) {
            ctx.shape(g, "text", {
              x: info.mx,
              y: info.my + 5 + dropY,
              "text-anchor": "middle",
              "font-size": 12,
              "font-weight": 800,
              fill: "#ffffff",
            }, "KEY");
          }
        } else {
          ctx.shape(g, "polygon", {
            points: info.pts,
            fill: "var(--civ-svg-panel)",
            stroke: isKeystone ? "var(--civ-svg-amber)" : "var(--civ-svg-slate)",
            "stroke-width": 2.2,
            "stroke-dasharray": "5 4",
          });
          ctx.shape(g, "text", {
            x: info.mx,
            y: info.my + 6,
            "text-anchor": "middle",
            "font-size": 16,
            "font-weight": 800,
            fill: isKeystone ? "var(--civ-svg-amber)" : "var(--civ-svg-ink)",
          }, "+");
        }
      }

      if (!centeringUp && allIn) {
        const rm = (rIn + rOut) / 2;
        thrustPath.setAttribute("d", `M ${cx - rm} ${cy} A ${rm} ${rm} 0 0 1 ${cx + rm} ${cy}`);
        thrustPath.setAttribute("display", "inline");
      } else {
        thrustPath.setAttribute("display", "none");
      }

      const count = placed.filter(Boolean).length;
      addReadout(ctx, [
        ["Stones Placed", `${count} / ${N}`],
        ["Keystone", placed[3] ? "Seated" : "MISSING", placed[3] ? "var(--civ-svg-green)" : "var(--civ-svg-coral)"],
        ["Centering", centeringUp ? "Supporting" : "Dropped"],
        ["Arch State", collapsed ? "COLLAPSED" : !centeringUp && allIn ? "LOCKED!" : "Building"],
      ]);

      if (collapsed) ctx.status("💥 Collapsed! Without the keystone & full ring, stones fall.", "danger");
      else if (!centeringUp && allIn) ctx.status("🌉 Pure Compression! The keystone locks the arch!", "good");
      else if (allIn) ctx.status("✨ All stones ready! Tap 'Drop Centering' to test!", "good");
      else ctx.status("Tap the + gap to place the crown keystone!", "warn");
    }

    const dropBtn = ctx.btn("Drop Centering", () => {
      centeringUp = !centeringUp;
      if (!centeringUp) ctx.sfx[placed.every(Boolean) ? "win" : "boing"]();
      else ctx.sfx.pop();
      dropBtn.textContent = centeringUp ? "Drop Centering" : "Raise Centering";
      render();
    }, { primary: true });

    const resetBtn = ctx.btn("Place All Stones", () => {
      placed = new Array(N).fill(true);
      centeringUp = true;
      dropBtn.textContent = "Drop Centering";
      ctx.sfx.chime();
      render();
    });
    ctrlRow(ctx, [dropBtn, resetBtn]);
    render();
  }

  // 1.4: Dam Water Wall (3-6)
  function mountDamWaterWall(ctx) {
    const svg = ctx.svg("Stack stone wall blocks to hold back pond water", "0 0 640 400");
    ctx.stage.append(svg);

    let waterLv = 140; // px depth 40..210
    let blocks = 3; // 1..6 heavy concrete/stone blocks
    const groundY = 326;
    const wallX = 330;

    ctx.shape(svg, "rect", { x: 20, y: 20, width: 600, height: 360, rx: 16, fill: "var(--civ-svg-panel-alt)", stroke: "var(--civ-svg-panel-stroke)" });
    ctx.shape(svg, "rect", { x: 20, y: groundY, width: 600, height: 54, rx: 8, fill: "var(--civ-svg-soil)" });

    const waterRect = ctx.shape(svg, "rect", { x: 24, width: wallX - 24, fill: "var(--civ-svg-water)", opacity: 0.55 });
    const spillStream = ctx.shape(svg, "path", { fill: "none", stroke: "var(--civ-svg-water)", "stroke-width": 8, "stroke-linecap": "round" });
    const wallLayer = ctx.shape(svg, "g", {});
    const labelLayer = ctx.shape(svg, "g", { "pointer-events": "none" });

    // Tapping empty space above the wall adds a block
    const wallHit = svgBtn(ctx, svg, "Tap dam wall to add a stone block", () => {
      blocks = blocks >= 6 ? 1 : blocks + 1;
      ctx.sfx.pop();
      render();
    });
    ctx.shape(wallHit, "rect", { x: wallX - 10, y: 76, width: 120, height: groundY - 76, fill: "transparent" });

    const waterHandle = ctx.handle(svg, 150, groundY - waterLv, {
      color: "#0369a1",
      r: 13,
      hitR: 26,
      label: "↕",
      pulse: true,
      attrs: { "aria-label": "Drag pond water height" },
      onDrag: {
        onMove(_x, y) {
          waterLv = clamp(groundY - y, 40, 210);
          render();
        },
      },
    });

    function render() {
      const wy = groundY - waterLv;
      waterRect.setAttribute("y", wy);
      waterRect.setAttribute("height", waterLv);

      const wallH = blocks * 36;
      const wallW = 60 + blocks * 10;
      const overtop = waterLv > wallH - 4;
      const pushForce = Math.pow(waterLv / 50, 2);
      const wallWeight = blocks * 3.8;
      const tipped = pushForce > wallWeight;
      const tipAngle = tipped ? clamp((pushForce - wallWeight) * 4.5, 4, 22) : 0;

      wallLayer.replaceChildren();
      wallLayer.setAttribute("transform", tipAngle ? `rotate(${tipAngle.toFixed(1)} ${wallX + wallW} ${groundY})` : "");
      for (let b = 0; b < blocks; b++) {
        const bw = wallW - b * 7;
        ctx.shape(wallLayer, "rect", {
          x: wallX,
          y: groundY - (b + 1) * 36,
          width: bw,
          height: 34,
          rx: 5,
          fill: tipped ? "#be123c" : "#64748b",
          stroke: "#0f172a",
          "stroke-width": 2.2,
        });
      }

      if (overtop || tipped) {
        spillStream.setAttribute("d", `M ${wallX} ${wy + 6} Q ${wallX + wallW + 25} ${wy - 4} ${wallX + wallW + 90} ${groundY - 4}`);
        spillStream.setAttribute("display", "inline");
      } else {
        spillStream.setAttribute("display", "none");
      }

      labelLayer.replaceChildren();
      drawArrow(ctx, labelLayer, wallX - 66, groundY - waterLv / 3, wallX - 6, groundY - waterLv / 3, "var(--civ-svg-blue)", { width: 5 });
      callout(ctx, labelLayer, 150, groundY - waterLv - 24, `Pond ${(waterLv / 25).toFixed(1)} m`, { fontSize: 12 });
      callout(ctx, labelLayer, wallX + wallW / 2, groundY - wallH - 20, `${blocks} Blocks`, { fontSize: 12 });

      moveHandle(waterHandle, 150, wy);

      const safe = !overtop && !tipped;
      addReadout(ctx, [
        ["Water Depth", `${(waterLv / 25).toFixed(1)} m`],
        ["Dam Wall", `${blocks} blocks (${(wallH / 25).toFixed(1)} m)`],
        ["Status", overtop ? "SPILLING OVER!" : tipped ? "TIPPING!" : "HOLDING FIRM", safe ? "var(--civ-svg-green)" : "var(--civ-svg-coral)"],
      ]);
      ctx.status(safe ? "🌊 Strong Dam Wall! Water stays safely inside the pond!" : "⚠️ Water wins! Stack more stone blocks or lower the pond!", safe ? "good" : "danger");
    }

    const addB = ctx.btn("+ Block", () => {
      if (blocks < 6) {
        blocks++;
        ctx.sfx.pop();
        render();
      }
    }, { primary: true });
    const remB = ctx.btn("− Block", () => {
      if (blocks > 1) {
        blocks--;
        ctx.sfx.whoosh();
        render();
      }
    });
    ctrlRow(ctx, [addB, remB]);
    render();
  }

  // 1.5: Mud vs Gravel Foundation (3-6)
  function mountMudGravelPad(ctx) {
    const svg = ctx.svg("Drive heavy dump truck over mud, gravel, and stone pad", "0 0 640 400");
    ctx.stage.append(svg);

    let padType = "mud"; // "mud" | "gravel" | "slab"
    let truckX = 180;
    const groundY = 266;

    ctx.shape(svg, "rect", { x: 20, y: 20, width: 600, height: groundY - 20, rx: 16, fill: "var(--civ-svg-panel-alt)", stroke: "var(--civ-svg-panel-stroke)" });
    ctx.shape(svg, "rect", { x: 20, y: groundY, width: 600, height: 114, rx: 12, fill: "#6b3e16" });

    const padLayer = ctx.shape(svg, "g", {});
    const truckLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const labelLayer = ctx.shape(svg, "g", { "pointer-events": "none" });

    const zoneHit = svgBtn(ctx, svg, "Tap road surface to switch Mud, Gravel, or Concrete Slab", () => {
      const order = ["mud", "gravel", "slab"];
      padType = order[(order.indexOf(padType) + 1) % order.length];
      padChips.setValue(padType);
      ctx.sfx.pop();
      render();
    });
    ctx.shape(zoneHit, "rect", { x: 20, y: groundY - 12, width: 600, height: 126, fill: "transparent" });

    const truckHandle = ctx.handle(svg, truckX, groundY - 46, {
      color: "#d97706",
      r: 13,
      hitR: 26,
      label: "↔",
      pulse: true,
      attrs: { "aria-label": "Drag dump truck across the ground" },
      onDrag: {
        onMove(x) {
          truckX = clamp(x, 120, 520);
          render();
        },
      },
    });

    function render() {
      const sinkMap = { mud: 26, gravel: 6, slab: 0 };
      const sink = sinkMap[padType];

      padLayer.replaceChildren();
      if (padType === "gravel") {
        ctx.shape(padLayer, "rect", { x: 40, y: groundY - 6, width: 560, height: 28, rx: 8, fill: "#94a3b8", stroke: "#334155", "stroke-width": 2 });
        for (let i = 0; i < 34; i++) {
          ctx.shape(padLayer, "circle", { cx: 60 + ((i * 31) % 520), cy: groundY + 2 + ((i * 13) % 14), r: 5, fill: i % 2 ? "#475569" : "#cbd5e1" });
        }
      } else if (padType === "slab") {
        ctx.shape(padLayer, "rect", { x: 40, y: groundY - 10, width: 560, height: 24, rx: 6, fill: "var(--civ-svg-concrete)", stroke: "var(--civ-svg-concrete-stroke)", "stroke-width": 2.5 });
      } else {
        for (let i = 0; i < 16; i++) {
          ctx.shape(padLayer, "ellipse", { cx: 60 + ((i * 41) % 520), cy: groundY + 18 + ((i * 19) % 56), rx: 14, ry: 5, fill: "#451a03", opacity: 0.7 });
        }
      }

      truckLayer.replaceChildren();
      const ty = groundY + sink;
      ctx.shape(truckLayer, "rect", { x: truckX - 58, y: ty - 52, width: 76, height: 34, rx: 6, fill: "#d97706", stroke: "#0f172a", "stroke-width": 2.2 });
      ctx.shape(truckLayer, "rect", { x: truckX + 18, y: ty - 42, width: 34, height: 24, rx: 5, fill: "#0284c7", stroke: "#0f172a", "stroke-width": 2.2 });
      ctx.shape(truckLayer, "rect", { x: truckX + 26, y: ty - 37, width: 18, height: 11, rx: 2, fill: "#fef3c7" });
      ctx.shape(truckLayer, "circle", { cx: truckX - 34, cy: ty - 12, r: 12, fill: "#1e293b", stroke: "#cbd5e1", "stroke-width": 2 });
      ctx.shape(truckLayer, "circle", { cx: truckX + 34, cy: ty - 12, r: 12, fill: "#1e293b", stroke: "#cbd5e1", "stroke-width": 2 });

      // Load spread cones under wheels
      for (const wx of [truckX - 34, truckX + 34]) {
        const spread = padType === "mud" ? 12 : padType === "gravel" ? 36 : 56;
        ctx.shape(truckLayer, "polygon", {
          points: `${wx - 6},${ty} ${wx + 6},${ty} ${wx + spread},${groundY + 62} ${wx - spread},${groundY + 62}`,
          fill: padType === "mud" ? "#fb7185" : "#34d399",
          opacity: 0.35,
        });
      }

      labelLayer.replaceChildren();
      callout(ctx, labelLayer, truckX, ty - 74, padType === "mud" ? "Squishy Mud!" : padType === "gravel" ? "Gravel Spreads Weight" : "Solid Concrete", { fontSize: 12 });
      moveHandle(truckHandle, truckX, ty - 34);

      addReadout(ctx, [
        ["Ground Layer", padType === "mud" ? "Soft Mud" : padType === "gravel" ? "Packed Gravel" : "Concrete Pad"],
        ["Truck Pos", `${((truckX - 120) / 40).toFixed(1)} m`],
        ["Wheel Sinkage", `${sink} cm`, sink > 10 ? "var(--civ-svg-coral)" : "var(--civ-svg-green)"],
        ["Load Spread", padType === "mud" ? "Tiny (1×)" : padType === "gravel" ? "Wide (3×)" : "Super Wide (5×)"],
      ]);
      ctx.status(sink > 10 ? "🚚 Stuck in squishy mud! Tap Gravel or Concrete to spread wheel weight!" : "🚚 Rolling smoothly! Gravel stones spread heavy wheels wide!", sink > 10 ? "warn" : "good");
    }

    const padChips = ctx.chipGroup(
      [
        { value: "mud", label: "Mud" },
        { value: "gravel", label: "Gravel" },
        { value: "slab", label: "Concrete" },
      ],
      "mud",
      (v) => {
        padType = v;
        render();
      },
    );
    ctrlRow(ctx, [padChips]);
    render();
  }

  // 1.6: Beam Sag Play (3-6)
  function mountBeamSagPlay(ctx) {
    const svg = ctx.svg("Walk baby elephant across thin vs thick bridge beams", "0 0 640 400");
    ctx.stage.append(svg);

    const BEAMS = {
      twig: { name: "Thin Twig", h: 12, sagMax: 68, fill: "#b45309" },
      log: { name: "Thick Log", h: 28, sagMax: 22, fill: "#78350f" },
      steel: { name: "Twin Steel", h: 36, sagMax: 7, fill: "#0369a1" },
    };
    let beamKey = "twig";
    let eleX = 320; // 120 .. 520

    ctx.shape(svg, "rect", { x: 20, y: 20, width: 600, height: 360, rx: 16, fill: "var(--civ-svg-panel-alt)", stroke: "var(--civ-svg-panel-stroke)" });
    ctx.shape(svg, "rect", { x: 20, y: 246, width: 90, height: 134, rx: 8, fill: "var(--civ-svg-slate)" });
    ctx.shape(svg, "rect", { x: 530, y: 246, width: 90, height: 134, rx: 8, fill: "var(--civ-svg-slate)" });

    const beamPath = ctx.shape(svg, "path", { stroke: "#0f172a", "stroke-width": 2.5 });
    const eleLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const labelLayer = ctx.shape(svg, "g", { "pointer-events": "none" });

    const beamHit = svgBtn(ctx, svg, "Tap bridge beam to upgrade from Twig to Thick Log or Steel", () => {
      const order = ["twig", "log", "steel"];
      beamKey = order[(order.indexOf(beamKey) + 1) % order.length];
      beamChips.setValue(beamKey);
      ctx.sfx.pop();
      render();
    });
    ctx.shape(beamHit, "rect", { x: 110, y: 215, width: 420, height: 100, fill: "transparent" });

    const eleHandle = ctx.handle(svg, eleX, 190, {
      color: "#6d28d9",
      r: 14,
      hitR: 26,
      label: "🐘",
      pulse: true,
      attrs: { "aria-label": "Drag baby elephant across the beam" },
      onDrag: {
        onMove(x) {
          eleX = clamp(x, 128, 512);
          render();
        },
      },
    });

    function render() {
      const b = BEAMS[beamKey];
      const t = (eleX - 100) / 440;
      const peakSag = b.sagMax * 4 * t * (1 - t);
      const ptsTop = [];
      const ptsBot = [];
      for (let i = 0; i <= 24; i++) {
        const u = i / 24;
        const x = 100 + u * 440;
        const shapeSag = peakSag * Math.sin(Math.PI * u);
        const y0 = 246 + shapeSag;
        ptsTop.push([x, y0]);
        ptsBot.push([x, y0 + b.h]);
      }
      const d =
        ptsTop.map((p, i) => `${i === 0 ? "M" : "L"} ${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(" ") +
        " " +
        ptsBot.reverse().map((p) => `L ${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(" ") +
        " Z";
      beamPath.setAttribute("d", d);
      beamPath.setAttribute("fill", b.fill);

      const ey = 246 + peakSag * Math.sin(Math.PI * t);
      eleLayer.replaceChildren();
      ctx.shape(eleLayer, "ellipse", { cx: eleX, cy: ey - 20, rx: 24, ry: 17, fill: "#64748b", stroke: "#0f172a", "stroke-width": 2 });
      ctx.shape(eleLayer, "circle", { cx: eleX + 20, cy: ey - 24, r: 12, fill: "#64748b", stroke: "#0f172a", "stroke-width": 2 });
      ctx.shape(eleLayer, "path", { d: `M ${eleX + 30} ${ey - 22} Q ${eleX + 40} ${ey - 12} ${eleX + 34} ${ey - 4}`, fill: "none", stroke: "#475569", "stroke-width": 5, "stroke-linecap": "round" });

      labelLayer.replaceChildren();
      callout(ctx, labelLayer, 320, 62, `${b.name} · Sag ${peakSag.toFixed(0)} mm`, { fontSize: 13 });
      moveHandle(eleHandle, eleX, ey - 20);

      addReadout(ctx, [
        ["Beam Choice", b.name],
        ["Elephant Pos", `${Math.round(t * 100)}% across`],
        ["Bridge Sag", `${peakSag.toFixed(0)} mm`, peakSag > 35 ? "var(--civ-svg-coral)" : "var(--civ-svg-green)"],
      ]);
      ctx.status(peakSag > 35 ? "🐘 Whoa, big sag! Tap beam or switch to Thick Log / Twin Steel!" : `✅ Steady crossing! ${b.name} barely bends!`, peakSag > 35 ? "warn" : "good");
    }

    const beamChips = ctx.chipGroup(
      [
        { value: "twig", label: "Thin Twig" },
        { value: "log", label: "Thick Log" },
        { value: "steel", label: "Twin Steel" },
      ],
      "twig",
      (v) => {
        beamKey = v;
        render();
      },
    );
    ctrlRow(ctx, [beamChips]);
    render();
  }

  // 1.7: Wind Brace X-Bars (3-6)
  function mountWindBraceXbars(ctx) {
    const svg = ctx.svg("Install X-braces on tall tower floors to resist wind gusts", "0 0 640 400");
    ctx.stage.append(svg);

    let braced = [true, false, false]; // floor 0 (bottom), 1 (mid), 2 (top)
    let windPush = 45; // 10 .. 90 km/h
    const baseY = 344, floorH = 82, xL = 260, w = 130;

    ctx.shape(svg, "rect", { x: 20, y: 20, width: 600, height: 360, rx: 16, fill: "var(--civ-svg-panel-alt)", stroke: "var(--civ-svg-panel-stroke)" });
    ctx.shape(svg, "rect", { x: 180, y: baseY, width: 290, height: 22, rx: 5, fill: "var(--civ-svg-slate)" });

    const towerLayer = ctx.shape(svg, "g", {});
    const windLayer = ctx.shape(svg, "g", { "pointer-events": "none" });

    const windHandle = ctx.handle(svg, 95, 160, {
      color: "#0369a1",
      r: 13,
      hitR: 26,
      label: "💨",
      pulse: true,
      attrs: { "aria-label": "Drag wind gust speed right or left" },
      onDrag: {
        onMove(x) {
          windPush = Math.round(clamp((x - 45) * 0.8, 10, 95));
          render();
        },
      },
    });

    function render() {
      towerLayer.replaceChildren();
      windLayer.replaceChildren();

      let curX = xL;
      for (let f = 0; f < 3; f++) {
        const yBot = baseY - f * floorH;
        const yTop = yBot - floorH;
        const sway = braced[f] ? 2 * (windPush / 90) : 34 * (windPush / 90);
        const nextX = curX + sway;

        const g = svgBtn(ctx, towerLayer, `Toggle X-brace on floor ${f + 1}`, () => {
          braced[f] = !braced[f];
          ctx.sfx[braced[f] ? "chime" : "pop"]();
          render();
        });
        ctx.shape(g, "polygon", {
          points: `${curX},${yBot} ${curX + w},${yBot} ${nextX + w},${yTop} ${nextX},${yTop}`,
          fill: braced[f] ? "var(--civ-svg-green-soft)" : "var(--civ-svg-coral-soft)",
        });
        ctx.shape(g, "line", { x1: curX, y1: yBot, x2: nextX, y2: yTop, stroke: "var(--civ-svg-ink)", "stroke-width": 6 });
        ctx.shape(g, "line", { x1: curX + w, y1: yBot, x2: nextX + w, y2: yTop, stroke: "var(--civ-svg-ink)", "stroke-width": 6 });
        ctx.shape(g, "line", { x1: nextX - 6, y1: yTop, x2: nextX + w + 6, y2: yTop, stroke: "var(--civ-svg-blue)", "stroke-width": 8, "stroke-linecap": "round" });

        if (braced[f]) {
          ctx.shape(g, "line", { x1: curX, y1: yBot, x2: nextX + w, y2: yTop, stroke: "var(--civ-svg-green)", "stroke-width": 5 });
          ctx.shape(g, "line", { x1: curX + w, y1: yBot, x2: nextX, y2: yTop, stroke: "var(--civ-svg-green)", "stroke-width": 5 });
        } else {
          ctx.shape(g, "line", { x1: curX + 8, y1: yBot - 8, x2: nextX + w - 8, y2: yTop + 8, stroke: "var(--civ-svg-coral)", "stroke-width": 2.5, "stroke-dasharray": "5 5" });
          callout(ctx, windLayer, (curX + nextX + w) / 2, (yBot + yTop) / 2, "+ X-Bar", { fontSize: 11.5, color: "var(--civ-svg-coral)" });
        }
        curX = nextX;
      }

      const wx = 45 + windPush / 0.8;
      for (const wy of [125, 165, 205]) {
        drawArrow(ctx, windLayer, wx, wy, wx + 66, wy, "var(--civ-svg-blue)", { width: 4 });
      }
      callout(ctx, windLayer, wx + 32, 92, `Wind ${windPush} km/h`, { fontSize: 12 });
      moveHandle(windHandle, wx, 165);

      const bracedCount = braced.filter(Boolean).length;
      const topSway = curX - xL;
      addReadout(ctx, [
        ["X-Braced Floors", `${bracedCount} / 3`, bracedCount === 3 ? "var(--civ-svg-green)" : "var(--civ-svg-coral)"],
        ["Wind Gust", `${windPush} km/h`],
        ["Roof Sway", `${topSway.toFixed(0)} cm`, topSway > 18 ? "var(--civ-svg-coral)" : "var(--civ-svg-green)"],
      ]);
      ctx.status(bracedCount === 3 ? "🏗️ Rock solid! X-bars carry wind push straight down to the ground!" : "💨 Tower leaning! Tap unbraced floors to snap X-bars in!", bracedCount === 3 ? "good" : "warn");
    }

    const braceAll = ctx.btn("Brace All Floors", () => {
      braced = [true, true, true];
      ctx.sfx.win();
      render();
    }, { primary: true });
    const unbraceBtn = ctx.btn("Clear Top X-Bars", () => {
      braced = [true, false, false];
      ctx.sfx.pop();
      render();
    });
    ctrlRow(ctx, [braceAll, unbraceBtn]);
    render();
  }

  // 1.8: Floodgate Channels (3-6)
  function mountFloodgateChannels(ctx) {
    const svg = ctx.svg("Raise and lower two floodgates to split river flow safely", "0 0 640 400");
    ctx.stage.append(svg);

    let gateTop = 0.25; // 0..1 open fraction -> Town Canal
    let gateBot = 0.75; // 0..1 open fraction -> Meadow Pond
    let inflow = 100; // L/s

    ctx.shape(svg, "rect", { x: 20, y: 20, width: 600, height: 360, rx: 16, fill: "var(--civ-svg-panel-alt)", stroke: "var(--civ-svg-panel-stroke)" });
    // River channel left -> fork right
    ctx.shape(svg, "path", { d: "M 40 165 H 235 L 330 100 H 590 V 150 H 350 L 250 200 L 350 250 H 590 V 300 H 330 L 235 235 H 40 Z", fill: "#1e293b", stroke: "var(--civ-svg-panel-stroke)", "stroke-width": 2 });

    const waterLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const gateLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const labelLayer = ctx.shape(svg, "g", { "pointer-events": "none" });

    const topHandle = ctx.handle(svg, 330, 125, {
      color: "#0369a1",
      r: 12,
      hitR: 25,
      label: "G1",
      pulse: true,
      attrs: { "aria-label": "Drag Town Canal floodgate up or down" },
      onDrag: {
        onMove(_x, y) {
          gateTop = clamp((150 - y) / 50, 0.05, 1.0);
          render();
        },
      },
    });
    const botHandle = ctx.handle(svg, 330, 275, {
      color: "#0f6e56",
      r: 12,
      hitR: 25,
      label: "G2",
      attrs: { "aria-label": "Drag Meadow Pond floodgate up or down" },
      onDrag: {
        onMove(_x, y) {
          gateBot = clamp((300 - y) / 50, 0.05, 1.0);
          render();
        },
      },
    });

    function render() {
      const sumG = Math.max(0.1, gateTop + gateBot);
      const qTown = inflow * (gateTop / sumG);
      const qMeadow = inflow * (gateBot / sumG);
      const townFlood = qTown > 62;
      const meadowFlood = qMeadow > 62;

      waterLayer.replaceChildren();
      // Main river flow
      ctx.shape(waterLayer, "rect", { x: 42, y: 170, width: 196, height: 60, fill: "#0284c7", opacity: 0.78 });
      // Top branch
      const tThick = clamp((qTown / 80) * 44, 6, 48);
      ctx.shape(waterLayer, "rect", { x: 332, y: 125 - tThick / 2, width: 256, height: tThick, fill: townFlood ? "#ef4444" : "#38bdf8", opacity: 0.88 });
      // Bottom branch
      const bThick = clamp((qMeadow / 80) * 44, 6, 48);
      ctx.shape(waterLayer, "rect", { x: 332, y: 275 - bThick / 2, width: 256, height: bThick, fill: meadowFlood ? "#ef4444" : "#34d399", opacity: 0.88 });

      gateLayer.replaceChildren();
      const gy1 = 150 - gateTop * 50;
      const gy2 = 300 - gateBot * 50;
      ctx.shape(gateLayer, "rect", { x: 316, y: gy1 - 36, width: 28, height: 38, rx: 4, fill: "#d97706", stroke: "#0f172a", "stroke-width": 2 });
      ctx.shape(gateLayer, "rect", { x: 316, y: gy2 - 36, width: 28, height: 38, rx: 4, fill: "#d97706", stroke: "#0f172a", "stroke-width": 2 });

      labelLayer.replaceChildren();
      callout(ctx, labelLayer, 480, 68, `Town Canal: ${qTown.toFixed(0)} L/s (max 62)`, { fontSize: 12, color: townFlood ? "var(--civ-svg-coral)" : "var(--civ-svg-blue)" });
      callout(ctx, labelLayer, 480, 342, `Meadow Pond: ${qMeadow.toFixed(0)} L/s (max 62)`, { fontSize: 12, color: meadowFlood ? "var(--civ-svg-coral)" : "var(--civ-svg-green)" });

      moveHandle(topHandle, 330, gy1);
      moveHandle(botHandle, 330, gy2);

      const safe = !townFlood && !meadowFlood;
      addReadout(ctx, [
        ["River Inflow", `${inflow} L/s`],
        ["Town Canal", `${qTown.toFixed(0)} L/s`, townFlood ? "var(--civ-svg-coral)" : "var(--civ-svg-blue)"],
        ["Meadow Pond", `${qMeadow.toFixed(0)} L/s`, meadowFlood ? "var(--civ-svg-coral)" : "var(--civ-svg-green)"],
      ]);
      ctx.status(safe ? "🌊 Balanced Channels! Both Town & Meadow stay within safe banks!" : "⚠️ Overflowing bank! Adjust gates G1 and G2 to share the river!", safe ? "good" : "danger");
    }

    const stormBtn = ctx.btn("Rain Storm (120 L/s)", () => {
      inflow = inflow === 100 ? 120 : 100;
      stormBtn.textContent = inflow === 120 ? "Calm River (100 L/s)" : "Rain Storm (120 L/s)";
      ctx.sfx.whoosh();
      render();
    });
    const balanceBtn = ctx.btn("Balance 50/50", () => {
      gateTop = 0.6;
      gateBot = 0.6;
      ctx.sfx.chime();
      render();
    }, { primary: true });
    ctrlRow(ctx, [balanceBtn, stormBtn]);
    render();
  }

  const unit1Chapters = [
    {
      id: "soil-foundations",
      tier: "3-6",
      icon: "🏛️",
      title: "Soil & Foundations",
      prompt: "Stack tower floors, switch ground type, and drag the concrete footing pad wider!",
      speech: {
        en: "Stack tower blocks and widen the footing pad so your building does not sink in the mud!",
        fr: "Empile les étages et élargis la semelle pour que l’immeuble ne s’enfonce pas dans la boue !",
        zh: "堆叠楼层，加宽混凝土基础底板，看看怎样才不会陷进泥土里！",
        yue: "疊高樓層，拉闊混凝土基礎底板，睇下點樣先唔會沉落泥土度！",
      },
      biggerIdea: {
        summary: "Spreading a heavy building's weight F over a wider footing area A lowers soil bearing pressure q = F/A until the ground can safely support it.",
        formula: "q = F / A ≤ q_allow",
        note: "Soft mud holds ~40 kPa, firm sand holds ~120 kPa, and solid bedrock holds ~400 kPa.",
      },
      mount: (ctx) => mountSoilFoundations(wrapCtx(ctx)),
    },
    {
      id: "triangle-truss-play",
      tier: "3-6",
      icon: "🔺",
      title: "Triangle Truss Bridge",
      prompt: "Tap the wobbly square bridge bays to snap diagonal sticks into rigid triangles!",
      speech: {
        en: "Snap diagonal sticks into the bridge squares to turn them into strong triangles!",
        fr: "Ajoute des bâtons en diagonale pour transformer les carrés mous en triangles solides !",
        zh: "把斜杆卡进方形桥框里变成三角形，看看推力怎样也压不倒它！",
        yue: "將斜撐卡入方形橋框變做三角形，點推都唔會塌！",
      },
      biggerIdea: {
        summary: "A rectangle with pinned corners can lean flat into a parallelogram! Adding one diagonal stick splits it into two rigid triangles that cannot change shape.",
        formula: "Triangle sides fixed ⇒ angles locked",
        note: "Real truss bridges use rows of triangles to carry heavy trains and trucks across rivers.",
      },
      mount: (ctx) => mountTriangleTrussPlay(wrapCtx(ctx)),
    },
    {
      id: "arch-keystone",
      tier: "3-6",
      icon: "🌉",
      title: "Stone Arch & Keystone",
      prompt: "Tap stone slots to build the arch, then drop the wooden centering!",
      speech: {
        en: "Place every stone wedge and the top keystone, then drop the wooden support!",
        fr: "Place toutes les pierres et la clé de voûte, puis retire l’échafaudage en bois !",
        zh: "把拱石和顶部的拱心石放好，然后撤掉木支撑架看看拱桥稳不稳！",
        yue: "放好啲拱石同頂部拱心石，然後拆走木架睇下條拱橋穩唔穩陣！",
      },
      biggerIdea: {
        summary: "A stone arch converts downward gravity into pure compression pushing outward along the curve from stone to stone into the abutments. Removing the crown keystone breaks the thrust line.",
        formula: "Compression Thrust Line inside middle third → Self-Locking Arch",
        note: "Roman stone bridges stood for 2,000 years with zero mortar because wedge geometry locks under gravity.",
      },
      mount: (ctx) => mountArchKeystone(wrapCtx(ctx)),
    },
    {
      id: "dam-water-wall",
      tier: "3-6",
      icon: "🌊",
      title: "Dam Water Wall",
      prompt: "Drag the pond water higher and stack heavy blocks so the dam wall holds firm!",
      speech: {
        en: "Stack heavy stone blocks to build a dam tall and thick enough to hold back the pond!",
        fr: "Empile des blocs lourds pour construire un barrage assez haut et épais pour retenir l’eau !",
        zh: "堆起厚实的大坝石块，拦住越涨越高的池塘水！",
        yue: "疊高厚實石塊做大壩，擋住越升越高嘅池塘水！",
      },
      biggerIdea: {
        summary: "Deep water pushes harder near the bottom than at the top! Building a dam wall wide at its base keeps its heavy center of weight anchored against tipping.",
        formula: "F_water ∝ H²   (needs heavy, wide base)",
        note: "Gravity dams rely on sheer stone and concrete weight to stay planted on valley rock.",
      },
      mount: (ctx) => mountDamWaterWall(wrapCtx(ctx)),
    },
    {
      id: "mud-gravel-pad",
      tier: "3-6",
      icon: "🚚",
      title: "Mud vs Gravel Pad",
      prompt: "Drive the heavy dump truck over squishy mud, packed gravel, and solid concrete!",
      speech: {
        en: "Roll the dump truck across mud and gravel to see how stones spread heavy wheels!",
        fr: "Fais rouler le camion sur la boue puis sur le gravier pour répartir le poids des roues !",
        zh: "开着大卡车压过泥地、碎石垫层和混凝土板，看看轮胎怎样不再陷进去！",
        yue: "開大貨車行過泥地、碎石墊層同混凝土板，睇下點解碎石唔會陷軚！",
      },
      biggerIdea: {
        summary: "Narrow tires sink deep into soft mud because all the truck's weight squeezes a tiny spot. A gravel bed interlocks stones into a wide cone that shares the load!",
        formula: "Gravel cone spreads wheel load P over wide soil area A",
        note: "Highway builders always lay crushed stone sub-bases under asphalt and train tracks.",
      },
      mount: (ctx) => mountMudGravelPad(wrapCtx(ctx)),
    },
    {
      id: "beam-sag-play",
      tier: "3-6",
      icon: "🐘",
      title: "Beam Sag Test",
      prompt: "Walk the baby elephant across the bridge and switch from twig to thick log or steel!",
      speech: {
        en: "Walk the elephant across the bridge and swap a bendy twig for a thick log or steel beam!",
        fr: "Fais traverser l’éléphanteau et remplace la brindille souple par une grosse poutre !",
        zh: "让小象走过桥梁，对比细树枝、粗木梁和钢梁的弯曲下垂幅度！",
        yue: "俾小象行過條橋，對比細樹枝、粗木樑同鋼樑嘅彎曲程度！",
      },
      biggerIdea: {
        summary: "A thin plank bends dramatically in the middle when you stand on it! Making a beam taller and stiffer stops the sag even under a baby elephant.",
        formula: "Stiffness ∝ E · (b h³ / 12)",
        note: "Doubling beam thickness makes it eight times stiffer against bending!",
      },
      mount: (ctx) => mountBeamSagPlay(wrapCtx(ctx)),
    },
    {
      id: "wind-brace-xbars",
      tier: "3-6",
      icon: "💨",
      title: "Wind Brace X-Bars",
      prompt: "Tap each tower floor to clip crisp X-bars in place before blasting wind gusts!",
      speech: {
        en: "Clip crisscross X-bars onto every floor so fierce wind gusts cannot lean the tower!",
        fr: "Fixe des croix de contreventement à chaque étage pour résister aux rafales de vent !",
        zh: "给塔楼每层装上交叉斜撑，这样大风吹来时大楼就不会歪斜！",
        yue: "幫塔樓每層裝上交叉斜撐，大風吹埋嚟都唔會吹歪！",
      },
      biggerIdea: {
        summary: "Tall towers catch strong winds high in the sky. Crisscross X-bars act like tight ropes and struts that carry sideways wind push safely down into the ground.",
        formula: "X-bracing pairs tension + compression diagonals",
        note: "Look at steel skyscrapers and radio masts—their giant X-frames are wind muscles!",
      },
      mount: (ctx) => mountWindBraceXbars(wrapCtx(ctx)),
    },
    {
      id: "floodgate-channels",
      tier: "3-6",
      icon: "🚧",
      title: "Floodgate Channels",
      prompt: "Slide gates G1 and G2 up and down to share river water without flooding either bank!",
      speech: {
        en: "Lift and lower the two river gates to split water safely between Town Canal and Meadow Pond!",
        fr: "Ouvre et ferme les deux vannes pour partager la rivière sans inonder les berges !",
        zh: "上下拖动两道水闸，把河水安全分流到城镇运河和草地池塘！",
        yue: "上下拉動兩道水閘，將河水安全分流去運河同池塘唔好氾濫！",
      },
      biggerIdea: {
        summary: "All the river water arriving at a fork has to go somewhere! Opening one gate sends more water down that branch while easing pressure on the other.",
        formula: "Q_total = Q_town + Q_meadow",
        note: "Civil engineers run adjustable floodgates during heavy rainstorms to protect whole towns.",
      },
      mount: (ctx) => mountFloodgateChannels(wrapCtx(ctx)),
    },
  ];

  window.BabyCivilUnit1Chapters = unit1Chapters;

  const units = [
    {
      id: "u1-foundation-blocks",
      level: "3-6",
      course: "Blocks, Bridges & Water",
      title: "Unit 1 · Foundations, Arches & Floodgates",
      shortTitle: "Unit 1 · Play",
      icon: "🏛️",
      script: "units/u1-foundation-blocks.js",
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
      id: "u2-forces-bridges-flow",
      level: "7-12",
      course: "Forces, Trusses & Spillways",
      title: "Unit 2 · Tension, Trusses, Rebar & Dampers",
      shortTitle: "Unit 2 · Bridges",
      icon: "🏗️",
      script: "units/u2-forces-bridges-flow.js",
      chapters: [
        { id: "tension-compression-members", tier: "7-12", title: "Tension vs Compression Members", icon: "↔️", prompt: "Drag the crane load node to see orange Tension ties and blue Compression struts!", formula: "ΣFx = 0,  ΣFy = 0" },
        { id: "truss-bridge", tier: "7-12", title: "Truss Bridge Bracing", icon: "🏗️", prompt: "Tap bridge bays to switch Warren or Pratt diagonals, then drive the heavy truck across!", formula: "m ≥ 2j − 3" },
        { id: "beam-bending", tier: "7-12", title: "Beam Bending & I-Beam", icon: "📏", prompt: "Drag the downward load along the beam and switch cross-section shape!", formula: "δ = P a² b² / (3 E I L)" },
        { id: "suspension-parabola-arch", tier: "7-12", title: "Suspension Parabola vs Arch", icon: "🌉", prompt: "Drag mid-span sag/rise h and flip Cable Tension vs Arch Compression!", formula: "H = w L² / (8 h)" },
        { id: "soil-bearing-pads", tier: "7-12", title: "Soil Bearing Pressure Pads", icon: "🧱", prompt: "Drag pad width and column spacing to prevent overlapping 2:1 stress bulbs!", formula: "Δσ = P / ((B + z)(L + z))" },
        { id: "spillway-channel-flow", tier: "7-12", title: "Open-Channel Spillway Flow", icon: "🌊", prompt: "Drag the spillway gate opening and slope to spot subcritical vs hydraulic jumps!", formula: "E = y + v² / (2g),  Fr = v / √(gy)" },
        { id: "cantilever-counterweight", tier: "7-12", title: "Cantilever Overhang Counterweights", icon: "🏗️", prompt: "Drag the crane hook load outward and slide the concrete counterweight to balance!", formula: "W_c · d_c = W_L · d_L" },
        { id: "rebar-concrete", tier: "7-12", title: "Reinforced Concrete", icon: "🧱", prompt: "Drag the steel rebar into the true tension zone before applying the heavy load!", formula: "Simply-Supported: Tension Bottom | Cantilever: Tension Top" },
        { id: "pendulum-building-damper", tier: "7-12", title: "Tuned Pendulum Damper", icon: "🕰️", prompt: "Drag the rooftop pendulum length L to tune its swing period to the shaking tower!", formula: "T = 2π √(L / g)" },
      ],
    },
    {
      id: "u3-statics-hydraulics-traffic",
      level: "hs",
      course: "Statics, Hydraulics & Traffic",
      title: "Unit 3 · Joints, Moments, Darcy & Culverts",
      shortTitle: "Unit 3 · HS Civil",
      icon: "📐",
      script: "units/u3-statics-hydraulics-traffic.js",
      chapters: [
        { id: "method-of-joints-truss", tier: "hs", title: "Method of Joints Truss Solver", icon: "📐", prompt: "Drag roof apex load and tap truss joints to solve axial bar forces!", formula: "ΣF_x = 0,  ΣF_y = 0 at each pin" },
        { id: "shear-moment-diagrams", tier: "hs", title: "Shear V(x) & Moment M(x)", icon: "📊", prompt: "Drag load position and magnitude to trace exact beam shear V(x) and moment M(x)!", formula: "V(x) = dM/dx,  w(x) = −dV/dx" },
        { id: "centroid-moment-inertia", tier: "hs", title: "Centroid & I-Beam I_xx", icon: "🔩", prompt: "Drag flange width and web height to maximize I_xx via the parallel-axis theorem!", formula: "I_xx = Σ(b h³/12 + A d²)" },
        { id: "dam-hydrostatics", tier: "hs", title: "Dams & Water Pressure", icon: "🌊", prompt: "Drag reservoir water height & concrete dam toe width to test overturning & sliding!", formula: "F_H = ½ ρ g H²,  SF_over ≥ 1.5" },
        { id: "darcy-seepage-flow", tier: "hs", title: "Darcy Groundwater Seepage", icon: "💧", prompt: "Drag upstream and downstream water heads across Clay, Sand, or Gravel aquifers!", formula: "q = −K (dh / dL)" },
        { id: "water-tower", tier: "hs", title: "Water Tower & HGL", icon: "🗼", prompt: "Drag the water tank higher and tap house valves to trace the Hydraulic Grade Line!", formula: "H = z + P/(ρg),  h_f = f(L/D)(v²/2g)" },
        { id: "manning-culvert-sizing", tier: "hs", title: "Manning Open-Channel Culvert", icon: "🚇", prompt: "Drag culvert diameter and channel slope to keep storm flow below crown height!", formula: "Q = (1/n) A R_h^{2/3} S^{1/2}" },
        { id: "traffic-banking", tier: "hs", title: "Banked Curves & Traffic", icon: "🚗", prompt: "Drag road bank angle θ for highway speed, and toggle Ramp Metering on the ring road!", formula: "tan(θ) = v² / (g R),  w = Δq / Δk" },
        { id: "rankine-retaining-wall", tier: "hs", title: "Rankine Retaining Wall", icon: "🧱", prompt: "Drag wall backfill slope and friction angle φ to compute active earth thrust P_a!", formula: "K_a = tan²(45° − φ/2),  P_a = ½ γ H² K_a" },
      ],
    },
    {
      id: "u4-indeterminate-geotech-hydrology",
      level: "ug",
      course: "Structural Analysis, Geotech & Hydrology",
      title: "Unit 4 · Continuous Beams, Whitney, Terzaghi & IDF",
      shortTitle: "Unit 4 · UG Core",
      icon: "🎓",
      script: "units/u4-indeterminate-geotech-hydrology.js",
      chapters: [
        { id: "continuous-beam-3moment", tier: "ug", title: "Continuous Beam (3-Moment)", icon: "〰️", prompt: "Drag middle support pier B and span load to solve the indeterminate 3-moment equation!", formula: "M_A L₁ + 2M_B(L₁+L₂) + M_C L₂ = −6(A₁a₁/L₁ + A₂b₂/L₂)" },
        { id: "influence-lines-truck", tier: "ug", title: "Moving-Truck Influence Lines", icon: "🚛", prompt: "Drive the two-axle design truck across the girder to map peak reaction and moment!", formula: "M_C = Σ P_i · η_M(x_i)" },
        { id: "whitney-stress-block", tier: "ug", title: "RC Whitney Stress Block M_n", icon: "🧱", prompt: "Drag steel rebar area A_s and depth d to check under-reinforced ductility & φM_n!", formula: "a = A_s f_y / (0.85 f'_c b),  M_n = A_s f_y (d − a/2)" },
        { id: "steel-ltb-plastic-hinge", tier: "ug", title: "Steel LTB & Plastic Hinge Z_x", icon: "🔩", prompt: "Drag unbraced span L_b to move between Plastic M_p, Inelastic LTB, and Elastic Buckling!", formula: "M_p = F_y Z_x,  M_cr ∝ (π/L_b)√(EI_y GJ + …)" },
        { id: "terzaghi-consolidation", tier: "ug", title: "Terzaghi 1D Consolidation", icon: "⏳", prompt: "Drag surcharge load and step time t to watch clay pore pressure drain into settlement!", formula: "∂u/∂t = c_v ∂²u/∂z²,  T_v = c_v t / H_dr²" },
        { id: "bishop-slope-stability", tier: "ug", title: "Bishop Slip-Circle Stability", icon: "⛰️", prompt: "Drag slip-circle center (x_c, y_c) to search for the critical minimum Factor of Safety!", formula: "FS = Σ [c'b + (W − ub)tanφ'] / [m_α Σ W sinα]" },
        { id: "hardy-cross-pipe-loop", tier: "ug", title: "Hardy-Cross Pipe Network", icon: "🚰", prompt: "Step Hardy-Cross ΔQ iterations and adjust demand draw until loop head loss closes to zero!", formula: "ΔQ = −Σ K Q|Q| / (2 Σ K|Q|)" },
        { id: "urban-idf-runoff", tier: "ug", title: "Urban Storm IDF & Rational Q", icon: "🌧️", prompt: "Drag watershed impervious cover % and storm duration t_c on the IDF curve to size runoff!", formula: "Q_peak = C · i(t_c, T) · A" },
        { id: "prestressed-camber-tendon", tier: "ug", title: "Prestressed Camber Tendon", icon: "🏹", prompt: "Drag tendon eccentricity e and jacking force P to cancel dead-load sag!", formula: "σ = P/A ± P e y / I ∓ M y / I" },
      ],
    },
    {
      id: "u5-seismic-fem-trafficwaves",
      level: "ms",
      course: "Dynamics, FEM & Computational Hydraulics",
      title: "Unit 5 · Seismic, Pushover, FEM & LWR Waves",
      shortTitle: "Unit 5 · MS Core",
      icon: "⚙️",
      script: "units/u5-seismic-fem-trafficwaves.js",
      chapters: [
        { id: "seismic-isolation", tier: "ms", title: "Seismic Isolation & TMD", icon: "🌋", prompt: "Trigger an earthquake and toggle Base Isolation + Rooftop TMD to protect the 5-story tower!", formula: "M x'' + C x' + K x = −M · 1 · ü_g(t)" },
        { id: "pushover-plastic-hinge", tier: "ms", title: "Pushover Plastic Hinge Curve", icon: "📈", prompt: "Drag roof pushover drift Δ_roof to form yielding plastic hinges and trace base shear V_b!", formula: "V_b(Δ) bilinear capacity vs demand spectrum" },
        { id: "soil-liquefaction", tier: "ms", title: "Soil Liquefaction (Canvas)", icon: "💧", prompt: "Trigger seismic shaking cycles to watch pore-pressure contours spike on the live canvas!", formula: "σ' = σ − u,  r_u = Δu / σ'_v0 → 1" },
        { id: "cable-stayed-sag", tier: "ms", title: "Cable-Stayed Ernst Sag E_eq", icon: "🌉", prompt: "Drag stay cable tension σ and span length L to see sag shrink Ernst equivalent modulus!", formula: "E_eq = E / (1 + (γ² L² E)/(12 σ³))" },
        { id: "composite-shear-studs", tier: "ms", title: "Composite Steel-Concrete Studs", icon: "🔩", prompt: "Drag shear stud count N_s along the beam to switch from slippy non-composite to full composite!", formula: "I_comp ≫ I_steel + I_slab" },
        { id: "structural-fem", tier: "ms", title: "Structural FEM & M(x)", icon: "📐", prompt: "Drag the girder load and switch support pins (Fixed / Pin / Roller) to solve [K]u = f!", formula: "[K] u = f,  M(x) = E I v''(x)" },
        { id: "saint-venant-flood-routing", tier: "ms", title: "Unsteady Saint-Venant Flood", icon: "🌊", prompt: "Launch an upstream hydrograph pulse and watch flood wave attenuation downstream!", formula: "∂A/∂t + ∂Q/∂x = 0,  ∂Q/∂t + ∂(Q²/A)/∂x + gA(∂y/∂x − S₀ + S_f) = 0" },
        { id: "greenshields-lwr-waves", tier: "ms", title: "Greenshields & LWR Waves (Canvas)", icon: "🚦", prompt: "Drag bottleneck lane closure to watch backward traffic shockwaves on the (x, t) canvas!", formula: "∂k/∂t + ∂q(k)/∂x = 0,  q(k) = v_f k (1 − k/k_j)" },
      ],
    },
    {
      id: "u6-dynamics-reliability-wind",
      level: "ms",
      course: "Aeroelasticity, Reliability & Geomechanics",
      title: "Unit 6 · Den Hartog, SSI, LRFD & Wind Vortex",
      shortTitle: "Unit 6 · MS/PhD",
      icon: "🌬️",
      script: "units/u6-dynamics-reliability-wind.js",
      chapters: [
        { id: "tmd-den-hartog", tier: "ms", title: "TMD Den Hartog Tuning", icon: "🎛️", prompt: "Drag damper frequency ratio f and damping ζ_d to equalize the twin resonance peaks!", formula: "f_opt = 1/(1+μ),  ζ_opt = √(3μ / (8(1+μ)))" },
        { id: "ssi-impedance", tier: "ms", title: "Soil-Structure Impedance", icon: "🏛️", prompt: "Drag shear-wave velocity V_s to see flexible soil lengthen period T̃ and add radiation damping!", formula: "T̃ / T = √(1 + k/(K_x) + kh²/(K_θ))" },
        { id: "arch-dam-shell", tier: "ms", title: "Arch-Dam Membrane vs Bending", icon: "🏞️", prompt: "Drag canyon arch angle 2θ and crown thickness to shift load from cantilever bending to arch hoop!", formula: "N_θ = p R  (membrane) vs M_z (bending)" },
        { id: "reliability-pareto", tier: "phd", title: "Reliability & Carbon Pareto", icon: "📊", prompt: "Drag steel capacity μ_R and toggle Low-Carbon Mix to optimize safety β vs CO₂!", formula: "β = (μ_R − μ_S)/√(σ_R² + σ_S²),  P_f = Φ(−β)" },
        { id: "concrete-creep-asr", tier: "phd", title: "Concrete Creep, Shrinkage & ASR", icon: "🧪", prompt: "Scrub structural age t and humidity RH to forecast viscoelastic creep & ASR expansion!", formula: "ε(t) = (σ/E₀)[1 + φ(t,t₀)] + ε_sh(t) + ε_ASR(t)" },
        { id: "biot-poroelasticity", tier: "phd", title: "Biot Coupled Poroelasticity", icon: "💧", prompt: "Drag Skempton B and permeability k to step coupled skeleton strain & fluid pressure!", formula: "σ = C:ε − α p I,  α ∂ε_v/∂t + S_ε ∂p/∂t = ∇·(κ∇p)" },
        { id: "vortex-shedding-lockin", tier: "phd", title: "Wind Vortex Shedding Lock-In", icon: "🌀", prompt: "Drag wind speed U across the Strouhal lock-in band where f_v matches bridge frequency f_n!", formula: "f_v = St · U / D  (lock-in when f_v ≈ f_n)" },
        { id: "psha-deaggregation", tier: "phd", title: "Seismic PSHA Deaggregation", icon: "📍", prompt: "Drag target return period T_R to inspect Magnitude–Distance (M, R) hazard contributions!", formula: "λ(IM > x) = Σ ν_i ∬ P(IM > x | m,r) f(m,r) dm dr" },
      ],
    },
    {
      id: "u7-phd-resilience-frontiers",
      level: "phd",
      course: "Doctoral Resilience, DEM & Digital Twins",
      title: "Unit 7 · Fragility, DEM, THM, Stochastic & SHM",
      shortTitle: "Unit 7 · PhD",
      icon: "🔬",
      script: "units/u7-phd-resilience-frontiers.js",
      chapters: [
        { id: "collapse-fragility", tier: "phd", title: "Seismic Collapse Fragility", icon: "📉", prompt: "Drag median capacity θ_cap and dispersion β_tot to compute lognormal collapse risk!", formula: "P(C | Sa) = Φ(ln(Sa / θ) / β)" },
        { id: "topology-3d-shell", tier: "phd", title: "3D-Printed Concrete Shell Topology", icon: "🐚", prompt: "Drag shell vault rise and void cutoff to carve an optimal compression-only ribbed shell!", formula: "min_ρ fᵀu  s.t. Σ ρ_e v_e ≤ V*" },
        { id: "dem-masonry-arch", tier: "phd", title: "DEM Granular Masonry Arch (Canvas)", icon: "🧱", prompt: "Drag support settlement Δ_y on the live discrete-element canvas to watch voussoir hinges open!", formula: "m_i ẍ_i = Σ F_contact(n, t) + m_i g" },
        { id: "thm-permafrost-tunnel", tier: "phd", title: "THM Permafrost Tunneling", icon: "❄️", prompt: "Drag tunnel liner temperature and overburden to watch frozen halo strength thaw & creep!", formula: "Coupled T (heat) − H (Darcy ice) − M (σ'_ij)" },
        { id: "stochastic-fem-kl", tier: "phd", title: "Stochastic FEM & KL Fields", icon: "🎲", prompt: "Drag correlation length l_c to sample Karhunen-Loève random soil modulus realizations!", formula: "E(x,θ) = μ_E + Σ √λ_k φ_k(x) ξ_k(θ)" },
        { id: "frp-confinement", tier: "phd", title: "FRP Confined Concrete Plasticity", icon: "🔄", prompt: "Drag carbon-fiber wrap layers n_ply to boost axial peak strength f'_cc and ultimate strain!", formula: "f'_cc / f'_c = 1 + 3.3 (f_l / f'_c)" },
        { id: "seismic-metamaterial", tier: "phd", title: "Seismic Phononic Metamaterial", icon: "🛡️", prompt: "Drag resonator mass & spring stiffness to carve a surface-wave bandgap around 2–8 Hz!", formula: "ω² = ω₀² / (1 + m_r / m_s)  (bandgap attenuation)" },
        { id: "digital-twin-shm", tier: "phd", title: "Digital-Twin Bayesian SHM", icon: "🛰️", prompt: "Tap bridge damage locations and stream sensor frequencies to update stiffness posterior!", formula: "P(θ | f_obs) ∝ P(f_obs | θ) P(θ)" },
      ],
    },
    {
      id: "u8-extra-landmarks-labs",
      level: "phd",
      course: "Extra Material · Landmarks & Challenge Labs",
      title: "Unit 8 · Landmarks, Ancient Domes & Canyon Lab",
      shortTitle: "Unit 8 · Extra",
      icon: "🌟",
      isExtra: true,
      script: "units/u8-extra-landmarks-labs.js",
      chapters: [
        { id: "golden-gate-suspension", tier: "3-6", isExtra: true, title: "Golden Gate Suspension Cable", icon: "🌉", prompt: "Hang deck weights on the red Golden Gate cable and squeeze the twin towers under compression!", formula: "Cable Tension ↔ Tower Compression" },
        { id: "taipei-101-tmd", tier: "7-12", isExtra: true, title: "Taipei 101 660-Ton Damper", icon: "🏙️", prompt: "Unpin or tune the giant 660-ton golden steel sphere as a typhoon slams Taipei 101!", formula: "M_damper = 660 t · out-of-phase swing" },
        { id: "millau-viaduct-aero", tier: "hs", isExtra: true, title: "Millau Viaduct Wind Deck", icon: "🌬️", prompt: "Drag valley wind speed and toggle aerodynamic deck fairing to tame flutter on the 343 m piers!", formula: "F_lift = ½ ρ U² B C_L(α)" },
        { id: "challenge-60m-canyon", tier: "hs", isExtra: true, title: "Challenge: 60 m Canyon Span", icon: "🏆", prompt: "Drag truss height H and bar thickness A to cross the 60 m canyon with minimum steel & 0 buckling!", formula: "N_max ≤ P_cr = π² E I / L_e²" },
        { id: "roman-pantheon-dome", tier: "ug", isExtra: true, title: "Roman Pantheon Coffered Dome", icon: "🏛️", prompt: "Carve stepped rings, lighter pumice concrete, and the open oculus to stop hoop tension cracking!", formula: "N_φ = −W(φ)/(2πR sin²φ),  N_θ switches sign at φ ≈ 51.8°" },
        { id: "venice-mose-barriers", tier: "ug", isExtra: true, title: "Venice MOSE Flood Barriers", icon: "🌊", prompt: "Pump compressed air into seabed flap gates to float them up against an Adriatic Acqua Alta surge!", formula: "τ_buoy = τ_water_surge ⇒ Equilibrium tilt θ" },
        { id: "burj-khalifa-spirals", tier: "ms", isExtra: true, title: "Burj Khalifa Spiral Setbacks", icon: "🗼", prompt: "Switch Smooth Cylinder vs Y-Setback Spirals to break coherent Karman vortex streets!", formula: "Staggered setbacks decorrelate f_v(z)" },
        { id: "gotthard-rockburst", tier: "phd", isExtra: true, title: "Gotthard Tunnel Rock-Burst", icon: "⛰️", prompt: "Drag rock overburden depth H up to 2,300 m and install rock-bolts to shrink the plastic zone!", formula: "σ_θ(r) = σ₀(1 + a²/r²),  R_plastic = a·f(p_i, σ_cm)" },
        { id: "early-warning-p-s-wave", tier: "phd", isExtra: true, title: "Earthquake P-Wave Lead Time", icon: "📡", prompt: "Drag fault epicenter distance R to compute P-wave vs S-wave alert lead time for rail & valves!", formula: "Δt_lead = R (1/V_S − 1/V_P) − τ_proc" },
      ],
    },
  ];

  const hadChapterParam = new URLSearchParams(location.search).has("chapter");
  const initialUrl = location.pathname + location.search + location.hash;

  S.create({
    id: "civil",
    title: "Structure Lab",
    icon: "🏗️",
    subtitle: "68 interactive labs from toddler blocks & stone arches to FEM, DEM & seismic resilience.",
    help: "Drag glowing handles on the stage, tap structural bays to brace or stack, or open the bigger idea for rigorous engineering equations.",
    units,
    initialChapters: unit1Chapters,
  });

  if (!hadChapterParam) {
    try {
      history.replaceState(history.state, "", initialUrl);
    } catch {}
  }
})();
