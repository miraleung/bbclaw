/* Machine Studio — Mechanical Engineering interactive workbench (66 chapters, Ages 3–6 to PhD + Extra Material). */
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

  function wrapCtx(ctx) {
    if (ctx._mechWrapped) return ctx;
    const origShape = ctx.shape;
    ctx.shape = (parent, tag, attrs, text) =>
      origShape(
        parent,
        tag,
        tag === "text" ? { fill: "var(--mech-svg-ink)", ...(attrs || {}) } : attrs,
        text,
      );
    const origStatus = ctx.status;
    ctx.status = (msg, tone = "") => {
      const s = String(msg || "");
      origStatus(s.length > 82 ? s.slice(0, 81) + "…" : s, tone);
    };
    ctx._mechWrapped = true;
    return ctx;
  }

  function moveHandle(g, x, y, color = null, label = undefined) {
    if (!g || !Number.isFinite(x) || !Number.isFinite(y)) return;
    for (const c of g.querySelectorAll("circle")) {
      c.setAttribute("cx", x.toFixed(1));
      c.setAttribute("cy", y.toFixed(1));
      if (color) {
        if (c.classList.contains("stem-handle-halo")) c.setAttribute("fill", color);
        if (c.classList.contains("stem-handle-core")) c.setAttribute("stroke", color);
      }
    }
    const t = g.querySelector("text");
    if (t) {
      t.setAttribute("x", x.toFixed(1));
      t.setAttribute("y", (Number(y) + 5).toFixed(1));
      if (label !== undefined) t.textContent = String(label);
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
    const row = ctx.E("div", { class: "mech-ctrl-row" }, nodes);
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

  function drawArrow(ctx, parent, x1, y1, x2, y2, color, opts = {}) {
    const { width = 3.5, dash = "", headSize = 11, opacity = 1 } = opts;
    if (!Number.isFinite(x1) || !Number.isFinite(y1) || !Number.isFinite(x2) || !Number.isFinite(y2)) return;
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len = Math.hypot(dx, dy);
    if (len < 2) {
      ctx.shape(parent, "circle", { cx: x1, cy: y1, r: 4, fill: color, opacity });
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
        bg: "var(--mech-svg-panel)",
        stroke: "var(--mech-svg-panel-stroke)",
        color: "var(--mech-svg-ink)",
        ...opts,
      });
    }
    return ctx.shape(parent, "text", {
      x: clamp(x, 42, 598),
      y: clamp(y, 24, 378),
      "text-anchor": "middle",
      "font-size": opts.fontSize || 12,
      "font-weight": 800,
      fill: opts.color || "var(--mech-svg-ink)",
    }, text);
  }

  function springPath(x1, y1, x2, y2, coils = 8, amp = 12) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len = Math.hypot(dx, dy);
    if (len < 6) return `M ${x1.toFixed(1)} ${y1.toFixed(1)} L ${x2.toFixed(1)} ${y2.toFixed(1)}`;
    const ux = dx / len;
    const uy = dy / len;
    const nx = -uy;
    const ny = ux;
    const lead = Math.min(10, len * 0.14);
    const pts = [[x1, y1], [x1 + ux * lead, y1 + uy * lead]];
    for (let i = 1; i < coils; i++) {
      const t = lerp(lead, len - lead, i / coils);
      const side = i % 2 === 0 ? -amp : amp;
      pts.push([x1 + ux * t + nx * side, y1 + uy * t + ny * side]);
    }
    pts.push([x2 - ux * lead, y2 - uy * lead], [x2, y2]);
    return pathFromPoints(pts);
  }

  function gearPath(teeth, rPitch, mod = 4.2) {
    const rOut = rPitch + mod * 0.9;
    const rIn = Math.max(8, rPitch - mod * 1.1);
    const pts = [];
    const step = (Math.PI * 2) / Math.max(4, teeth);
    for (let i = 0; i < teeth; i++) {
      const a0 = i * step;
      const a1 = a0 + step * 0.22;
      const a2 = a0 + step * 0.48;
      const a3 = a0 + step * 0.72;
      pts.push(`${(Math.cos(a0) * rIn).toFixed(1)},${(Math.sin(a0) * rIn).toFixed(1)}`);
      pts.push(`${(Math.cos(a1) * rOut).toFixed(1)},${(Math.sin(a1) * rOut).toFixed(1)}`);
      pts.push(`${(Math.cos(a2) * rOut).toFixed(1)},${(Math.sin(a2) * rOut).toFixed(1)}`);
      pts.push(`${(Math.cos(a3) * rIn).toFixed(1)},${(Math.sin(a3) * rIn).toFixed(1)}`);
    }
    return "M " + pts.join(" L ") + " Z";
  }

  function makeClickable(el, label, onActivate) {
    if (!el) return el;
    el.classList.add("mech-svg-btn");
    el.setAttribute("role", "button");
    el.setAttribute("tabindex", "0");
    if (label) el.setAttribute("aria-label", label);
    el.addEventListener("click", onActivate);
    el.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        onActivate(e);
      }
    });
    return el;
  }

  function makeCanvasStage(ctx, label) {
    const wrap = ctx.E("div", { class: "mech-canvas-wrap" });
    const canvas = ctx.E("canvas", { width: "640", height: "400" });
    const svg = ctx.svg(label, "0 0 640 400");
    wrap.append(canvas, svg);
    ctx.stage.append(wrap);
    return { wrap, canvas, g2d: canvas.getContext("2d"), svg };
  }

  window.BabyMechKit = {
    clamp,
    lerp,
    safeDiv,
    fmt,
    solveLinear,
    wrapCtx,
    moveHandle,
    addReadout,
    ctrlRow,
    pathFromPoints,
    drawArrow,
    callout,
    springPath,
    gearPath,
    makeClickable,
    makeCanvasStage,
  };

  // =========================================================================
  // UNIT 1 (Ages 3–6, Synchronous): Seesaws, Gears, Pulleys & Rolling Play
  // =========================================================================

  // 1.1 (Preserved Ch. 0): Levers & Seesaw Balance
  function mountLeversBalance(ctx) {
    wrapCtx(ctx);
    const { E, shape, svg, handle, drag, btn, sfx, onCleanup } = ctx;
    const root = svg("Interactive lever seesaw balance", "0 0 640 400");
    ctx.stage.append(root);

    const notchX = (n) => 320 + n * 52;
    let fulcrum = 0;
    let angle = 0;
    let targetAngle = 0;
    let wasBalanced = false;

    const weights = [
      { id: "w1", label: "4 kg", icon: "🐘", mass: 4, color: "#0369a1", notch: -2, dockX: 110, dockY: 344 },
      { id: "w2", label: "2 kg", icon: "🐻", mass: 2, color: "#b45309", notch: 4, dockX: 210, dockY: 344 },
      { id: "w3", label: "1 kg", icon: "🐦", mass: 1, color: "#047857", notch: null, dockX: 310, dockY: 344 },
      { id: "w4", label: "2 kg", icon: "🐻", mass: 2, color: "#6d28d9", notch: null, dockX: 410, dockY: 344 },
    ];

    shape(root, "rect", { x: 24, y: 292, width: 592, height: 90, rx: 16, fill: "var(--mech-svg-panel)", stroke: "var(--mech-svg-panel-stroke)" });
    shape(root, "text", { x: 530, y: 348, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--mech-svg-muted)" }, "Weight Tray");
    shape(root, "line", { x1: 70, y1: 274, x2: 570, y2: 274, stroke: "var(--mech-svg-axis)", "stroke-width": 4, "stroke-linecap": "round" });

    const beamGroup = shape(root, "g", {});
    shape(beamGroup, "rect", { x: 78, y: -12, width: 484, height: 24, rx: 12, fill: "#d97706", stroke: "#78350f", "stroke-width": 2.5 });
    for (let n = -4; n <= 4; n++) {
      const nx = notchX(n);
      const g = shape(beamGroup, "g", {});
      shape(g, "circle", { cx: nx, cy: 0, r: 6, fill: "#fef3c7", stroke: "#78350f", "stroke-width": 1.5 });
      shape(g, "rect", { x: nx - 12, y: 17, width: 24, height: 17, rx: 5, fill: "var(--mech-svg-panel)", stroke: "var(--mech-svg-panel-stroke)", "stroke-width": 1 });
      shape(g, "text", { x: nx, y: 29, "text-anchor": "middle", "font-size": 11.5, "font-weight": 800, fill: "var(--mech-svg-ink)" }, n === 0 ? "0" : (n > 0 ? `+${n}` : `${n}`));
    }

    const weightLayer = shape(root, "g", {});
    const sparkleLayer = shape(root, "g", { "pointer-events": "none" });
    const fulcrumGroup = shape(root, "g", {});
    shape(fulcrumGroup, "polygon", { points: "0,-26 -24,18 24,18", fill: "#047857", stroke: "#064e3b", "stroke-width": 2.5 });
    const fulcrumHandle = handle(root, notchX(fulcrum), 274, {
      color: "#047857",
      r: 13,
      hitR: 26,
      label: "▲",
      pulse: true,
      attrs: { "aria-label": "Fulcrum position" },
      onDrag: {
        onMove(x) {
          const nearest = clamp(Math.round((x - 320) / 52), -2, 2);
          if (nearest !== fulcrum) {
            fulcrum = nearest;
            sfx.pop();
            updatePhysics();
          }
        },
      },
    });

    const weightEls = weights.map((w) => {
      const g = shape(weightLayer, "g", { class: "stem-draggable", cursor: "grab" });
      const sz = 20 + w.mass * 4.5;
      const boxH = sz * 1.38 + 10;
      shape(g, "circle", { cx: 0, cy: -boxH * 0.5, r: sz + 10, fill: "transparent" });
      shape(g, "rect", { x: -sz, y: -boxH, width: sz * 2, height: boxH, rx: 10, fill: w.color, stroke: "#0f172a", "stroke-width": 2 });
      shape(g, "text", { x: 0, y: -boxH * 0.52, "text-anchor": "middle", "font-size": 15 + w.mass * 1.2 }, w.icon);
      shape(g, "text", { x: 0, y: -5, "text-anchor": "middle", "font-size": 11, "font-weight": 800, fill: "#ffffff" }, w.label);
      drag(g, {
        onMove(x, y) {
          w.dragX = clamp(x, 60, 580);
          w.dragY = clamp(y, 60, 360);
          w.isDragging = true;
          renderPositions();
        },
        onEnd(x, y) {
          w.isDragging = false;
          if (y < 275) {
            const candidate = clamp(Math.round((x - 320) / 52), -4, 4);
            const occupied = weights.some((o) => o !== w && o.notch === candidate);
            w.notch = occupied ? w.notch : candidate;
            sfx.pop();
          } else {
            w.notch = null;
            sfx.whoosh();
          }
          updatePhysics();
        },
      });
      return { w, g };
    });

    function computeTorque() {
      let leftT = 0, rightT = 0, net = 0, onBeam = 0;
      for (const w of weights) {
        if (w.notch === null) continue;
        onBeam++;
        const r = w.notch - fulcrum;
        const tau = r * w.mass;
        net += tau;
        if (tau < 0) leftT += Math.abs(tau);
        else rightT += tau;
      }
      return { leftT, rightT, net, onBeam };
    }

    function showSparkles() {
      sparkleLayer.replaceChildren();
      const fx = notchX(fulcrum);
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        shape(sparkleLayer, "circle", {
          cx: fx + Math.cos(a) * 44,
          cy: 170 + Math.sin(a) * 32,
          r: 4,
          fill: i % 2 ? "#fbbf24" : "#34d399",
        });
      }
    }

    function updatePhysics() {
      const { leftT, rightT, net, onBeam } = computeTorque();
      targetAngle = clamp(net * 3.2, -16, 16);
      const balanced = onBeam >= 1 && Math.abs(net) < 0.05 && (leftT > 0 || rightT > 0 || weights.some((w) => w.notch === fulcrum));

      if (balanced && !wasBalanced && onBeam >= 2) {
        sfx.win();
        showSparkles();
      } else if (!balanced) {
        sparkleLayer.replaceChildren();
      }
      wasBalanced = balanced;

      const fx = notchX(fulcrum);
      fulcrumGroup.setAttribute("transform", `translate(${fx}, 256)`);
      moveHandle(fulcrumHandle, fx, 274);

      addReadout(ctx, [
        ["Left Torque", `${leftT.toFixed(1)} kg·u`, "var(--mech-svg-blue)"],
        ["Right Torque", `${rightT.toFixed(1)} kg·u`, "var(--mech-svg-amber)"],
        ["Net Torque", `${net >= 0 ? "+" : ""}${net.toFixed(1)} kg·u`, balanced ? "var(--mech-svg-green)" : "var(--mech-svg-coral)"],
        ["Pivot Notch", fulcrum > 0 ? `+${fulcrum}` : `${fulcrum}`],
      ]);

      if (onBeam === 0) ctx.status("Drag animal weights onto the beam!", "warn");
      else if (balanced) ctx.status("⚖️ Perfectly Balanced! Στ = 0", "good");
      else if (net < 0) ctx.status("⬅️ Left side is heavier — slide weight or pivot!", "warn");
      else ctx.status("➡️ Right side is heavier — slide weight or pivot!", "warn");
    }

    function renderPositions() {
      const fx = notchX(fulcrum);
      const rad = (angle * Math.PI) / 180;
      const beamPivotY = 230;
      beamGroup.setAttribute("transform", `translate(${fx}, ${beamPivotY}) rotate(${angle.toFixed(2)}) translate(${-fx}, 0)`);

      for (const { w, g } of weightEls) {
        if (w.isDragging) {
          g.setAttribute("transform", `translate(${w.dragX}, ${w.dragY})`);
        } else if (w.notch !== null) {
          const dx = notchX(w.notch) - fx;
          const dy = -12;
          const wx = fx + dx * Math.cos(rad) - dy * Math.sin(rad);
          const wy = beamPivotY + dx * Math.sin(rad) + dy * Math.cos(rad);
          g.setAttribute("transform", `translate(${wx.toFixed(1)}, ${wy.toFixed(1)}) rotate(${angle.toFixed(2)})`);
        } else {
          g.setAttribute("transform", `translate(${w.dockX}, ${w.dockY})`);
        }
      }
    }

    let raf = 0;
    const tick = () => {
      angle += (targetAngle - angle) * 0.16;
      renderPositions();
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    onCleanup(() => cancelAnimationFrame(raf));

    const resetBtn = btn("Reset Beam", () => {
      fulcrum = 0;
      weights[0].notch = -2;
      weights[1].notch = 4;
      weights[2].notch = null;
      weights[3].notch = null;
      sfx.pop();
      updatePhysics();
    });
    const balanceBtn = btn("Auto-Balance", () => {
      fulcrum = 0;
      weights[0].notch = -2;
      weights[1].notch = 4;
      weights[2].notch = null;
      weights[3].notch = null;
      updatePhysics();
      ctx.speakCue();
    }, { primary: true });

    ctrlRow(ctx, [balanceBtn, resetBtn]);
    updatePhysics();
  }

  // 1.2 (Preserved): Gear Tooth Spinners
  function mountGearRatios(ctx) {
    wrapCtx(ctx);
    const { shape, svg, handle, btn, chipGroup, sfx, onCleanup } = ctx;
    const root = svg("Interactive meshing gear train", "0 0 640 400");
    ctx.stage.append(root);

    const SIZES = [8, 16, 24];
    const MODULE = 4.2;
    const COLORS = { 8: "#0369a1", 16: "#d97706", 24: "#047857" };
    let slots = [16, 8, 24];
    let thetaIn = 0;
    let autoSpin = true;
    let rpmIn = 30;

    shape(root, "rect", { x: 26, y: 26, width: 588, height: 348, rx: 22, fill: "var(--mech-svg-panel)", stroke: "var(--mech-svg-panel-stroke)" });
    const gearsLayer = shape(root, "g", {});
    const labelLayer = shape(root, "g", { "pointer-events": "none" });
    const crankLayer = shape(root, "g", {});
    const gearGroups = [];
    let centers = [];

    function computeCenters() {
      const r0 = slots[0] * MODULE;
      const r1 = slots[1] * MODULE;
      const r2 = slots[2] * MODULE;
      const x0 = 320 - r1 - r2;
      const x1 = x0 + r0 + r1;
      const x2 = x1 + r1 + r2;
      centers = [
        { x: x0, y: 195, r: r0, teeth: slots[0] },
        { x: x1, y: 195, r: r1, teeth: slots[1] },
        { x: x2, y: 195, r: r2, teeth: slots[2] },
      ];
    }

    function rebuildGears() {
      computeCenters();
      gearsLayer.replaceChildren();
      labelLayer.replaceChildren();
      gearGroups.length = 0;

      centers.forEach((c, idx) => {
        const g = shape(gearsLayer, "g", { class: "stem-draggable", cursor: "pointer" });
        const rotG = shape(g, "g", {});
        shape(rotG, "path", {
          d: gearPath(c.teeth, c.r, MODULE),
          fill: COLORS[c.teeth],
          stroke: "#0f172a",
          "stroke-width": 2.2,
          "fill-opacity": 0.92,
        });
        shape(rotG, "circle", { cx: 0, cy: 0, r: Math.max(8, c.r * 0.48), fill: "var(--mech-svg-panel)", stroke: "#0f172a", "stroke-width": 2 });
        for (let k = 0; k < 4; k++) {
          const ka = (k * Math.PI) / 2;
          shape(rotG, "line", { x1: 0, y1: 0, x2: Math.cos(ka) * c.r * 0.72, y2: Math.sin(ka) * c.r * 0.72, stroke: "var(--mech-svg-ink)", "stroke-width": 3, "stroke-linecap": "round" });
        }
        shape(rotG, "circle", { cx: 0, cy: 0, r: 8, fill: "var(--mech-svg-ink)" });
        g.setAttribute("transform", `translate(${c.x}, ${c.y})`);

        makeClickable(g, `Change ${idx === 0 ? "input" : idx === 1 ? "middle" : "output"} gear teeth`, () => {
          const nextIdx = (SIZES.indexOf(slots[idx]) + 1) % SIZES.length;
          slots[idx] = SIZES[nextIdx];
          sfx.pop();
          rebuildGears();
          updateTelemetry();
        });

        shape(labelLayer, "text", {
          x: c.x,
          y: 332,
          "text-anchor": "middle",
          "font-size": 13,
          "font-weight": 800,
        }, `${idx === 0 ? "In" : idx === 1 ? "Mid" : "Out"}: ${c.teeth}T`);

        gearGroups.push(rotG);
      });

      updateCrankHandle();
    }

    let lastAngle = 0;
    const crankHandle = handle(crankLayer, 160, 195, {
      color: "#be123c",
      r: 13,
      hitR: 26,
      label: "↻",
      pulse: true,
      attrs: { "aria-label": "Spin input crank" },
      onDrag: {
        onStart(x, y) {
          autoSpin = false;
          spinBtn.textContent = "▶ Auto Spin";
          lastAngle = Math.atan2(y - centers[0].y, x - centers[0].x);
        },
        onMove(x, y) {
          const a = Math.atan2(y - centers[0].y, x - centers[0].x);
          let da = a - lastAngle;
          if (da > Math.PI) da -= Math.PI * 2;
          if (da < -Math.PI) da += Math.PI * 2;
          thetaIn += da;
          lastAngle = a;
          renderAngles();
        },
      },
    });

    function updateCrankHandle() {
      const c0 = centers[0];
      const hx = c0.x + Math.cos(thetaIn) * Math.max(24, c0.r * 0.72);
      const hy = c0.y + Math.sin(thetaIn) * Math.max(24, c0.r * 0.72);
      moveHandle(crankHandle, hx, hy);
    }

    function renderAngles() {
      const a0 = thetaIn;
      const a1 = -thetaIn * (slots[0] / slots[1]) + Math.PI / slots[1];
      const a2 = thetaIn * (slots[0] / slots[2]);
      const deg = (r) => ((r * 180) / Math.PI).toFixed(2);
      if (gearGroups[0]) gearGroups[0].setAttribute("transform", `rotate(${deg(a0)})`);
      if (gearGroups[1]) gearGroups[1].setAttribute("transform", `rotate(${deg(a1)})`);
      if (gearGroups[2]) gearGroups[2].setAttribute("transform", `rotate(${deg(a2)})`);
      updateCrankHandle();
    }

    function updateTelemetry() {
      const ratio = slots[0] / slots[2];
      const outRpm = rpmIn * ratio;
      const mechAdv = slots[2] / slots[0];
      addReadout(ctx, [
        ["Gear Train", `${slots[0]}T → ${slots[1]}T → ${slots[2]}T`],
        ["Speed Ratio", `${ratio.toFixed(2)}× (${outRpm.toFixed(1)} RPM)`, "var(--mech-svg-blue)"],
        ["Torque Boost", `${mechAdv.toFixed(2)}×`, "var(--mech-svg-green)"],
        ["Directions", "CW ↻ → CCW ↺ → CW ↻"],
      ]);
      ctx.status(`⚙️ ${slots[0]}T drives ${slots[2]}T · Output ${ratio >= 1 ? "faster" : "stronger"} (${ratio.toFixed(2)}×)`, "good");
    }

    const spinBtn = btn("⏸ Pause Spin", () => {
      autoSpin = !autoSpin;
      spinBtn.textContent = autoSpin ? "⏸ Pause Spin" : "▶ Auto Spin";
      sfx.pop();
    }, { primary: true });

    const speedChips = chipGroup(
      [
        { value: "15", label: "Slow" },
        { value: "30", label: "Medium" },
        { value: "60", label: "Fast" },
      ],
      "30",
      (val) => {
        rpmIn = Number(val);
        autoSpin = true;
        spinBtn.textContent = "⏸ Pause Spin";
        updateTelemetry();
      },
    );

    let lastT = performance.now();
    let raf = 0;
    const loop = (now) => {
      const dt = Math.min(0.05, (now - lastT) / 1000);
      lastT = now;
      if (autoSpin) {
        thetaIn += ((rpmIn * Math.PI * 2) / 60) * dt;
        renderAngles();
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    onCleanup(() => cancelAnimationFrame(raf));

    ctrlRow(ctx, [spinBtn]);
    ctrlRow(ctx, [speedChips]);
    rebuildGears();
    updateTelemetry();
  }

  // 1.3: Pulley Bucket Lift (Treehouse Hoist)
  function mountPulleyBucketLift(ctx) {
    wrapCtx(ctx);
    const { shape, svg, handle, chipGroup, btn, sfx } = ctx;
    const root = svg("Treehouse pulley basket hoist", "0 0 640 400");
    ctx.stage.append(root);

    let pulleys = 2; // 1 or 2
    let pullPx = 20; // 0..220
    const basketWeight = 12; // kg
    let celebrated = false;

    const scene = shape(root, "g", { "pointer-events": "none" });
    const hLayer = shape(root, "g", {});

    const pullH = handle(hLayer, 430, 130, {
      color: "#be123c",
      r: 14,
      hitR: 28,
      label: "↓",
      pulse: true,
      attrs: { "aria-label": "Pull rope down to lift basket" },
      onDrag: {
        onMove: (_x, py) => {
          pullPx = clamp(py - 90, 0, 230);
          render();
        },
      },
    });

    function render() {
      scene.replaceChildren();
      shape(scene, "rect", { x: 24, y: 20, width: 592, height: 360, rx: 20, fill: "var(--mech-svg-panel)", stroke: "var(--mech-svg-panel-stroke)" });
      // Treehouse beam & grass
      shape(scene, "rect", { x: 64, y: 344, width: 512, height: 18, rx: 8, fill: "#15803d" });
      shape(scene, "rect", { x: 74, y: 40, width: 390, height: 22, rx: 8, fill: "#92400e" });
      shape(scene, "rect", { x: 86, y: 46, width: 88, height: 60, rx: 10, fill: "#d97706", stroke: "#78350f", "stroke-width": 2 });
      shape(scene, "text", { x: 130, y: 82, "text-anchor": "middle", "font-size": 24 }, "🏡");

      const liftRatio = pulleys;
      const basketY = clamp(275 - pullPx / liftRatio, 108, 275);
      const hy = 90 + pullPx;
      const ropeStyle = { stroke: "#b45309", "stroke-width": 4.5, "stroke-linecap": "round" };

      if (pulleys === 1) {
        shape(scene, "line", { x1: 270, y1: 86, x2: 270, y2: basketY, ...ropeStyle });
        shape(scene, "line", { x1: 314, y1: 86, x2: 430, y2: hy, ...ropeStyle });
        shape(scene, "line", { x1: 292, y1: 62, x2: 292, y2: 86, stroke: "#334155", "stroke-width": 5 });
        shape(scene, "circle", { cx: 292, cy: 86, r: 22, fill: "#cbd5e1", stroke: "#334155", "stroke-width": 3 });
        shape(scene, "circle", { cx: 292, cy: 86, r: 6, fill: "#0f172a" });
      } else {
        shape(scene, "line", { x1: 248, y1: 62, x2: 248, y2: basketY, ...ropeStyle });
        shape(scene, "line", { x1: 288, y1: basketY, x2: 288, y2: 86, ...ropeStyle });
        shape(scene, "line", { x1: 328, y1: 86, x2: 430, y2: hy, ...ropeStyle });
        shape(scene, "line", { x1: 308, y1: 62, x2: 308, y2: 86, stroke: "#334155", "stroke-width": 5 });
        shape(scene, "circle", { cx: 308, cy: 86, r: 20, fill: "#cbd5e1", stroke: "#334155", "stroke-width": 3 });
        shape(scene, "circle", { cx: 268, cy: basketY, r: 20, fill: "#cbd5e1", stroke: "#334155", "stroke-width": 3 });
        shape(scene, "circle", { cx: 308, cy: 86, r: 5, fill: "#0f172a" });
        shape(scene, "circle", { cx: 268, cy: basketY, r: 5, fill: "#0f172a" });
      }

      // Basket
      const bx = pulleys === 1 ? 270 : 268;
      shape(scene, "line", { x1: bx, y1: basketY, x2: bx, y2: basketY + 22, stroke: "#334155", "stroke-width": 3 });
      shape(scene, "rect", { x: bx - 34, y: basketY + 22, width: 68, height: 50, rx: 10, fill: "#0369a1", stroke: "#0f172a", "stroke-width": 2.5 });
      shape(scene, "text", { x: bx, y: basketY + 49, "text-anchor": "middle", "font-size": 20 }, "🧺");
      shape(scene, "text", { x: bx, y: basketY + 66, "text-anchor": "middle", "font-size": 11, "font-weight": 800, fill: "#ffffff" }, `${basketWeight} kg`);

      // Effort meter on right
      const pullEffort = basketWeight / pulleys;
      shape(scene, "rect", { x: 486, y: 82, width: 102, height: 224, rx: 14, fill: "var(--mech-svg-panel-alt)", stroke: "var(--mech-svg-panel-stroke)" });
      shape(scene, "text", { x: 537, y: 106, "text-anchor": "middle", "font-size": 12, "font-weight": 800 }, "Hand Effort");
      const barH = (pullEffort / basketWeight) * 140;
      shape(scene, "rect", { x: 515, y: 264 - barH, width: 44, height: barH, rx: 8, fill: pulleys === 2 ? "#047857" : "#0369a1" });
      shape(scene, "text", { x: 537, y: 288, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: pulleys === 2 ? "var(--mech-svg-green)" : "var(--mech-svg-blue)" }, `${pullEffort} kg feel`);

      moveHandle(pullH, 430, hy);

      const heightPct = Math.round(((275 - basketY) / 167) * 100);
      if (heightPct >= 88 && !celebrated) {
        celebrated = true;
        sfx.win();
      } else if (heightPct < 75) {
        celebrated = false;
      }

      addReadout(ctx, [
        ["Ropes Helping", `${pulleys} ${pulleys === 1 ? "rope" : "ropes"}`],
        ["Pull Feel", `${pullEffort} kg (from ${basketWeight} kg)`, "var(--mech-svg-green)"],
        ["Basket Height", `${heightPct}% up`, "var(--mech-svg-blue)"],
      ]);
      ctx.status(
        heightPct >= 88 ? "🎉 Snacks reached the treehouse!" : `Pull down ↓ (${pulleys}× pulley cuts pull force to ${pullEffort} kg!)`,
        heightPct >= 88 ? "good" : "",
      );
    }

    const rigChips = chipGroup(
      [
        { value: "1", label: "1 Pulley" },
        { value: "2", label: "2 Pulleys (Easier!)" },
      ],
      "2",
      (v) => {
        pulleys = Number(v);
        sfx.pop();
        render();
      },
    );
    const dropBtn = btn("Lower Basket", () => {
      pullPx = 20;
      celebrated = false;
      sfx.whoosh();
      render();
    });
    ctrlRow(ctx, [rigChips, dropBtn]);
    render();
  }

  // 1.4: Ramp & Wedge Push
  function mountRampWedgePush(ctx) {
    wrapCtx(ctx);
    const { shape, svg, handle, chipGroup, btn, sfx } = ctx;
    const root = svg("Interactive ramp and wedge toy push", "0 0 640 400");
    ctx.stage.append(root);

    let mode = "ramp"; // "ramp" | "wedge"
    let rampH = 120; // 50..210
    let boxFrac = 0.25; // 0.1..0.85
    let wedgeSlide = 0.25; // 0.1..0.9
    const crateMass = 12; // kg

    const scene = shape(root, "g", { "pointer-events": "none" });
    const hLayer = shape(root, "g", {});

    const topH = handle(hLayer, 500, 310 - rampH, {
      color: "#b45309",
      r: 13,
      hitR: 26,
      label: "↕",
      pulse: true,
      attrs: { "aria-label": "Drag ramp height or wedge position" },
      onDrag: {
        onMove: (px, py) => {
          if (mode === "ramp") {
            rampH = clamp(Math.round(310 - py), 45, 200);
          } else {
            wedgeSlide = clamp((px - 180) / 260, 0.05, 0.92);
          }
          render();
        },
      },
    });

    const boxH = handle(hLayer, 240, 250, {
      color: "#0369a1",
      r: 13,
      hitR: 26,
      label: "→",
      attrs: { "aria-label": "Push crate up the ramp" },
      onDrag: {
        onMove: (px) => {
          if (mode === "ramp") {
            boxFrac = clamp((px - 150) / 390, 0.08, 0.84);
            render();
          }
        },
      },
    });

    function render() {
      scene.replaceChildren();
      shape(scene, "rect", { x: 24, y: 20, width: 592, height: 360, rx: 20, fill: "var(--mech-svg-panel)", stroke: "var(--mech-svg-panel-stroke)" });
      shape(scene, "line", { x1: 50, y1: 312, x2: 590, y2: 312, stroke: "var(--mech-svg-axis)", "stroke-width": 4, "stroke-linecap": "round" });

      if (mode === "ramp") {
        const x0 = 110, x1 = 500, yBase = 310, yTop = yBase - rampH;
        const slopeLen = Math.hypot(x1 - x0, rampH);
        const sinA = rampH / slopeLen;
        const angDeg = (Math.asin(sinA) * 180) / Math.PI;
        const pushKg = crateMass * sinA;

        // Ramp triangle
        shape(scene, "polygon", { points: `${x0},${yBase} ${x1},${yBase} ${x1},${yTop}`, fill: "#fde68a", stroke: "#b45309", "stroke-width": 3, "stroke-linejoin": "round" });

        // Crate on slope + front tow handle offset clearly ahead of crate label
        const cx = lerp(x0, x1, boxFrac);
        const cy = lerp(yBase, yTop, boxFrac);
        const crateG = shape(scene, "g", { transform: `translate(${cx.toFixed(1)}, ${cy.toFixed(1)}) rotate(${(-angDeg).toFixed(2)})` });
        shape(crateG, "line", { x1: 28, y1: -24, x2: 48, y2: -24, stroke: "#0369a1", "stroke-width": 4, "stroke-linecap": "round" });
        shape(crateG, "rect", { x: -30, y: -52, width: 60, height: 52, rx: 8, fill: "#0369a1", stroke: "#0f172a", "stroke-width": 2.5 });
        shape(crateG, "text", { x: 0, y: -27, "text-anchor": "middle", "font-size": 17 }, "📦");
        shape(crateG, "text", { x: 0, y: -7, "text-anchor": "middle", "font-size": 10.5, "font-weight": 800, fill: "#ffffff" }, `${crateMass} kg`);

        const angRad = (angDeg * Math.PI) / 180;
        const hX = cx + 48 * Math.cos(angRad) - 24 * Math.sin(angRad);
        const hY = cy - 48 * Math.sin(angRad) - 24 * Math.cos(angRad);
        boxH.style.display = "";
        moveHandle(topH, x1, yTop, "#b45309", "↕");
        moveHandle(boxH, hX, hY, "#0369a1", "↗");

        callout(ctx, scene, 175, 76, `Push = ${pushKg.toFixed(1)} kg  (Slope ${angDeg.toFixed(0)}°)`, {
          stroke: pushKg < 4.5 ? "var(--mech-svg-green)" : "var(--mech-svg-amber)",
          fontSize: 13,
        });

        addReadout(ctx, [
          ["Ramp Height", `${Math.round(rampH / 2)} cm`],
          ["Ramp Angle", `${angDeg.toFixed(1)}°`],
          ["Push Needed", `${pushKg.toFixed(1)} kg (vs ${crateMass} kg lift)`, "var(--mech-svg-green)"],
        ]);
        ctx.status(
          angDeg < 18 ? "😊 Gentle ramp! Easy push!" : "💪 Steep ramp — push feels heavier!",
          angDeg < 18 ? "good" : "warn",
        );
      } else {
        // Wedge lifting a heavy beam
        const wx = 180 + wedgeSlide * 260;
        const wedgeW = 170;
        const wedgeH = 74;
        const lift = clamp(((wx - 150) / wedgeW) * wedgeH, 4, wedgeH);

        // Guide wall
        shape(scene, "rect", { x: 265, y: 74, width: 22, height: 238, rx: 6, fill: "#64748b" });
        // Moving wedge
        shape(scene, "polygon", { points: `${wx - wedgeW},${310} ${wx},${310} ${wx},${310 - wedgeH}`, fill: "#d97706", stroke: "#78350f", "stroke-width": 2.5 });
        // Heavy stone block lifted by wedge tip
        const blockY = 310 - lift - 74;
        shape(scene, "rect", { x: 290, y: blockY, width: 112, height: 74, rx: 12, fill: "#0369a1", stroke: "#0f172a", "stroke-width": 2.5 });
        shape(scene, "text", { x: 346, y: blockY + 42, "text-anchor": "middle", "font-size": 15, "font-weight": 800, fill: "#ffffff" }, "Heavy Log");

        boxH.style.display = "none";
        moveHandle(topH, wx, 310 - wedgeH * 0.5, "#b45309", "→");

        const ma = wedgeW / wedgeH;
        const tapForce = (crateMass / ma).toFixed(1);
        addReadout(ctx, [
          ["Wedge Advantage", `${ma.toFixed(1)}×`],
          ["Tap Force", `${tapForce} kg (lifts ${crateMass} kg)`, "var(--mech-svg-green)"],
          ["Block Lift", `${Math.round(lift)} mm`, "var(--mech-svg-blue)"],
        ]);
        ctx.status(`🔺 Slide the wedge in → to lift the log gently!`, "good");
      }
    }

    const mChips = chipGroup(
      [
        { value: "ramp", label: "Ramp Push" },
        { value: "wedge", label: "Wedge Lift" },
      ],
      "ramp",
      (v) => {
        mode = v;
        sfx.pop();
        render();
      },
    );
    const gentleBtn = btn("Gentle Slope", () => {
      mode = "ramp";
      rampH = 72;
      boxFrac = 0.5;
      sfx.chime();
      render();
    }, { primary: true });

    ctrlRow(ctx, [mChips, gentleBtn]);
    render();
  }

  // 1.5: Windmill Blades
  function mountWindmillBlades(ctx) {
    wrapCtx(ctx);
    const { shape, svg, handle, btn, sfx, onCleanup } = ctx;
    const root = svg("Interactive spinning windmill blades", "0 0 640 400");
    ctx.stage.append(root);

    let windStrength = 0.65; // 0.1..1.0
    let bladePitch = 30; // 0..85 deg (optimal ~30 deg)
    let angle = 0;
    let flour = 0;

    shape(root, "rect", { x: 24, y: 20, width: 592, height: 360, rx: 20, fill: "var(--mech-svg-panel)", stroke: "var(--mech-svg-panel-stroke)" });
    // Ground & Tower
    shape(root, "rect", { x: 40, y: 330, width: 560, height: 30, rx: 10, fill: "#15803d" });
    shape(root, "polygon", { points: "340,332 372,165 428,165 460,332", fill: "var(--mech-svg-panel-alt)", stroke: "var(--mech-svg-amber)", "stroke-width": 3 });
    shape(root, "polygon", { points: "366,165 400,126 434,165", fill: "#b45309" });

    const windLayer = shape(root, "g", { "pointer-events": "none" });
    const rotorG = shape(root, "g", { transform: "translate(400, 165)" });
    const flourText = shape(root, "text", { x: 400, y: 296, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "var(--mech-svg-ink)" });
    const hLayer = shape(root, "g", {});

    function drawBlades() {
      rotorG.replaceChildren();
      const pitchVis = 0.3 + 0.7 * Math.cos((bladePitch * Math.PI) / 180);
      for (let i = 0; i < 4; i++) {
        const bg = shape(rotorG, "g", { transform: `rotate(${i * 90})` });
        shape(bg, "line", { x1: 0, y1: 0, x2: 0, y2: -108, stroke: "#78350f", "stroke-width": 5, "stroke-linecap": "round" });
        shape(bg, "rect", {
          x: 2,
          y: -104,
          width: (26 * pitchVis).toFixed(1),
          height: 76,
          rx: 5,
          fill: "#0369a1",
          "fill-opacity": 0.85,
          stroke: "#0f172a",
          "stroke-width": 1.8,
        });
      }
      shape(rotorG, "circle", { cx: 0, cy: 0, r: 10, fill: "#b45309", stroke: "#0f172a", "stroke-width": 2 });
    }

    const windH = handle(hLayer, 140, 165, {
      color: "#0369a1",
      r: 15,
      hitR: 28,
      label: "💨",
      pulse: true,
      attrs: { "aria-label": "Drag wind gust stronger or gentler" },
      onDrag: {
        onMove: (px) => {
          windStrength = clamp((px - 60) / 200, 0.1, 1.0);
          moveHandle(windH, 60 + windStrength * 200, 165);
          updateTelemetry();
        },
      },
    });

    const pitchH = handle(hLayer, 535, 190, {
      color: "#b45309",
      r: 13,
      hitR: 26,
      label: "∠",
      attrs: { "aria-label": "Drag sail tilt angle" },
      onDrag: {
        onMove: (_x, py) => {
          bladePitch = clamp(Math.round(((310 - py) / 210) * 85), 5, 85);
          moveHandle(pitchH, 535, 310 - (bladePitch / 85) * 210);
          drawBlades();
          updateTelemetry();
        },
      },
    });

    function spinSpeed() {
      // Torque peaks around bladePitch = 30 deg: sin(2 * pitch) * cos(pitch/2)
      const rad = (bladePitch * Math.PI) / 180;
      const eff = Math.sin(2 * rad) * Math.max(0.15, Math.cos(rad * 0.4));
      return windStrength * eff * 4.8;
    }

    function updateTelemetry() {
      const spd = spinSpeed();
      const rpm = spd * 18;
      addReadout(ctx, [
        ["Wind Gust", `${Math.round(windStrength * 100)}%`, "var(--mech-svg-blue)"],
        ["Sail Angle", `${bladePitch}° (best ≈ 32°)`],
        ["Spin Speed", `${rpm.toFixed(0)} RPM`, "var(--mech-svg-green)"],
        ["Flour Sacks", `${Math.floor(flour)} bags`, "var(--mech-svg-amber)"],
      ]);
      ctx.status(
        rpm > 45 ? "🌾 Fast windmill! Grinding lots of flour!" : "💨 Drag wind closer or tilt sails near 32°!",
        rpm > 45 ? "good" : "",
      );
    }

    let raf = 0;
    let streakT = 0;
    let lastBag = 0;
    const tick = () => {
      const spd = spinSpeed();
      angle = (angle + spd) % 360;
      streakT += 0.04 + windStrength * 0.08;
      flour += spd * 0.008;
      if (Math.floor(flour) > lastBag) {
        lastBag = Math.floor(flour);
        sfx.pop();
        updateTelemetry();
      }
      rotorG.setAttribute("transform", `translate(400, 165) rotate(${angle.toFixed(1)})`);
      flourText.textContent = `🌾 ${Math.floor(flour)} bags`;

      windLayer.replaceChildren();
      const count = 4;
      for (let i = 0; i < count; i++) {
        const wx = 70 + ((streakT * 110 + i * 70) % 240);
        const wy = 110 + i * 36;
        shape(windLayer, "line", {
          x1: wx,
          y1: wy,
          x2: wx + 22 + windStrength * 34,
          y2: wy,
          stroke: "var(--mech-svg-blue)",
          "stroke-width": 2.5 + windStrength * 2,
          "stroke-linecap": "round",
          opacity: 0.55,
        });
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    onCleanup(() => cancelAnimationFrame(raf));

    const bestBtn = btn("Best Sail Tilt (32°)", () => {
      bladePitch = 32;
      moveHandle(pitchH, 535, 310 - (bladePitch / 85) * 210);
      drawBlades();
      sfx.chime();
      updateTelemetry();
    }, { primary: true });
    const gustBtn = btn("Big Gust!", () => {
      windStrength = 0.95;
      moveHandle(windH, 60 + windStrength * 200, 165);
      sfx.whoosh();
      updateTelemetry();
    });
    ctrlRow(ctx, [bestBtn, gustBtn]);
    moveHandle(windH, 60 + windStrength * 200, 165);
    moveHandle(pitchH, 535, 310 - (bladePitch / 85) * 210);
    drawBlades();
    updateTelemetry();
  }

  // 1.6: Spring Bounce Toy
  function mountSpringBounceToy(ctx) {
    wrapCtx(ctx);
    const { shape, svg, handle, chipGroup, btn, sfx, onCleanup } = ctx;
    const root = svg("Interactive spring pogo bounce toy", "0 0 640 400");
    ctx.stage.append(root);

    let k = 45; // 20 (soft), 45 (medium), 85 (bouncy)
    let y = 0; // displacement from rest (positive = squished down, negative = air!)
    let v = 0;
    let dragging = false;
    let maxHeightCm = 0;
    const floorY = 334;
    const restLen = 115;

    shape(root, "rect", { x: 24, y: 20, width: 592, height: 360, rx: 20, fill: "var(--mech-svg-panel)", stroke: "var(--mech-svg-panel-stroke)" });
    shape(root, "rect", { x: 48, y: floorY, width: 544, height: 24, rx: 8, fill: "#15803d" });

    // Ruler on left
    for (let h = 0; h <= 200; h += 40) {
      const ry = floorY - restLen - 30 - h;
      if (ry < 42) continue;
      shape(root, "line", { x1: 112, y1: ry, x2: 132, y2: ry, stroke: "var(--mech-svg-muted)", "stroke-width": 2 });
      shape(root, "text", { x: 104, y: ry + 4, "text-anchor": "end", "font-size": 11, "font-weight": 800, fill: "var(--mech-svg-muted)" }, `${h} cm`);
    }

    const springEl = shape(root, "path", { fill: "none", stroke: "#d97706", "stroke-width": 5, "stroke-linejoin": "round", "stroke-linecap": "round" });
    const toyG = shape(root, "g", {});
    shape(toyG, "line", { x1: 28, y1: -26, x2: 54, y2: -26, stroke: "#be123c", "stroke-width": 4, "stroke-linecap": "round" });
    shape(toyG, "circle", { cx: 0, cy: -26, r: 30, fill: "#0369a1", stroke: "#0f172a", "stroke-width": 2.5 });
    shape(toyG, "text", { x: 0, y: -17, "text-anchor": "middle", "font-size": 28 }, "🐰");

    const peakLine = shape(root, "line", { x1: 240, y1: floorY - restLen - 30, x2: 420, y2: floorY - restLen - 30, stroke: "#be123c", "stroke-width": 2.5, "stroke-dasharray": "6 4" });
    const hLayer = shape(root, "g", {});

    const pullH = handle(hLayer, 374, floorY - restLen - 26, {
      color: "#be123c",
      r: 13,
      hitR: 28,
      label: "↕",
      pulse: true,
      attrs: { "aria-label": "Squish spring down and release" },
      onDrag: {
        onStart() {
          dragging = true;
          v = 0;
          maxHeightCm = 0;
        },
        onMove(_x, py) {
          const minToyY = floorY - restLen - 20;
          const maxToyY = floorY - 34;
          const clamped = clamp(py + 26, minToyY, maxToyY);
          y = clamped - (floorY - restLen);
          renderGeom();
        },
        onEnd() {
          dragging = false;
          sfx.boing();
        },
      },
    });

    function renderGeom() {
      const restTop = floorY - restLen;
      const toyBottom = restTop + y;
      const springTop = Math.min(floorY - 18, toyBottom);
      const springBot = toyBottom > restTop ? floorY : Math.min(floorY, toyBottom + restLen);
      springEl.setAttribute("d", springPath(320, springBot, 320, springTop, 8, 22));
      toyG.setAttribute("transform", `translate(320, ${toyBottom.toFixed(1)})`);
      moveHandle(pullH, 374, toyBottom - 26);

      const heightCm = Math.max(0, Math.round(-y * 0.9));
      if (heightCm > maxHeightCm) maxHeightCm = heightCm;
      const peakY = clamp(restTop - 30 - maxHeightCm / 0.9, 44, floorY - 40);
      peakLine.setAttribute("y1", peakY.toFixed(1));
      peakLine.setAttribute("y2", peakY.toFixed(1));

      addReadout(ctx, [
        ["Spring Type", k <= 25 ? "Soft Coil" : k <= 55 ? "Medium Coil" : "Super Bouncy"],
        ["Jump Height", `${heightCm} cm`, "var(--mech-svg-blue)"],
        ["Best Peak", `${maxHeightCm} cm`, "var(--mech-svg-coral)"],
      ]);
      ctx.status(
        dragging ? "⬇️ Squishing spring! Let go to BOING!" : heightCm > 25 ? `🐰 Wheee! ${heightCm} cm high!` : "Drag bunny down and let go!",
        heightCm > 25 ? "good" : "",
      );
    }

    let lastT = performance.now();
    let raf = 0;
    const loop = (now) => {
      const dt = Math.min(0.03, (now - lastT) / 1000);
      lastT = now;
      if (!dragging) {
        const sub = 4;
        const h = dt / sub;
        const g = 340; // px/s^2
        for (let s = 0; s < sub; s++) {
          let a = g;
          if (y > 0) {
            // Spring compressed on ground
            a += -k * y * 0.35 - 2.2 * v;
          } else {
            a += -0.15 * v;
          }
          v += a * h;
          y += v * h;
          if (y > restLen - 34) {
            y = restLen - 34;
            if (v > 0) v = -v * 0.5;
          }
        }
        renderGeom();
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    onCleanup(() => cancelAnimationFrame(raf));

    const kChips = chipGroup(
      [
        { value: "22", label: "Soft" },
        { value: "48", label: "Medium" },
        { value: "92", label: "Super" },
      ],
      "48",
      (val) => {
        k = Number(val);
        sfx.pop();
      },
    );
    const bounceBtn = btn("Big Squish & Jump!", () => {
      y = 75;
      v = 0;
      maxHeightCm = 0;
      sfx.boing();
    }, { primary: true });
    ctrlRow(ctx, [kChips, bounceBtn]);
    renderGeom();
  }

  // 1.7: Wheel & Axle Wagon
  function mountWheelAxleWagon(ctx) {
    wrapCtx(ctx);
    const { shape, svg, handle, chipGroup, btn, sfx } = ctx;
    const root = svg("Interactive wheel and axle wagon", "0 0 640 400");
    ctx.stage.append(root);

    let wheelShape = "round"; // "square" | "triangle" | "round"
    let axleRatio = 1.0; // 1.0 (small wheel) | 1.8 (big wheel)
    let wagonX = 180; // 110..500

    shape(root, "rect", { x: 24, y: 20, width: 592, height: 360, rx: 20, fill: "var(--mech-svg-panel)", stroke: "var(--mech-svg-panel-stroke)" });
    shape(root, "rect", { x: 40, y: 292, width: 560, height: 48, rx: 10, fill: "#78350f" });
    shape(root, "line", { x1: 50, y1: 292, x2: 590, y2: 292, stroke: "#d97706", "stroke-width": 4, "stroke-dasharray": "18 12" });

    const wagonLayer = shape(root, "g", {});
    const hLayer = shape(root, "g", {});

    const dragH = handle(hLayer, wagonX + 76, 212, {
      color: "#0369a1",
      r: 14,
      hitR: 28,
      label: "→",
      pulse: true,
      attrs: { "aria-label": "Pull wagon handle across the road" },
      onDrag: {
        onMove: (px) => {
          wagonX = clamp(px - 76, 96, 480);
          render();
        },
      },
    });

    function wheelSVG(cx, cy, r, rotDeg) {
      const g = shape(wagonLayer, "g", { transform: `translate(${cx.toFixed(1)}, ${cy.toFixed(1)}) rotate(${rotDeg.toFixed(1)})`, cursor: "pointer" });
      makeClickable(g, "Tap wheel to switch shape", () => {
        const order = ["square", "triangle", "round"];
        wheelShape = order[(order.indexOf(wheelShape) + 1) % order.length];
        sfx.pop();
        render();
      });
      if (wheelShape === "square") {
        const s = r * 1.45;
        shape(g, "rect", { x: -s / 2, y: -s / 2, width: s, height: s, rx: 3, fill: "#b45309", stroke: "#0f172a", "stroke-width": 2.5 });
      } else if (wheelShape === "triangle") {
        const pts = [];
        for (let i = 0; i < 3; i++) {
          const a = (i * Math.PI * 2) / 3 - Math.PI / 2;
          pts.push(`${(Math.cos(a) * r * 1.15).toFixed(1)},${(Math.sin(a) * r * 1.15).toFixed(1)}`);
        }
        shape(g, "polygon", { points: pts.join(" "), fill: "#6d28d9", stroke: "#0f172a", "stroke-width": 2.5 });
      } else {
        shape(g, "circle", { cx: 0, cy: 0, r, fill: "#047857", stroke: "#0f172a", "stroke-width": 2.5 });
        for (let k = 0; k < 4; k++) {
          const a = (k * Math.PI) / 4;
          shape(g, "line", { x1: -Math.cos(a) * r * 0.85, y1: -Math.sin(a) * r * 0.85, x2: Math.cos(a) * r * 0.85, y2: Math.sin(a) * r * 0.85, stroke: "#d1fae5", "stroke-width": 2.5 });
        }
      }
      shape(g, "circle", { cx: 0, cy: 0, r: 7, fill: "#f8fafc", stroke: "#0f172a", "stroke-width": 2 });
    }

    function render() {
      wagonLayer.replaceChildren();
      const r = wheelShape === "round" ? 22 * axleRatio : 26;
      const rotDeg = ((wagonX - 100) / Math.max(12, r)) * (180 / Math.PI);
      const wobble =
        wheelShape === "square"
          ? Math.abs(Math.sin((rotDeg * Math.PI) / 90)) * 12
          : wheelShape === "triangle"
            ? Math.abs(Math.sin((rotDeg * Math.PI) / 120)) * 17
            : 0;

      const wheelY = 292 - r - wobble * 0.35;
      const bodyY = wheelY - 56;

      // Wagon bed & cargo
      shape(wagonLayer, "rect", { x: wagonX - 58, y: bodyY, width: 120, height: 50, rx: 12, fill: "#be123c", stroke: "#0f172a", "stroke-width": 2.5 });
      shape(wagonLayer, "text", { x: wagonX + 2, y: bodyY + 32, "text-anchor": "middle", "font-size": 24 }, "🧸📦");
      wheelSVG(wagonX - 36, wheelY, r, rotDeg);
      wheelSVG(wagonX + 40, wheelY, r, rotDeg);

      moveHandle(dragH, wagonX + 76, bodyY + 24);

      const effort = wheelShape === "round" ? (axleRatio > 1.4 ? 1.8 : 2.8) : wheelShape === "triangle" ? 8.5 : 10.5;
      const bump = wheelShape === "round" ? "Smooth 0 mm" : wheelShape === "triangle" ? "Very Bumpy!" : "Clunky!";

      callout(ctx, wagonLayer, 320, 62, `Pull Needed: ${effort.toFixed(1)} kg · Ride: ${bump}`, {
        stroke: wheelShape === "round" ? "var(--mech-svg-green)" : "var(--mech-svg-coral)",
        fontSize: 13,
      });

      addReadout(ctx, [
        ["Wheel Shape", wheelShape === "round" ? "Round Circle" : wheelShape === "triangle" ? "Triangle" : "Square Block"],
        ["Wheel Size", axleRatio > 1.4 ? "Big Wheel (1.8×)" : "Standard Wheel"],
        ["Pull Force", `${effort.toFixed(1)} kg`, wheelShape === "round" ? "var(--mech-svg-green)" : "var(--mech-svg-coral)"],
        ["Bumps", bump],
      ]);
      ctx.status(
        wheelShape === "round" ? "⭕ Round wheels roll smoothly with tiny effort!" : "💥 Tap wheels or choose Round to stop bumping!",
        wheelShape === "round" ? "good" : "warn",
      );
    }

    const shapeChips = chipGroup(
      [
        { value: "square", label: "Square" },
        { value: "triangle", label: "Triangle" },
        { value: "round", label: "Round!" },
      ],
      "round",
      (v) => {
        wheelShape = v;
        sfx.pop();
        render();
      },
    );
    const sizeBtn = btn("Toggle Big Wheels", () => {
      axleRatio = axleRatio > 1.4 ? 1.0 : 1.75;
      sfx.chime();
      render();
    });
    ctrlRow(ctx, [shapeChips, sizeBtn]);
    render();
  }

  // 1.8: Flywheel Spin (Rotational Momentum Play)
  function mountFlywheelSpin(ctx) {
    wrapCtx(ctx);
    const { shape, svg, handle, chipGroup, btn, sfx, onCleanup } = ctx;
    const root = svg("Interactive flywheel spinning toy", "0 0 640 400");
    ctx.stage.append(root);

    let rimMode = "heavy"; // "light" | "heavy"
    let omega = 6.5; // rad/s
    let theta = 0;
    let cordPull = 0;

    shape(root, "rect", { x: 24, y: 20, width: 592, height: 360, rx: 20, fill: "var(--mech-svg-panel)", stroke: "var(--mech-svg-panel-stroke)" });
    // Stand
    shape(root, "polygon", { points: "220,342 290,200 350,200 420,342", fill: "var(--mech-svg-panel-alt)", stroke: "var(--mech-svg-axis)", "stroke-width": 3 });
    shape(root, "rect", { x: 180, y: 334, width: 280, height: 18, rx: 8, fill: "#475569" });

    const wheelG = shape(root, "g", { transform: "translate(320, 185)" });
    const cordLine = shape(root, "line", { x1: 320, y1: 185, x2: 470, y2: 185, stroke: "#b45309", "stroke-width": 4, "stroke-linecap": "round" });
    const hLayer = shape(root, "g", {});

    function drawWheel() {
      wheelG.replaceChildren();
      const rimThick = rimMode === "heavy" ? 26 : 9;
      shape(wheelG, "circle", { cx: 0, cy: 0, r: 108, fill: "none", stroke: rimMode === "heavy" ? "#b45309" : "#0369a1", "stroke-width": rimThick });
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3;
        shape(wheelG, "line", { x1: 0, y1: 0, x2: Math.cos(a) * 100, y2: Math.sin(a) * 100, stroke: "#475569", "stroke-width": 5 });
      }
      shape(wheelG, "circle", { cx: 0, cy: 0, r: 18, fill: "#0f172a" });
      shape(wheelG, "circle", { cx: 88, cy: 0, r: 8, fill: "#facc15", stroke: "#0f172a", "stroke-width": 2 });
    }

    const pullH = handle(hLayer, 490, 185, {
      color: "#be123c",
      r: 14,
      hitR: 28,
      label: "→",
      pulse: true,
      attrs: { "aria-label": "Pull ripcord to spin flywheel" },
      onDrag: {
        onMove: (px) => {
          cordPull = clamp(px - 360, 10, 210);
          cordLine.setAttribute("x2", (360 + cordPull).toFixed(1));
          moveHandle(pullH, 360 + cordPull, 185);
        },
        onEnd: () => {
          const inertia = rimMode === "heavy" ? 2.4 : 0.7;
          omega = clamp(omega + (cordPull / 24) / Math.sqrt(inertia), 0, 18);
          cordPull = 0;
          cordLine.setAttribute("x2", "450");
          moveHandle(pullH, 450, 185);
          sfx.whoosh();
        },
      },
    });

    let lastT = performance.now();
    let raf = 0;
    const tick = (now) => {
      const dt = Math.min(0.05, (now - lastT) / 1000);
      lastT = now;
      const inertia = rimMode === "heavy" ? 2.8 : 0.75;
      const dragCoeff = 0.42;
      omega = Math.max(0, omega - (dragCoeff / inertia) * omega * dt - 0.08 * dt);
      theta = (theta + omega * dt * 57.3) % 360;
      wheelG.setAttribute("transform", `translate(320, 185) rotate(${theta.toFixed(1)})`);

      const rpm = (omega * 60) / (Math.PI * 2);
      const energy = 0.5 * inertia * omega * omega;
      addReadout(ctx, [
        ["Rim Weight", rimMode === "heavy" ? "Heavy Brass Rim" : "Light Rim"],
        ["Spin Speed", `${rpm.toFixed(0)} RPM`, "var(--mech-svg-blue)"],
        ["Stored Energy", `${energy.toFixed(1)} J`, "var(--mech-svg-green)"],
        ["Coast Time", rimMode === "heavy" ? "Long Glide!" : "Stops Fast"],
      ]);
      ctx.status(
        omega > 1.5
          ? `💫 Spinning ${rpm.toFixed(0)} RPM — ${rimMode === "heavy" ? "heavy rim glides smoothly!" : "light rim slows down fast!"}`
          : "Pull the red cord → to spin the flywheel!",
        omega > 1.5 ? "good" : "",
      );
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    onCleanup(() => cancelAnimationFrame(raf));

    const rimChips = chipGroup(
      [
        { value: "light", label: "Light Rim" },
        { value: "heavy", label: "Heavy Brass Rim" },
      ],
      "heavy",
      (v) => {
        rimMode = v;
        drawWheel();
        sfx.pop();
      },
    );
    const spinBtn = btn("Ripcord Spin!", () => {
      omega = rimMode === "heavy" ? 11.5 : 14.0;
      sfx.whoosh();
    }, { primary: true });
    ctrlRow(ctx, [rimChips, spinBtn]);
    drawWheel();
    cordLine.setAttribute("x2", "450");
    moveHandle(pullH, 450, 185);
  }

  const unit1Chapters = [
    {
      id: "levers-balance",
      tier: "3-6",
      icon: "⚖️",
      title: "Levers & Balance",
      prompt: "Drag weights onto the notches and slide the pivot to balance the beam!",
      speech: {
        en: "Place weights and move the pivot to balance the seesaw!",
        fr: "Place les poids et déplace le pivot pour équilibrer la balançoire !",
        zh: "把砝码放到横梁上，移动支点让跷跷板平衡！",
        yue: "將砝碼放上橫樑，郁動支點令搖搖板平衡！",
      },
      biggerIdea: {
        summary:
          "A lever balances when turning force (torque) on the left equals turning force on the right. A light weight far from the pivot can balance a heavy weight close to the pivot!",
        formula: "τ = Σ (rᵢ × Fᵢ) = 0   where rᵢ = xᵢ − x_pivot",
        note: "Model assumes a rigid, massless beam with discrete notch positions and static equilibrium check within ±0.05 kg·u.",
      },
      mount: mountLeversBalance,
    },
    {
      id: "gear-ratios",
      tier: "3-6",
      icon: "⚙️",
      title: "Gears & Ratios",
      prompt: "Tap gears to swap teeth (8T / 16T / 24T) and spin the crank handle!",
      speech: {
        en: "Snap different sized gears and turn the crank to watch speeds change!",
        fr: "Change la taille des engrenages et tourne la manivelle pour voir la vitesse changer !",
        zh: "更换不同齿数的齿轮，转动摇柄看看转速怎么变化！",
        yue: "換唔同大細嘅齒輪，轉動手柄睇下轉速點變！",
      },
      biggerIdea: {
        summary:
          "Meshing gears always spin in opposite directions. A small gear driving a big gear slows down speed but multiplies turning force (torque).",
        formula: "ω_out / ω_in = (−1)^(n−1) × (N_in / N_out)",
        note: "Each tooth pitch is identical (module m = 4.2 px) so 8T, 16T, and 24T gears mesh cleanly when center distances equal (R₁ + R₂).",
      },
      mount: mountGearRatios,
    },
    {
      id: "pulley-bucket-lift",
      tier: "3-6",
      icon: "🧺",
      title: "Pulley Bucket Lift",
      prompt: "Pull the red rope handle downward to hoist the snack basket up to the treehouse!",
      speech: {
        en: "Pull the rope down to lift the heavy basket up to the treehouse!",
        fr: "Tire la corde vers le bas pour hisser le panier jusqu’à la cabane !",
        zh: "往下拉动绳子，把重重的小篮子吊到树屋上去！",
        yue: "向下拉條繩，將重重嘅籃吊上去樹屋啦！",
      },
      biggerIdea: {
        summary:
          "A pulley lets you pull down using your body weight instead of lifting straight up. Adding a second pulley shares the basket's weight across two ropes!",
        formula: "F_pull = W / n_ropes",
        note: "Assumes ideal frictionless sheaves; with 2 supporting strands you pull half as hard for twice the rope distance.",
      },
      mount: mountPulleyBucketLift,
    },
    {
      id: "ramp-wedge-push",
      tier: "3-6",
      icon: "🔺",
      title: "Ramp & Wedge Push",
      prompt: "Tilt the wooden ramp lower or slide the wedge under the heavy log to lift it easily!",
      speech: {
        en: "Make the ramp gentle or slide the wedge to lift heavy toys easily!",
        fr: "Adoucis la pente ou glisse le coin pour soulever facilement les objets lourds !",
        zh: "把斜坡放平缓些，或者推入木楔，轻松抬起大重物！",
        yue: "將斜坡放平啲，或者推入木楔，輕鬆舉起重物！",
      },
      biggerIdea: {
        summary:
          "A gentle ramp spreads an uphill climb over a longer path, so your hands push with much less force. A wedge is a moving ramp you slide underneath!",
        formula: "F_push = m g sin(θ)   |   MA_wedge = L / h",
        note: "Frictionless inclined-plane model; real wooden ramps add a small μ N sliding resistance.",
      },
      mount: mountRampWedgePush,
    },
    {
      id: "windmill-blades",
      tier: "3-6",
      icon: "🌬️",
      title: "Windmill Blades",
      prompt: "Drag the wind gust closer and tilt the sails to spin fast and grind flour bags!",
      speech: {
        en: "Blow wind across the tilted sails to spin the windmill and grind flour!",
        fr: "Fais souffler le vent sur les pales inclinées pour faire tourner le moulin !",
        zh: "调节风力和风车扇叶倾角，看看怎样转得最快、磨出最多面粉！",
        yue: "調較風力同風車葉角度，睇下點樣轉得最快磨最多麵粉！",
      },
      biggerIdea: {
        summary:
          "Flat sails facing straight into the wind only push backward, while tilted sails slice the breeze sideways to spin the windmill wheel!",
        formula: "τ_sail ∝ v_wind² sin(2β)",
        note: "Idealized blade-element torque curve; real windmill sails twist along their span for uniform lift.",
      },
      mount: mountWindmillBlades,
    },
    {
      id: "spring-bounce-toy",
      tier: "3-6",
      icon: "🐰",
      title: "Spring Bounce Toy",
      prompt: "Squish the spring bunny down and let go to see how coils store bouncy energy!",
      speech: {
        en: "Push the spring toy down and let go to see it leap high!",
        fr: "Écrase le jouet à ressort et lâche-le pour le voir bondir !",
        zh: "把弹簧小兔往下压紧再松手，看看弹性势能把它弹多高！",
        yue: "將彈簧兔仔撳低再放手，睇下彈力將佢彈幾高！",
      },
      biggerIdea: {
        summary:
          "Squishing a spring stores elastic energy like a coiled muscle. Stiffer coils push back harder and launch the bunny higher!",
        formula: "F_spring = k x   and   E_spring = ½ k x²",
        note: "Piecewise linear Hookean contact spring with air damping and floor contact restitution.",
      },
      mount: mountSpringBounceToy,
    },
    {
      id: "wheel-axle-wagon",
      tier: "3-6",
      icon: "🛒",
      title: "Wheel & Axle Wagon",
      prompt: "Tap the wheels to swap squares, triangles, or round circles and pull the wagon!",
      speech: {
        en: "Try square, triangle, and round wheels to see why round wheels roll smoothly!",
        fr: "Essaie des roues carrées, triangulaires ou rondes pour sentir la différence !",
        zh: "试试方形、三角形和圆形轮子，看看为什么圆形车轮最省力最平稳！",
        yue: "試下正方形、三角形同圓形車轆，睇下點解圓轆最順最省力！",
      },
      biggerIdea: {
        summary:
          "A round wheel keeps its center axle at the exact same height as it turns, so the wagon glides smoothly instead of lifting up and clunking down on every corner!",
        formula: "r(θ) = const   (Constant Axle Height)",
        note: "Compares constant-radius rolling vs polygonal corner-lift bumps on a flat roadbed.",
      },
      mount: mountWheelAxleWagon,
    },
    {
      id: "flywheel-spin",
      tier: "3-6",
      icon: "💫",
      title: "Flywheel Spin",
      prompt: "Pull the starter cord to spin a light rim vs heavy brass rim—which glides longer?",
      speech: {
        en: "Pull the cord to spin the wheel and see how a heavy rim keeps spinning longer!",
        fr: "Tire la ficelle et observe pourquoi une jante lourde tourne beaucoup plus longtemps !",
        zh: "拉动绳子转动飞轮，比比轻轮圈和重铜轮圈谁滑行得更久！",
        yue: "拉動拉繩轉動飛輪，比較輕輪圈同重銅輪圈邊個滑行得耐啲！",
      },
      biggerIdea: {
        summary:
          "Putting heavy metal on the outside rim makes a wheel harder to start, but once spinning it stores huge rotational momentum and coasts for a long time!",
        formula: "I = m R²     E_rot = ½ I ω²",
        note: "Models viscous bearing drag dω/dt = −(c/I)ω + small dry friction term.",
      },
      mount: mountFlywheelSpin,
    },
  ];

  window.BabyMechUnit1Chapters = unit1Chapters;

  const units = [
    {
      id: "u1-wonder-machines",
      level: "3-6",
      course: "Wonder & Simple Play Machines",
      title: "Unit 1 · Levers, Gears, Pulleys & Wheels",
      shortTitle: "Unit 1 · 3–6 Play",
      icon: "⚖️",
      script: "units/u1-wonder-machines.js",
      chapters: unit1Chapters.map((c) => ({
        id: c.id,
        tier: c.tier,
        title: c.title,
        icon: c.icon,
        prompt: c.prompt,
        formula: c.biggerIdea?.formula || "",
      })),
    },
    {
      id: "u2-simple-mechanisms",
      level: "7-12",
      course: "Mechanisms & Mechanical Advantage",
      title: "Unit 2 · Trains, Linkages, Cams & Clutches",
      shortTitle: "Unit 2 · 7–12",
      icon: "⛓️",
      script: "units/u2-simple-mechanisms.js",
      chapters: [
        { id: "pulleys-advantage", tier: "7-12", title: "Pulleys & Advantage", icon: "⛓️", prompt: "Switch pulley rigging (1×, 2×, 4×) and pull the rope handle downward!", formula: "F_pull = W / n,  d_rope = n · h" },
        { id: "compound-gear-trains", tier: "7-12", title: "Compound Gear Trains", icon: "⚙️", prompt: "Swap stage-1 and stage-2 gears on stacked shafts to multiply ratio up to 9×!", formula: "R_total = (N₂/N₁) × (N₄/N₃)" },
        { id: "four-bar-linkage", tier: "7-12", title: "4-Bar Linkage & Couplers", icon: "🔗", prompt: "Drag the crank pin and rocker pivot to test Grashof rotation & trace the coupler!", formula: "s + l ≤ p + q  (Grashof Law)" },
        { id: "screw-thread-pitch", tier: "7-12", title: "Screw Thread Pitch Jack", icon: "🔩", prompt: "Drag wrench length & thread pitch to lift a heavy car frame with tiny hand force!", formula: "MA = 2π R / p" },
        { id: "cam-follower-profiles", tier: "7-12", title: "Cam & Follower Profiles", icon: "🥚", prompt: "Switch egg, heart, or snail cam and spin the shaft to plot follower lift!", formula: "y(θ) = r(θ) − r_base" },
        { id: "friction-clutch-grip", tier: "7-12", title: "Friction Clutch Grip", icon: "💿", prompt: "Press clutch plates together and test dry vs oiled pads to stop drive slip!", formula: "τ_max = μ F_N R_eff" },
        { id: "center-of-mass-tipper", tier: "7-12", title: "Center-of-Mass Tipper", icon: "🚚", prompt: "Slide the cargo box high or tilt the ramp until the plumb line crosses the wheels!", formula: "tan(θ_tip) = (w/2) / h_CM" },
        { id: "bicycle-chain-ratios", tier: "7-12", title: "Bicycle Chain Ratios", icon: "🚲", prompt: "Shift front chainring & rear cog teeth to climb steep hills or sprint on flat road!", formula: "v = ω_crank (N_front / N_rear) R_wheel" },
      ],
    },
    {
      id: "u3-hs-mechanics-thermo",
      level: "hs",
      course: "Statics, Dynamics, Fluids & Thermo",
      title: "Unit 3 · Statics, Stress, Fluids & Heat Engines",
      shortTitle: "Unit 3 · HS",
      icon: "📈",
      script: "units/u3-hs-mechanics-thermo.js",
      chapters: [
        { id: "statics-equilibrium", tier: "hs", title: "Statics Free-Body Equilibrium", icon: "🪧", prompt: "Drag left & right cable anchor points to balance ΣFₓ = 0 and ΣFᵧ = 0 on the sign!", formula: "T₁ cos θ₁ = T₂ cos θ₂,  T₁ sin θ₁ + T₂ sin θ₂ = W" },
        { id: "torque-rotational-inertia", tier: "hs", title: "Torque & Inertia I = Σmr²", icon: "🏋️", prompt: "Slide brass weights inward like an ice skater to see I drop and spin speed jump!", formula: "I = Σ mᵢ rᵢ²,  L = I ω = const" },
        { id: "stress-strain", tier: "hs", title: "Stress, Strain & Young's E", icon: "📈", prompt: "Pick a material and drag the hydraulic grip rightward to stretch it to fracture!", formula: "σ = F/A = E ε" },
        { id: "spring-damper", tier: "hs", title: "Hooke's Energy & Damper", icon: "🌀", prompt: "Drag the hanging mass down and release to watch spring energy & oil damping!", formula: "m x'' + c x' + k x = 0,  E = ½mv² + ½kx²" },
        { id: "projectile-flywheel-conservation", tier: "hs", title: "Flywheel & Catapult Energy", icon: "🎯", prompt: "Spin the flywheel to wind the catapult and launch the ball over the castle wall!", formula: "½ I ω² = ½ m v² + m g h" },
        { id: "bernoulli-airfoil", tier: "hs", title: "Bernoulli Venturi & Airfoil", icon: "✈️", prompt: "Drag the airfoil pitch handle to change angle of attack — watch lift & stall!", formula: "P + ½ρv² = const,  C_L ≈ 2π sin(α)" },
        { id: "ideal-gas-piston", tier: "hs", title: "Ideal Gas PV = nRT Piston", icon: "🧪", prompt: "Drag the piston to squeeze gas molecules or warm the burner—watch pressure soar!", formula: "P V = n R T" },
        { id: "thermo-cycles", tier: "hs", title: "Carnot & Otto Heat Engines", icon: "🔥", prompt: "Drag the cycle phase handle or switch Carnot vs Otto to integrate work on the P-V loop!", formula: "W = ∮ P dV,  η_Otto = 1 − 1/r^{γ−1}" },
      ],
    },
    {
      id: "u4-ug-solid-fluid-thermo",
      level: "ug",
      course: "Mechanics of Materials, Machine Design & Thermofluids",
      title: "Unit 4 · Mohr's Circle, Beams, Buckling & Cycles",
      shortTitle: "Unit 4 · UG",
      icon: "🎯",
      script: "units/u4-ug-solid-fluid-thermo.js",
      chapters: [
        { id: "mohrs-circle", tier: "ug", title: "Mohr's Circle & Von Mises", icon: "🎯", prompt: "Drag σₓ, σᵧ, and τₓᵧ handles on the element to rotate Mohr's Circle & test Von Mises!", formula: "σ₁,₂ = (σₓ+σᵧ)/2 ± √[((σₓ−σᵧ)/2)² + τₓᵧ²]" },
        { id: "beam-bending-deflection", tier: "ug", title: "Beam Bending M(x) & w(x)", icon: "🌉", prompt: "Drag the bridge load along the beam to inspect Shear V(x), Moment M(x) & deflection!", formula: "EI w''''(x) = q(x),  M(x) = EI w''(x)" },
        { id: "euler-column-buckling", tier: "ug", title: "Column Euler Buckling P_cr", icon: "🏛️", prompt: "Push axial compression down past P_cr and swap Pinned vs Fixed end supports!", formula: "P_cr = π² E I / (K L)²" },
        { id: "planetary-epicyclic-gears", tier: "ug", title: "Planetary Epicyclic Gears", icon: "🪐", prompt: "Lock Sun, Carrier, or Ring and spin the input shaft to verify Willis gear ratios!", formula: "(ω_R − ω_C)/(ω_S − ω_C) = −N_S / N_R" },
        { id: "vibration-resonance-transmissibility", tier: "ug", title: "Resonance & Transmissibility", icon: "📡", prompt: "Sweep frequency ratio r = ω/ωₙ past √2 to cross from amplification into isolation!", formula: "TR = √[(1 + (2ζr)²)/((1 − r²)² + (2ζr)²)]" },
        { id: "reynolds-moody-friction", tier: "ug", title: "Reynolds & Moody Friction", icon: "💧", prompt: "Drag flow speed past Re = 2300 and roughen pipe walls to read Moody friction f!", formula: "Re = ρVD/μ,  f_lam = 64/Re" },
        { id: "heat-conduction-fin", tier: "ug", title: "Heat Conduction Fin & R_th", icon: "🌡️", prompt: "Drag fin length L and pick Copper vs Steel to compare temperature decay & fin efficiency!", formula: "θ(x)/θ₀ = cosh(m(L−x))/cosh(mL)" },
        { id: "brayton-rankine-cycles", tier: "ug", title: "Brayton & Rankine Cycles", icon: "⚡", prompt: "Drag compressor pressure ratio r_p or boiler superheat on the T-s cycle diagram!", formula: "η_Brayton = 1 − r_p^{−(γ−1)/γ}" },
        { id: "fatigue-sn-miner", tier: "ug", title: "Fatigue S-N & Miner's Rule", icon: "📉", prompt: "Drag cyclic stress amplitude on the S-N curve and stack load blocks until Σ nᵢ/Nᵢ ≥ 1!", formula: "D = Σ (nᵢ / Nᵢ) ≥ 1,  σ_a = σ'_f (2N)^b" },
      ],
    },
    {
      id: "u5-ms-computational-continuum",
      level: "ms",
      course: "Finite Elements, Continuum & Compressible Flow",
      title: "Unit 5 · FEM, Timoshenko, Boundary Layers & SIMP",
      shortTitle: "Unit 5 · MS",
      icon: "🧩",
      script: "units/u5-ms-computational-continuum.js",
      chapters: [
        { id: "truss-joints", tier: "ms", title: "FEM Truss [K]{u}={F}", icon: "📐", prompt: "Drag the load arrow across the truss joints to inspect axial forces & elastic deflections!", formula: "[K]{u} = {F},  σ = E (u_j − u_i)/L" },
        { id: "timoshenko-shear-beam", tier: "ms", title: "Timoshenko Shear Beams", icon: "📏", prompt: "Drag beam thickness h/L from slender to stubby to see shear deformation exceed Euler theory!", formula: "w = PL³/(3EI) + PL/(κGA)" },
        { id: "modal-vibrations", tier: "ms", title: "Lagrangian 2-DOF Modes & TMD", icon: "〰️", prompt: "Drag the shaker frequency ω along the FRF plot to excite Mode 1, Mode 2, or engage TMD!", formula: "([K] − ω²[M] + iω[C]) X = F" },
        { id: "blasius-boundary-layer", tier: "ms", title: "Blasius Boundary Layer", icon: "🌊", prompt: "Drag downstream plate station x to watch laminar boundary thickness δ(x) grow as √x!", formula: "2f''' + f f'' = 0,  δ_{99} ≈ 5.0 √(νx/U)" },
        { id: "supersonic-laval-nozzle", tier: "ms", title: "Supersonic de Laval Nozzle", icon: "🚀", prompt: "Lower back pressure P_b/P₀ to push the normal shock wave out of the diverging nozzle!", formula: "dA/A = (M² − 1) du/u" },
        { id: "viscoelastic-maxwell-kv", tier: "ms", title: "Viscoelastic Maxwell vs KV", icon: "🍯", prompt: "Pull the stress/strain step handle to compare Maxwell relaxation vs Kelvin-Voigt creep!", formula: "σ + (η/E)σ̇ = η ε̇  |  σ = Eε + ηε̇" },
        { id: "fracture-mechanics-ki", tier: "ms", title: "Fracture Mechanics K_I", icon: "⚡", prompt: "Grow the crack length a or pull remote stress σ toward critical toughness K_Ic!", formula: "K_I = Y σ √(π a) ≥ K_{Ic}" },
        { id: "topology-fem", tier: "ms", title: "SIMP Topology & Chaos Lab", icon: "🧩", prompt: "Carve 6×4 SIMP FEM density blocks to stiffen the bracket, or test Double Pendulum chaos!", formula: "min C = fᵀu  s.t.  E(ρ) = ρ^p E₀,  V ≤ 0.5 V₀" },
      ],
    },
    {
      id: "u6-nonlinear-multiphysics",
      level: "ms",
      course: "Nonlinear Solids, Lubrication, Rotor & Multiphysics",
      title: "Unit 6 · Hyperelasticity, Duffing, LBM & MEMS",
      shortTitle: "Unit 6 · MS/PhD",
      icon: "🌀",
      script: "units/u6-nonlinear-multiphysics.js",
      chapters: [
        { id: "mooney-rivlin-hyperelastic", tier: "ms", title: "Mooney-Rivlin Hyperelasticity", icon: "🎈", prompt: "Stretch the elastomer sample up to λ = 4× to compare Neo-Hookean vs Mooney-Rivlin upturn!", formula: "W = C₁₀(I₁ − 3) + C₀₁(I₂ − 3)" },
        { id: "duffing-nonlinear-jump", tier: "ms", title: "Nonlinear Duffing Jump", icon: "〰️", prompt: "Sweep frequency up then back down to witness bistable hardening jump hysteresis!", formula: "x'' + 2ζx' + x + βx³ = F cos(ωt)" },
        { id: "ehl-bearing-film", tier: "ms", title: "EHL Bearing Film Spike", icon: "🛢️", prompt: "Drag shaft speed and bearing load to watch the Petrusevich pressure spike & film nip!", formula: "d/dx (h³/(12η) dP/dx) = u dh/dx" },
        { id: "acoustic-structure-coupling", tier: "ms", title: "Acoustic-Structure Coupling", icon: "🔊", prompt: "Tune plate stiffness & cavity depth to watch coupled modes repel and split!", formula: "([K_s]−ω²[M_s])u = [C]p,  ([K_a]−ω²[M_a])p = −ω²[C]ᵀu" },
        { id: "rotordynamics-campbell", tier: "phd", title: "Rotordynamics Campbell Whirl", icon: "🌪️", prompt: "Drag shaft spin Ω across forward/backward gyroscopic whirl lines to avoid critical speeds!", formula: "M q̈ + (C + Ω G) q̇ + K q = F(Ω)" },
        { id: "plasticity-tresca-mises", tier: "phd", title: "Tresca vs von Mises Yield", icon: "🛡️", prompt: "Drag principal stress (σ₁, σ₂) outside the yield locus to watch plastic flow normality!", formula: "max|σᵢ−σⱼ| ≤ σ_y  vs  √(σ₁²−σ₁σ₂+σ₂²) ≤ σ_y" },
        { id: "lattice-boltzmann-flow", tier: "phd", title: "Lattice-Boltzmann 2D Flow", icon: "🌀", prompt: "Drag the cylinder obstacle inside the live D2Q9 LBM tunnel to shed Kármán vortices!", formula: "fᵢ(x+cᵢ, t+1) = fᵢ − (fᵢ − fᵢ^{eq})/τ" },
        { id: "mems-electrostatic-pullin", tier: "phd", title: "MEMS Electrostatic Pull-In", icon: "🔬", prompt: "Dial bias voltage V toward V_PI to snap the micro-beam across the 2d/3 instability cliff!", formula: "V_PI = √(8 k d³ / (27 ε₀ A))" },
      ],
    },
    {
      id: "u7-phd-continuum-frontiers",
      level: "phd",
      course: "Doctoral Continuum Mechanics & Smart Materials",
      title: "Unit 7 · Auxetics, Homogenization, Phase-Field & Cosserat",
      shortTitle: "Unit 7 · PhD",
      icon: "🔬",
      script: "units/u7-phd-continuum-frontiers.js",
      chapters: [
        { id: "cosserat-auxetic-metamaterials", tier: "phd", title: "Cosserat & Auxetic Lattice", icon: "🧬", prompt: "Invert the honeycomb re-entrant angle θ < 0 so stretching axially expands sideways (ν < 0)!", formula: "σ_ij ≠ σ_ji,  ν = −ε_lat / ε_ax < 0" },
        { id: "composite-homogenization", tier: "phd", title: "Composite Homogenization", icon: "🧱", prompt: "Drag fiber volume fraction v_f and fiber angle θ across Voigt, Reuss & Mori-Tanaka bounds!", formula: "C_eff = ⟨C : A⟩,  E_Reuss ≤ E_MT ≤ E_Voigt" },
        { id: "hertzian-signorini-contact", tier: "phd", title: "Hertz & Signorini Contact", icon: "🔵", prompt: "Press the rigid cylinder into the elastic half-space and inspect gap-pressure complementarity!", formula: "p(x) = p₀√(1 − x²/a²),  g ≥ 0, p ≥ 0, g·p = 0" },
        { id: "les-smagorinsky-turbulence", tier: "phd", title: "LES Smagorinsky Cascade", icon: "🌪️", prompt: "Drag filter width Δ and Smagorinsky C_s on the live eddy canvas to shift eddy viscosity ν_t!", formula: "ν_t = (C_s Δ)² |S̄|,  τ_ij^d = −2 ν_t S̄_ij" },
        { id: "piezoelectric-energy-harvester", tier: "phd", title: "Piezoelectric Harvester", icon: "⚡", prompt: "Tune shaker frequency & load resistor R_L to match electromechanical impedance for peak power!", formula: "P = V² / R_L,  [M]ü + [K]u − Θ V = F" },
        { id: "phase-field-fracture", tier: "phd", title: "Phase-Field Damage Fracture", icon: "🧩", prompt: "Pull the notched plate handle past critical load to propagate smooth phase-field crack d(x)!", formula: "Ψ(ε, d) = g(d)Ψ⁺ + Ψ⁻ + G_c(d²/2ℓ + ℓ|∇d|²/2)" },
        { id: "sma-superelastic-hysteresis", tier: "phd", title: "SMA Superelastic Hysteresis", icon: "🔁", prompt: "Stretch the Nitinol wire and shift temperature T across A_f to trace the superelastic flag loop!", formula: "σ_Ms(T) = σ₀ + C_M(T − M_s)" },
        { id: "soft-pneumatic-cosserat-rod", tier: "phd", title: "Soft Robot Cosserat Rod", icon: "🐙", prompt: "Inflate left vs right pneumatic bellows & hang a tip payload to solve Cosserat rod bending!", formula: "r' = R e₃,  R' = R û,  n' + f = 0,  m' + r'×n = 0" },
      ],
    },
    {
      id: "u8-extra-case-studies",
      level: "phd",
      course: "Extra Material · Engineering Case Studies & Challenge Labs",
      title: "Unit 8 · Extra Material: Escapements, F1, SpaceX & Alvin",
      shortTitle: "Unit 8 · Extra",
      icon: "🌟",
      isExtra: true,
      script: "units/u8-extra-case-studies.js",
      chapters: [
        { id: "swiss-escapement-anchor", tier: "3-6", isExtra: true, title: "Case Study: Swiss Escapement", icon: "🕰️", prompt: "Slide the pendulum bob up or down to make the Swiss anchor tick-tock in steady rhythm!", formula: "T = 2π √(L / g)" },
        { id: "turbofan-bypass-cooling", tier: "7-12", isExtra: true, title: "Case Study: Turbofan Cooling", icon: "✈️", prompt: "Drag bypass ratio & cooling air flow to boost quiet thrust without melting turbine blades!", formula: "F = ṁ_bypass Δv_b + ṁ_core Δv_c" },
        { id: "f1-front-wing-ground-effect", tier: "hs", isExtra: true, title: "Case Study: F1 Ground Effect", icon: "🏎️", prompt: "Lower the Formula-1 front wing toward the asphalt for massive downforce—without stalling!", formula: "C_L ∝ 1 / (h/c + 0.08)  (pre-choke)" },
        { id: "challenge-lighten-ibeam", tier: "hs", isExtra: true, title: "Challenge: Lighten I-Beam 40%", icon: "🏆", prompt: "Trim web & flange dimensions to drop mass by ≥ 40% while keeping bending stress below yield!", formula: "σ_max = M c / I ≤ σ_y,  Mass ≤ 0.60 M₀" },
        { id: "spacex-grid-fin-aerodynamics", tier: "ug", isExtra: true, title: "Case Study: SpaceX Grid Fins", icon: "🚀", prompt: "Steer the titanium lattice fin across Mach 0.5 → 4.0 to see transonic shock choking!", formula: "C_D(M) peak near M ≈ 1.05,  L = ½ρv² S C_N sin δ" },
        { id: "origami-compliant-flexure", tier: "ug", isExtra: true, title: "Frontier: Origami Flexure", icon: "🦢", prompt: "Drag the compliant actuator to snap a bistable origami flexure hinge between two stable states!", formula: "U(θ) = ½ k_t(θ − θ₀)² + ½ k_a(L(θ) − L₀)²" },
        { id: "wind-turbine-betz-limit", tier: "ms", isExtra: true, title: "Case Study: Betz 16/27 Limit", icon: "🌬️", prompt: "Drag axial induction factor a toward 1/3 to hit the exact 59.3% Betz wind power ceiling!", formula: "C_p = 4 a (1 − a)²,  C_{p,max} = 16/27 ≈ 59.26%" },
        { id: "involute-gear-undercutting", tier: "ms", isExtra: true, title: "Frontier: Involute Undercutting", icon: "⌚", prompt: "Shrink pinion tooth count N below 2/sin²φ to watch the involute root undercut!", formula: "N_min = 2 / sin²(φ)  (17T at 20°)" },
        { id: "alvin-sphere-buckling", tier: "phd", isExtra: true, title: "Case Study: Alvin Titanium Sphere", icon: "🌊", prompt: "Dive Alvin down to 6,500 m and tune wall thickness t/R against yield & shell buckling!", formula: "P_cr = 2 E (t/R)² / √(3(1 − ν²))" },
      ],
    },
  ];

  const hadChapterParam = new URLSearchParams(location.search).has("chapter");
  const initialUrl = location.pathname + location.search + location.hash;

  S.create({
    id: "mechanical",
    title: "Machine Studio",
    icon: "⚙️",
    subtitle: "66 interactive labs from seesaw play to Mohr's circle, FEM, LBM & Alvin buckling.",
    help: "Drag glowing handles, tap gears & blocks, and test real machines from age 3 balance beams to PhD continuum mechanics.",
    units,
    initialChapters: unit1Chapters,
  });

  if (!hadChapterParam) {
    try {
      history.replaceState(history.state, "", initialUrl);
    } catch {}
  }
})();
