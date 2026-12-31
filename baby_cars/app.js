/* Car Garage · Automotive, EV & Vehicle Dynamics Workbench — 68 chapters across 8 units. */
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

  function wrapCtx(ctx) {
    if (ctx._carsWrapped) return ctx;
    const origShape = ctx.shape;
    ctx.shape = (parent, tag, attrs, text) =>
      origShape(
        parent,
        tag,
        tag === "text" ? { fill: "var(--car-svg-ink)", ...(attrs || {}) } : attrs,
        text,
      );
    const origStatus = ctx.status;
    ctx.status = (msg, tone = "") => {
      const s = String(msg || "");
      origStatus(s.length > 78 ? s.slice(0, 77) + "…" : s, tone);
    };
    ctx._carsWrapped = true;
    return ctx;
  }

  function moveHandle(g, x, y, color = null) {
    if (!g || !Number.isFinite(x) || !Number.isFinite(y)) return;
    if (g.hasAttribute("transform") && g.querySelector("circle[cx='0']")) {
      g.setAttribute("transform", `translate(${x.toFixed(1)},${y.toFixed(1)})`);
      return;
    }
    const circles = g.querySelectorAll("circle");
    if (circles.length && !g.getAttribute("transform")) {
      for (const c of circles) {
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
      }
    } else {
      g.setAttribute("transform", `translate(${x.toFixed(1)},${y.toFixed(1)})`);
    }
  }

  function setReadout(ctx, rows) {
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
    const row = ctx.E("div", { class: "car-ctrl-row" }, nodes);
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

  function makeClip(ctx, svg, id, x = 24, y = 16, width = 592, height = 368, rx = 14) {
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
        bg: "var(--car-svg-panel)",
        stroke: "var(--car-svg-panel-stroke)",
        color: "var(--car-svg-ink)",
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
        fill: opts.color || "var(--car-svg-ink)",
      },
      text,
    );
  }

  function makeSvgButton(el, label, onActivate) {
    el.setAttribute("role", "button");
    el.setAttribute("tabindex", "0");
    if (label) el.setAttribute("aria-label", label);
    el.classList.add("car-svg-btn");
    el.addEventListener("click", (e) => {
      e.stopPropagation();
      onActivate(e);
    });
    el.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        onActivate(e);
      }
    });
    return el;
  }

  window.BabyCarsKit = {
    clamp,
    lerp,
    safeDiv,
    fmt,
    wrapCtx,
    moveHandle,
    setReadout,
    addReadout: setReadout,
    ctrlRow,
    pathFromPoints,
    makeClip,
    drawArrow,
    callout,
    makeSvgButton,
  };

  // =========================================================================
  // UNIT 1 (Ages 3–6, Synchronous): Garage Play & Driving Basics (9 chapters)
  // =========================================================================

  // 1.1 (Preserved Ch.0): Tire Air & Star Lugs
  function mountTireLugs(ctx) {
    const svg = ctx.svg("Tire inflation and 5-lug star tightening");
    ctx.stage.append(svg);

    let psi = 18;
    let chuckPos = { x: 118, y: 318 };
    let chuckConnected = false;
    let tightened = [];
    let won = false;
    let pumpTimer = null;

    ctx.shape(svg, "rect", { x: 14, y: 16, width: 300, height: 368, rx: 18, fill: "var(--surface-low)", stroke: "var(--line)" });
    ctx.shape(svg, "rect", { x: 326, y: 16, width: 300, height: 368, rx: 18, fill: "var(--surface-low)", stroke: "var(--line)" });
    ctx.shape(svg, "text", { x: 164, y: 40, "text-anchor": "middle", "font-size": 14, "font-weight": 800 }, "1. Air Pressure (PSI)");
    ctx.shape(svg, "text", { x: 476, y: 40, "text-anchor": "middle", "font-size": 14, "font-weight": 800 }, "2. Star Lug Pattern");

    ctx.shape(svg, "rect", { x: 24, y: 270, width: 68, height: 84, rx: 14, fill: "#0369a1", stroke: "var(--ink)", "stroke-width": 2 });
    ctx.shape(svg, "text", { x: 58, y: 316, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "#ffffff" }, "AIR");
    const hose = ctx.shape(svg, "path", { fill: "none", stroke: "#0284c7", "stroke-width": 6, "stroke-linecap": "round" });

    const tireOuter = ctx.shape(svg, "circle", { cx: 195, cy: 205, r: 96, fill: "#1f2937", stroke: "#0f172a", "stroke-width": 4 });
    ctx.shape(svg, "circle", { cx: 195, cy: 205, r: 54, fill: "#cbd5e1", stroke: "#64748b", "stroke-width": 3 });
    ctx.shape(svg, "circle", { cx: 195, cy: 205, r: 16, fill: "#475569" });
    ctx.shape(svg, "rect", { x: 189, y: 256, width: 12, height: 22, rx: 3, fill: "#f59e0b", stroke: "var(--ink)", "stroke-width": 1.5 });
    const valveHalo = ctx.shape(svg, "circle", { cx: 195, cy: 278, r: 20, fill: "none", stroke: "var(--accent)", "stroke-width": 2.5, "stroke-dasharray": "5 4" });

    ctx.shape(svg, "rect", { x: 64, y: 66, width: 200, height: 24, rx: 12, fill: "var(--surface)", stroke: "var(--line)" });
    ctx.shape(svg, "rect", { x: 184, y: 68, width: 32, height: 20, rx: 4, fill: "var(--success-soft)" });
    const psiBar = ctx.shape(svg, "rect", { x: 66, y: 69, width: 40, height: 18, rx: 9, fill: "var(--coral)" });
    const psiLabel = ctx.shape(svg, "text", { x: 164, y: 108, "text-anchor": "middle", "font-size": 14, "font-weight": 800 }, "18 PSI");

    ctx.shape(svg, "circle", { cx: 476, cy: 205, r: 104, fill: "#e2e8f0", stroke: "#64748b", "stroke-width": 4 });
    ctx.shape(svg, "circle", { cx: 476, cy: 205, r: 28, fill: "#94a3b8", stroke: "#475569", "stroke-width": 2 });
    const starLinesGroup = ctx.shape(svg, "g", {});

    const lugCoords = [0, 1, 2, 3, 4].map((i) => {
      const a = -Math.PI / 2 + (i * 2 * Math.PI) / 5;
      return { idx: i, x: 476 + Math.cos(a) * 66, y: 205 + Math.sin(a) * 66 };
    });

    function validNextLugs() {
      if (tightened.length === 0) return [0, 1, 2, 3, 4];
      if (tightened.length === 5) return [];
      const last = tightened[tightened.length - 1];
      const remaining = [0, 1, 2, 3, 4].filter((i) => !tightened.includes(i));
      const nonAdj = remaining.filter((i) => {
        const diff = Math.abs(i - last);
        return diff !== 1 && diff !== 4;
      });
      return nonAdj.length ? nonAdj : remaining;
    }

    const lugNodes = lugCoords.map((pt) => {
      const g = ctx.shape(svg, "g", { style: "cursor:pointer" });
      ctx.shape(g, "circle", { cx: pt.x, cy: pt.y, r: 25, fill: "transparent" });
      const ring = ctx.shape(g, "circle", { cx: pt.x, cy: pt.y, r: 19, fill: "none", stroke: "var(--accent)", "stroke-width": 3, "stroke-dasharray": "4 3" });
      const nut = ctx.shape(g, "polygon", {
        points: [0, 1, 2, 3, 4, 5].map((k) => {
          const aa = (k * Math.PI) / 3;
          return `${(pt.x + Math.cos(aa) * 14).toFixed(1)},${(pt.y + Math.sin(aa) * 14).toFixed(1)}`;
        }).join(" "),
        fill: "#cbd5e1",
        stroke: "#334155",
        "stroke-width": 2,
      });
      const num = ctx.shape(g, "text", { x: pt.x, y: pt.y + 5, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "#0f172a", "pointer-events": "none" }, String(pt.idx + 1));
      makeSvgButton(g, `Tighten lug nut ${pt.idx + 1}`, () => {
        if (tightened.includes(pt.idx)) return;
        const valid = validNextLugs();
        if (!valid.includes(pt.idx)) {
          ctx.sfx.boing();
          ctx.status("Skip adjacent nuts — pick a glowing across-the-hub star nut!", "warn");
          return;
        }
        tightened.push(pt.idx);
        ctx.sfx.chime();
        render();
      });
      return { g, ring, nut, num, pt };
    });

    const chuck = ctx.handle(svg, 0, 0, {
      color: "#0284c7",
      r: 20,
      hitR: 28,
      label: "AIR",
      pulse: true,
      attrs: { "aria-label": "Drag air chuck onto tire valve" },
      onDrag: {
        onMove(x, y) {
          chuckPos = { x: clamp(x, 40, 296), y: clamp(y, 110, 356) };
          const d = Math.hypot(chuckPos.x - 195, chuckPos.y - 278);
          const wasConn = chuckConnected;
          chuckConnected = d < 36;
          if (chuckConnected && !wasConn) {
            chuckPos = { x: 195, y: 278 };
            ctx.sfx.whoosh();
          }
          render();
        },
        onEnd() {
          if (chuckConnected) chuckPos = { x: 195, y: 278 };
          render();
        },
      },
    });
    chuck.querySelector("text")?.setAttribute("font-size", "11.5");

    pumpTimer = setInterval(() => {
      if (!chuckConnected) return;
      if (psi < 44) {
        psi = Math.min(44, psi + 0.7);
        if (Math.round(psi * 10) % 20 === 0) ctx.sfx.pop();
        render();
      }
    }, 90);
    ctx.onCleanup(() => clearInterval(pumpTimer));

    function render() {
      chuck.setAttribute("transform", `translate(${chuckPos.x.toFixed(1)},${chuckPos.y.toFixed(1)})`);
      hose.setAttribute("d", `M 92 308 Q 130 355 ${chuckPos.x.toFixed(1)} ${chuckPos.y.toFixed(1)}`);

      const psiFrac = clamp(psi / 45, 0.08, 1);
      psiBar.setAttribute("width", (196 * psiFrac).toFixed(1));
      const inGreen = psi >= 30 && psi <= 36;
      const over = psi > 38;
      psiBar.setAttribute("fill", inGreen ? "var(--success)" : over ? "var(--coral)" : "var(--yellow)");
      psiLabel.textContent = `${Math.round(psi)} PSI ${inGreen ? "✓ Target" : over ? "! High" : "(Goal 32–35)"}`;
      tireOuter.setAttribute("r", (88 + (psi / 45) * 12).toFixed(1));
      valveHalo.setAttribute("stroke", chuckConnected ? "var(--success)" : "var(--accent)");

      const valid = validNextLugs();
      starLinesGroup.replaceChildren();
      for (let i = 1; i < tightened.length; i++) {
        const a = lugCoords[tightened[i - 1]];
        const b = lugCoords[tightened[i]];
        ctx.shape(starLinesGroup, "line", { x1: a.x, y1: a.y, x2: b.x, y2: b.y, stroke: "var(--accent)", "stroke-width": 3, "stroke-dasharray": "5 4" });
      }

      lugNodes.forEach(({ ring, nut, num, pt }) => {
        const done = tightened.includes(pt.idx);
        const isValid = valid.includes(pt.idx);
        nut.setAttribute("fill", done ? "#047857" : isValid ? "#fde68a" : "#cbd5e1");
        num.setAttribute("fill", done ? "#ffffff" : "#0f172a");
        ring.setAttribute("opacity", isValid && !done ? "1" : "0");
      });

      const allDone = inGreen && tightened.length === 5;
      if (allDone && !won) {
        won = true;
        ctx.sfx.win();
      }

      if (allDone) {
        ctx.status("Wheel inflated & star-torqued safely! Ready to roll!", "good");
      } else if (over) {
        ctx.status("Overinflated! Disconnect hose & tap Bleed Air down to 33 PSI.", "warn");
      } else if (chuckConnected) {
        ctx.status("Inflating tire… pull hose away when PSI hits 32–35!", inGreen ? "good" : "");
      } else {
        ctx.status(`Tire: ${Math.round(psi)} PSI · Lugs: ${tightened.length}/5 tightened`);
      }

      setReadout(ctx, [
        ["Tire Pressure", `${Math.round(psi)} PSI (Target 32–35)`],
        ["Lug Nuts", `${tightened.length} / 5 (${tightened.map((i) => i + 1).join("→") || "—"})`],
        ["Hose", chuckConnected ? "Connected" : "Drag to valve"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("💨 Bleed -2 PSI", () => {
        psi = Math.max(12, psi - 2);
        chuckConnected = false;
        chuckPos = { x: 118, y: 318 };
        ctx.sfx.whoosh();
        render();
      }),
      ctx.btn("↺ Reset Tire", () => {
        psi = 18;
        chuckConnected = false;
        chuckPos = { x: 118, y: 318 };
        tightened = [];
        won = false;
        ctx.sfx.pop();
        render();
      }),
    ]);

    render();
  }

  // 1.2 (Preserved): 12V Battery Jump & Fuse Box
  function mountBatteryFuses(ctx) {
    const svg = ctx.svg("12V Battery Jump Start and Blade Fuse Box");
    ctx.stage.append(svg);

    let step = 0;
    let sparkMsg = "";
    let blownPulled = false;
    let fuseFixed = false;

    ctx.shape(svg, "rect", { x: 24, y: 24, width: 220, height: 152, rx: 16, fill: "var(--surface-low)", stroke: "var(--line)" });
    ctx.shape(svg, "text", { x: 134, y: 46, "text-anchor": "middle", "font-size": 14, "font-weight": 800 }, "Dead Car Battery");
    ctx.shape(svg, "rect", { x: 396, y: 24, width: 220, height: 152, rx: 16, fill: "var(--surface-low)", stroke: "var(--line)" });
    ctx.shape(svg, "text", { x: 506, y: 46, "text-anchor": "middle", "font-size": 14, "font-weight": 800 }, "Donor Battery (12.8V)");

    ctx.shape(svg, "rect", { x: 52, y: 60, width: 132, height: 80, rx: 10, fill: "#334155", stroke: "#0f172a", "stroke-width": 2 });
    const deadVoltTxt = ctx.shape(svg, "text", { x: 118, y: 114, "text-anchor": "middle", "font-size": 16, "font-weight": 800, fill: "#fde047" }, "10.1 V");
    ctx.shape(svg, "rect", { x: 196, y: 90, width: 38, height: 46, rx: 8, fill: "#94a3b8", stroke: "#475569", "stroke-width": 2 });
    ctx.shape(svg, "text", { x: 215, y: 150, "text-anchor": "middle", "font-size": 11, "font-weight": 800 }, "Chassis");

    ctx.shape(svg, "rect", { x: 438, y: 60, width: 136, height: 80, rx: 10, fill: "#1e293b", stroke: "#0f172a", "stroke-width": 2 });
    ctx.shape(svg, "text", { x: 506, y: 114, "text-anchor": "middle", "font-size": 16, "font-weight": 800, fill: "#4ade80" }, "12.8 V");

    const cableLayer = ctx.shape(svg, "g", {});
    const sparkCircle = ctx.shape(svg, "circle", { cx: 320, cy: 100, r: 0, fill: "#facc15", opacity: 0 });

    const posts = [
      { id: 1, x: 80, y: 62, label: "+ Dead", color: "#dc2626", sub: "+" },
      { id: 2, x: 472, y: 62, label: "+ Donor", color: "#dc2626", sub: "+" },
      { id: 3, x: 542, y: 62, label: "− Donor", color: "#111827", sub: "−" },
      { id: 4, x: 215, y: 110, label: "Ground", color: "#111827", sub: "⏚" },
      { id: 99, x: 156, y: 62, label: "− Dead (Avoid!)", color: "#111827", sub: "−", hazard: true },
    ];

    const postEls = posts.map((p) => {
      const g = ctx.shape(svg, "g", { style: "cursor:pointer" });
      ctx.shape(g, "circle", { cx: p.x, cy: p.y, r: 24, fill: "transparent" });
      const ring = ctx.shape(g, "circle", { cx: p.x, cy: p.y, r: 17, fill: p.color, stroke: "#fff", "stroke-width": 2.5 });
      ctx.shape(g, "text", { x: p.x, y: p.y + 5, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "#fff", "pointer-events": "none" }, p.sub);
      makeSvgButton(g, `Battery post ${p.label}`, () => {
        if (step >= 4) return;
        if (p.id === step + 1) {
          step++;
          sparkMsg = "";
          ctx.sfx.chime();
          render();
        } else {
          ctx.sfx.boing();
          sparkMsg = p.hazard
            ? "Hazard! Never clip the final black clamp on the dead battery (−) post!"
            : `Order check: Next clamp is Step ${step + 1}!`;
          sparkCircle.setAttribute("cx", p.x);
          sparkCircle.setAttribute("cy", p.y);
          sparkCircle.setAttribute("r", 26);
          sparkCircle.setAttribute("opacity", 0.85);
          setTimeout(() => sparkCircle.setAttribute("opacity", 0), 260);
          render();
        }
      });
      return { p, ring };
    });

    ctx.shape(svg, "rect", { x: 24, y: 194, width: 592, height: 188, rx: 18, fill: "var(--surface-low)", stroke: "var(--line)" });
    ctx.shape(svg, "text", { x: 42, y: 218, "font-size": 14, "font-weight": 800 }, "3. Under-Hood Fuse Block (Headlight 20A)");

    const fuses = [
      { name: "Horn 15A", x: 64, color: "#2563eb", ok: true },
      { name: "Headlight 20A", x: 174, color: "#eab308", ok: false },
      { name: "Wiper 15A", x: 284, color: "#2563eb", ok: true },
    ];
    fuses.forEach((f) => {
      ctx.shape(svg, "rect", { x: f.x, y: 242, width: 76, height: 88, rx: 12, fill: "var(--surface)", stroke: "var(--line)", "stroke-width": 2 });
      ctx.shape(svg, "text", { x: f.x + 38, y: 348, "text-anchor": "middle", "font-size": 12, "font-weight": 700 }, f.name);
      if (f.ok) {
        ctx.shape(svg, "rect", { x: f.x + 14, y: 256, width: 48, height: 58, rx: 8, fill: f.color });
        ctx.shape(svg, "path", { d: `M ${f.x + 28} 296 L ${f.x + 38} 274 L ${f.x + 48} 296`, fill: "none", stroke: "#fff", "stroke-width": 3 });
      }
    });

    const blownFuseG = ctx.shape(svg, "g", { style: "cursor:pointer" });
    const blownBody = ctx.shape(blownFuseG, "rect", { x: 188, y: 256, width: 48, height: 58, rx: 8, fill: "#52525b", stroke: "var(--coral)", "stroke-width": 3 });
    const blownBreak = ctx.shape(blownFuseG, "path", { d: "M 200 296 L 207 283 M 217 280 L 224 296", fill: "none", stroke: "#f87171", "stroke-width": 3 });
    ctx.shape(blownFuseG, "text", { x: 212, y: 274, "text-anchor": "middle", "font-size": 10, "font-weight": 800, fill: "#fecaca" }, "BLOWN");
    makeSvgButton(blownFuseG, "Pull blown 20A fuse", () => {
      if (fuseFixed) return;
      blownPulled = true;
      ctx.sfx.pop();
      render();
    });

    const spareTray = ctx.shape(svg, "g", { style: "cursor:pointer" });
    ctx.shape(spareTray, "rect", { x: 404, y: 244, width: 88, height: 84, rx: 12, fill: "var(--surface)", stroke: "var(--accent)", "stroke-width": 2, "stroke-dasharray": "5 4" });
    ctx.shape(spareTray, "rect", { x: 424, y: 256, width: 48, height: 56, rx: 8, fill: "#eab308" });
    ctx.shape(spareTray, "text", { x: 448, y: 290, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "#0f172a" }, "20A");
    ctx.shape(spareTray, "text", { x: 448, y: 348, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--car-svg-green)" }, "Tap New Fuse");
    makeSvgButton(spareTray, "Insert new 20A fuse", () => {
      if (!blownPulled) {
        ctx.sfx.boing();
        sparkMsg = "Tap the blackened blown 20A fuse first to pull it out!";
        render();
        return;
      }
      if (!fuseFixed) {
        fuseFixed = true;
        sparkMsg = "";
        ctx.sfx.chime();
        render();
      }
    });

    ctx.shape(svg, "rect", { x: 514, y: 246, width: 84, height: 78, rx: 14, fill: "#1e293b" });
    const beamL = ctx.shape(svg, "polygon", { points: "530,295 504,352 556,352", fill: "#fde047", opacity: 0 });
    const beamR = ctx.shape(svg, "polygon", { points: "582,295 556,352 608,352", fill: "#fde047", opacity: 0 });
    ctx.shape(svg, "circle", { cx: 530, cy: 292, r: 10, fill: "#fef08a" });
    ctx.shape(svg, "circle", { cx: 582, cy: 292, r: 10, fill: "#fef08a" });
    ctx.shape(svg, "text", { x: 556, y: 270, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "#fff" }, "LIGHTS");

    function render() {
      cableLayer.replaceChildren();
      if (step >= 2) {
        ctx.shape(cableLayer, "path", { d: "M 80 62 Q 276 12 472 62", fill: "none", stroke: "#ef4444", "stroke-width": 7, "stroke-linecap": "round" });
      } else if (step === 1) {
        ctx.shape(cableLayer, "path", { d: "M 80 62 Q 160 22 250 42", fill: "none", stroke: "#ef4444", "stroke-width": 6, "stroke-dasharray": "6 4" });
      }
      if (step >= 4) {
        ctx.shape(cableLayer, "path", { d: "M 542 62 Q 380 154 215 110", fill: "none", stroke: "#111827", "stroke-width": 7, "stroke-linecap": "round" });
      } else if (step === 3) {
        ctx.shape(cableLayer, "path", { d: "M 542 62 Q 470 120 400 112", fill: "none", stroke: "#111827", "stroke-width": 6, "stroke-dasharray": "6 4" });
      }

      postEls.forEach(({ p, ring }) => {
        const isNext = p.id === step + 1;
        ring.setAttribute("stroke", isNext ? "#fde047" : "#ffffff");
        ring.setAttribute("stroke-width", isNext ? "4.5" : "2.5");
      });

      deadVoltTxt.textContent = step >= 4 ? "13.6 V" : "10.1 V";
      deadVoltTxt.setAttribute("fill", step >= 4 ? "#4ade80" : "#fde047");

      if (fuseFixed) {
        blownFuseG.setAttribute("opacity", "1");
        blownBody.setAttribute("fill", "#eab308");
        blownBody.setAttribute("stroke", "var(--success)");
        blownBreak.setAttribute("d", "M 200 296 L 212 274 L 224 296");
        blownBreak.setAttribute("stroke", "#0f172a");
      } else if (blownPulled) {
        blownFuseG.setAttribute("opacity", "0.18");
      } else {
        blownFuseG.setAttribute("opacity", "1");
        blownBody.setAttribute("fill", "#52525b");
        blownBody.setAttribute("stroke", "var(--coral)");
        blownBreak.setAttribute("d", "M 200 296 L 207 283 M 217 280 L 224 296");
        blownBreak.setAttribute("stroke", "#f87171");
      }

      const lightsOn = step >= 4 && fuseFixed;
      beamL.setAttribute("opacity", lightsOn ? "0.75" : "0");
      beamR.setAttribute("opacity", lightsOn ? "0.75" : "0");

      if (lightsOn) {
        ctx.sfx.win();
        ctx.status("12V Battery jumped safely & 20A headlight fuse restored!", "good");
      } else if (sparkMsg) {
        ctx.status(sparkMsg, "warn");
      } else {
        ctx.status(`Jumper steps: ${step}/4 · Fuse: ${fuseFixed ? "Fixed" : blownPulled ? "Insert 20A" : "Tap blown fuse"}`);
      }

      setReadout(ctx, [
        ["Jumper Order", `${step} / 4 (${["+ Dead", "+ Donor", "− Donor", "Ground"][step] || "Done"})`],
        ["Dead Battery", step >= 4 ? "13.6 V (Charging)" : "10.1 V (Flat)"],
        ["Headlight Fuse", fuseFixed ? "20A Good" : blownPulled ? "Empty slot" : "Blown open"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("📣 Honk Horn", () => {
        if (step < 4) {
          ctx.sfx.boing();
          ctx.status("Battery is still flat — finish the 4-step jump start!", "warn");
          return;
        }
        ctx.sfx.tone(440, 0.16);
        setTimeout(() => ctx.sfx.tone(554, 0.22), 70);
      }),
      ctx.btn("↺ Reset", () => {
        step = 0;
        sparkMsg = "";
        blownPulled = false;
        fuseFixed = false;
        ctx.sfx.pop();
        render();
      }),
    ]);

    render();
  }

  // 1.3 Steering Wheel Turn & Front Wheels
  function mountSteeringWheelTurn(ctx) {
    const svg = ctx.svg("Steering wheel turning front wheels and car path");
    ctx.stage.append(svg);

    let wheelAngle = 0; // -180 to +180 deg
    let carS = 0;
    let driving = true;

    const scene = ctx.shape(svg, "g", { "pointer-events": "none" });
    const ctrlLayer = ctx.shape(svg, "g", {});

    const wheelCx = 148, wheelCy = 196, wheelR = 86;
    const hAngle = () => ((wheelAngle - 90) * Math.PI) / 180;
    const knob = ctx.handle(ctrlLayer, wheelCx + Math.cos(hAngle()) * wheelR, wheelCy + Math.sin(hAngle()) * wheelR, {
      color: "#0369a1",
      r: 14,
      hitR: 28,
      label: "↻",
      pulse: true,
      attrs: { "aria-label": "Turn steering wheel left or right" },
      onDrag: {
        onMove(px, py) {
          let a = (Math.atan2(py - wheelCy, px - wheelCx) * 180) / Math.PI + 90;
          if (a > 180) a -= 360;
          if (a < -180) a += 360;
          wheelAngle = clamp(Math.round(a), -135, 135);
          ctx.sfx.tone(260 + Math.abs(wheelAngle) * 1.4, 0.03);
          render();
        },
      },
    });

    const timer = setInterval(() => {
      if (!driving) return;
      carS = (carS + 0.035) % 1;
      render();
    }, 45);
    ctx.onCleanup(() => clearInterval(timer));

    function render() {
      scene.replaceChildren();
      const steerDeg = wheelAngle * 0.25; // max ±34 deg front wheel angle
      const rackShift = (wheelAngle / 135) * 26;

      // Left panel: Cockpit steering wheel
      ctx.shape(scene, "rect", { x: 18, y: 18, width: 260, height: 364, rx: 18, fill: "var(--car-svg-panel)", stroke: "var(--car-svg-panel-stroke)" });
      ctx.shape(scene, "text", { x: 148, y: 44, "text-anchor": "middle", "font-size": 14, "font-weight": 800 }, "1. Turn the Steering Wheel");

      ctx.shape(scene, "circle", { cx: wheelCx, cy: wheelCy, r: wheelR, fill: "none", stroke: "#334155", "stroke-width": 16 });
      ctx.shape(scene, "circle", { cx: wheelCx, cy: wheelCy, r: 24, fill: "#475569", stroke: "#0f172a", "stroke-width": 2 });
      const rad = (wheelAngle * Math.PI) / 180;
      for (const baseAng of [0, 120, 240]) {
        const a = rad + ((baseAng - 90) * Math.PI) / 180;
        ctx.shape(scene, "line", {
          x1: wheelCx + Math.cos(a) * 22,
          y1: wheelCy + Math.sin(a) * 22,
          x2: wheelCx + Math.cos(a) * (wheelR - 6),
          y2: wheelCy + Math.sin(a) * (wheelR - 6),
          stroke: "#64748b",
          "stroke-width": 10,
          "stroke-linecap": "round",
        });
      }
      // Red top-dead-center stripe
      const topA = rad - Math.PI / 2;
      ctx.shape(scene, "circle", {
        cx: wheelCx + Math.cos(topA) * wheelR,
        cy: wheelCy + Math.sin(topA) * wheelR,
        r: 7,
        fill: "#dc2626",
      });
      callout(ctx, scene, 148, 336, `Wheel: ${wheelAngle > 0 ? "+" : ""}${wheelAngle}° (${wheelAngle < -8 ? "LEFT" : wheelAngle > 8 ? "RIGHT" : "STRAIGHT"})`, {
        fontSize: 12,
      });

      // Right panel: Front wheels + Curved Road
      ctx.shape(scene, "rect", { x: 292, y: 18, width: 330, height: 364, rx: 18, fill: "var(--car-svg-panel)", stroke: "var(--car-svg-panel-stroke)" });
      ctx.shape(scene, "text", { x: 457, y: 44, "text-anchor": "middle", "font-size": 14, "font-weight": 800 }, "2. Front Wheels & Path");

      // Road path
      const endX = 457 + steerDeg * 4.2;
      const ctrlX = 457 + steerDeg * 1.1;
      const pathD = `M 457 356 Q ${ctrlX.toFixed(1)} 220 ${endX.toFixed(1)} 72`;
      ctx.shape(scene, "path", { d: pathD, fill: "none", stroke: "var(--car-svg-asphalt)", "stroke-width": 84, "stroke-linecap": "round" });
      ctx.shape(scene, "path", { d: pathD, fill: "none", stroke: "#facc15", "stroke-width": 3.5, "stroke-dasharray": "10 10" });

      // Animated little car cruising on the path
      const t = carS;
      const omt = 1 - t;
      const cx = omt * omt * 457 + 2 * omt * t * ctrlX + t * t * endX;
      const cy = omt * omt * 356 + 2 * omt * t * 220 + t * t * 72;
      const dx = 2 * omt * (ctrlX - 457) + 2 * t * (endX - ctrlX);
      const dy = 2 * omt * (220 - 356) + 2 * t * (72 - 220);
      const tangentDeg = (Math.atan2(dy, dx) * 180) / Math.PI + 90;

      const miniCar = ctx.shape(scene, "g", { transform: `translate(${cx.toFixed(1)},${cy.toFixed(1)}) rotate(${tangentDeg.toFixed(1)})` });
      ctx.shape(miniCar, "rect", { x: -16, y: -26, width: 32, height: 52, rx: 8, fill: "#ef4444", stroke: "#ffffff", "stroke-width": 2 });
      ctx.shape(miniCar, "rect", { x: -11, y: -12, width: 22, height: 14, rx: 3, fill: "#bae6fd" });

      // Steering Rack Zoom overlay at bottom-right
      ctx.shape(scene, "rect", { x: 312, y: 278, width: 290, height: 90, rx: 14, fill: "var(--car-svg-panel-alt)", stroke: "var(--car-svg-panel-stroke)" });
      ctx.shape(scene, "rect", { x: 392 + rackShift, y: 318, width: 130, height: 10, rx: 4, fill: "#0369a1" });
      for (const wx of [356, 558]) {
        ctx.shape(scene, "line", { x1: wx, y1: 323, x2: wx < 457 ? 392 + rackShift : 522 + rackShift, y2: 323, stroke: "#64748b", "stroke-width": 4 });
        const wRect = ctx.shape(scene, "rect", {
          x: wx - 11,
          y: 296,
          width: 22,
          height: 54,
          rx: 6,
          fill: "#0f172a",
          stroke: "#facc15",
          "stroke-width": 2,
          transform: `rotate(${steerDeg.toFixed(1)} ${wx} 323)`,
        });
        void wRect;
      }

      moveHandle(knob, wheelCx + Math.cos(hAngle()) * wheelR, wheelCy + Math.sin(hAngle()) * wheelR);
      const dir = Math.abs(wheelAngle) < 8 ? "Straight Ahead" : wheelAngle < 0 ? "Turning Left" : "Turning Right";
      ctx.status(`${dir} · Front tires angled ${Math.abs(steerDeg).toFixed(0)}°`);
      setReadout(ctx, [
        ["Steering Wheel", `${wheelAngle > 0 ? "+" : ""}${wheelAngle}°`],
        ["Front Wheels", `${steerDeg > 0 ? "+" : ""}${steerDeg.toFixed(1)}°`],
        ["Direction", dir],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("↶ Left -90°", () => { wheelAngle = -90; ctx.sfx.pop(); render(); }),
      ctx.btn("⬆ Straight", () => { wheelAngle = 0; ctx.sfx.chime(); render(); }),
      ctx.btn("↷ Right +90°", () => { wheelAngle = 90; ctx.sfx.pop(); render(); }),
    ]);

    render();
  }

  // 1.4 Gas & Brake Pedals
  function mountGasBrakePedals(ctx) {
    const svg = ctx.svg("Gas and brake pedals moving car toward stop sign");
    ctx.stage.append(svg);

    let gas = 0.45;
    let brake = 0;
    let speed = 18;
    let carX = 80;
    let last = performance.now();

    const scene = ctx.shape(svg, "g", { "pointer-events": "none" });
    const ctrlLayer = ctx.shape(svg, "g", {});

    const gasHandle = ctx.handle(ctrlLayer, 148, 300, {
      color: "#047857",
      r: 14,
      hitR: 26,
      label: "GAS",
      pulse: true,
      attrs: { "aria-label": "Drag green gas pedal up or down" },
      onDrag: {
        onMove(_, y) {
          gas = clamp((354 - y) / 96, 0, 1);
          if (gas > 0.05) brake = 0;
          render();
        },
      },
    });
    gasHandle.querySelector("text")?.setAttribute("font-size", "10.5");

    const brkHandle = ctx.handle(ctrlLayer, 316, 354, {
      color: "#be123c",
      r: 14,
      hitR: 26,
      label: "STOP",
      attrs: { "aria-label": "Drag red brake pedal up or down" },
      onDrag: {
        onMove(_, y) {
          brake = clamp((354 - y) / 96, 0, 1);
          if (brake > 0.05) gas = 0;
          render();
        },
      },
    });
    brkHandle.querySelector("text")?.setAttribute("font-size", "10");

    let rafId = null;
    function tick(now) {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const accel = gas * 28 - brake * 52 - speed * 0.14;
      speed = clamp(speed + accel * dt, 0, 65);
      carX += speed * dt * 2.4;
      if (carX > 590) carX = 48;
      render();
      rafId = requestAnimationFrame(tick);
    }
    rafId = requestAnimationFrame(tick);
    ctx.onCleanup(() => cancelAnimationFrame(rafId));

    function render() {
      scene.replaceChildren();
      // Road strip
      ctx.shape(scene, "rect", { x: 18, y: 20, width: 604, height: 170, rx: 18, fill: "var(--car-svg-panel)", stroke: "var(--car-svg-panel-stroke)" });
      ctx.shape(scene, "rect", { x: 26, y: 120, width: 588, height: 54, rx: 10, fill: "var(--car-svg-asphalt)" });
      for (let rx = 44; rx < 590; rx += 56) {
        ctx.shape(scene, "rect", { x: rx, y: 144, width: 28, height: 5, rx: 2, fill: "#facc15" });
      }
      // Stop sign at x = 528
      ctx.shape(scene, "rect", { x: 530, y: 66, width: 6, height: 54, fill: "#64748b" });
      ctx.shape(scene, "polygon", { points: "525,38 541,38 551,48 551,64 541,74 525,74 515,64 515,48", fill: "#dc2626", stroke: "#ffffff", "stroke-width": 2 });
      ctx.shape(scene, "text", { x: 533, y: 60, "text-anchor": "middle", "font-size": 10, "font-weight": 900, fill: "#ffffff" }, "STOP");

      // Car
      ctx.shape(scene, "rect", { x: carX - 36, y: 102, width: 72, height: 28, rx: 8, fill: "#0284c7", stroke: "#ffffff", "stroke-width": 2 });
      ctx.shape(scene, "path", { d: `M ${carX - 22} 102 L ${carX - 12} 84 H ${carX + 16} L ${carX + 28} 102 Z`, fill: "#38bdf8" });
      ctx.shape(scene, "circle", { cx: carX - 20, cy: 132, r: 10, fill: "#0f172a", stroke: "#cbd5e1", "stroke-width": 2 });
      ctx.shape(scene, "circle", { cx: carX + 20, cy: 132, r: 10, fill: "#0f172a", stroke: "#cbd5e1", "stroke-width": 2 });
      if (brake > 0.1) {
        ctx.shape(scene, "circle", { cx: carX - 36, cy: 112, r: 6, fill: "#ef4444" });
      }

      // Pedal Box + Speedometer
      ctx.shape(scene, "rect", { x: 18, y: 204, width: 400, height: 180, rx: 18, fill: "var(--car-svg-panel)", stroke: "var(--car-svg-panel-stroke)" });
      ctx.shape(scene, "text", { x: 218, y: 228, "text-anchor": "middle", "font-size": 14, "font-weight": 800 }, "Drag Pedals Down/Up");
      ctx.shape(scene, "rect", { x: 120, y: 248, width: 56, height: 116, rx: 10, fill: "var(--car-svg-panel-alt)", stroke: "#047857", "stroke-width": 2 });
      ctx.shape(scene, "rect", { x: 288, y: 248, width: 56, height: 116, rx: 10, fill: "var(--car-svg-panel-alt)", stroke: "#be123c", "stroke-width": 2 });
      ctx.shape(scene, "rect", { x: 126, y: 354 - gas * 96, width: 44, height: Math.max(8, gas * 96), rx: 6, fill: "#10b981", opacity: 0.4 });
      ctx.shape(scene, "rect", { x: 294, y: 354 - brake * 96, width: 44, height: Math.max(8, brake * 96), rx: 6, fill: "#ef4444", opacity: 0.4 });

      ctx.shape(scene, "rect", { x: 432, y: 204, width: 190, height: 180, rx: 18, fill: "var(--car-svg-panel)", stroke: "var(--car-svg-panel-stroke)" });
      ctx.shape(scene, "text", { x: 527, y: 232, "text-anchor": "middle", "font-size": 14, "font-weight": 800 }, "Speedometer");
      ctx.shape(scene, "path", { d: "M 462 328 A 65 65 0 0 1 592 328", fill: "none", stroke: "var(--car-svg-panel-stroke)", "stroke-width": 12, "stroke-linecap": "round" });
      const ang = -Math.PI + (speed / 65) * Math.PI;
      ctx.shape(scene, "line", {
        x1: 527,
        y1: 328,
        x2: 527 + Math.cos(ang) * 54,
        y2: 328 + Math.sin(ang) * 54,
        stroke: brake > 0.1 ? "#be123c" : "#047857",
        "stroke-width": 4.5,
        "stroke-linecap": "round",
      });
      ctx.shape(scene, "text", { x: 527, y: 362, "text-anchor": "middle", "font-size": 18, "font-weight": 900 }, `${Math.round(speed)} km/h`);

      moveHandle(gasHandle, 148, 354 - gas * 96);
      moveHandle(brkHandle, 316, 354 - brake * 96);

      const stoppedAtSign = speed < 1 && Math.abs(carX - 480) < 60;
      ctx.status(
        stoppedAtSign ? "Smooth stop right at the STOP sign!" : brake > 0.1 ? "Braking! Watch speed drop." : `Cruising at ${Math.round(speed)} km/h`,
        stoppedAtSign ? "good" : "",
      );
      setReadout(ctx, [
        ["Gas Pedal", `${Math.round(gas * 100)}%`],
        ["Brake Pedal", `${Math.round(brake * 100)}%`],
        ["Car Speed", `${Math.round(speed)} km/h`],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("🚀 Press Gas", () => { gas = 0.85; brake = 0; ctx.sfx.whoosh(); render(); }),
      ctx.btn("🛑 Press Brake", () => { gas = 0; brake = 0.9; ctx.sfx.pop(); render(); }, { primary: true }),
      ctx.btn("↺ Coast", () => { gas = 0.1; brake = 0; ctx.sfx.pop(); render(); }),
    ]);

    render();
  }

  // 1.5 Bouncy Suspension Bumps
  function mountBouncySuspension(ctx) {
    const svg = ctx.svg("Car wheel and body bouncing over adjustable speed bump");
    ctx.stage.append(svg);

    let bumpHeight = 36; // 12..56 px
    let damper = "normal"; // soft, normal, stiff
    let carX = 80;
    let bodyZ = 0;
    let bodyV = 0;
    let last = performance.now();

    const scene = ctx.shape(svg, "g", { "pointer-events": "none" });
    const ctrlLayer = ctx.shape(svg, "g", {});

    const bumpHandle = ctx.handle(ctrlLayer, 320, 290 - bumpHeight, {
      color: "#b45309",
      r: 13,
      hitR: 26,
      label: "↕",
      pulse: true,
      attrs: { "aria-label": "Drag bump height up or down" },
      onDrag: {
        onMove(_, y) {
          bumpHeight = clamp(Math.round(290 - y), 10, 60);
          ctx.sfx.tone(200 + bumpHeight * 4, 0.03);
          render();
        },
      },
    });

    let rafId = null;
    function tick(now) {
      const dt = Math.min(0.04, (now - last) / 1000);
      last = now;
      carX += 155 * dt;
      if (carX > 590) carX = 50;
      const dist = Math.abs(carX - 320);
      const roadZ = dist < 56 ? bumpHeight * Math.cos((dist / 56) * (Math.PI / 2)) : 0;
      const k = damper === "soft" ? 45 : damper === "stiff" ? 130 : 85;
      const c = damper === "soft" ? 2.2 : damper === "stiff" ? 14 : 9.5;
      const acc = k * (roadZ - bodyZ) - c * bodyV;
      bodyV += acc * dt;
      bodyZ += bodyV * dt;
      render();
      rafId = requestAnimationFrame(tick);
    }
    rafId = requestAnimationFrame(tick);
    ctx.onCleanup(() => cancelAnimationFrame(rafId));

    function render() {
      scene.replaceChildren();
      ctx.shape(scene, "rect", { x: 18, y: 18, width: 604, height: 364, rx: 18, fill: "var(--car-svg-panel)", stroke: "var(--car-svg-panel-stroke)" });
      ctx.shape(scene, "text", { x: 320, y: 46, "text-anchor": "middle", "font-size": 15, "font-weight": 800 }, "Drag Bump Height & Test Spring Damper");

      // Road with speed bump at x=320
      const roadD = `M 36 290 H 264 Q 320 ${(290 - bumpHeight * 1.45).toFixed(1)} 376 290 H 604`;
      ctx.shape(scene, "path", { d: roadD, fill: "none", stroke: "var(--car-svg-asphalt)", "stroke-width": 16, "stroke-linecap": "round" });

      const dist = Math.abs(carX - 320);
      const roadZ = dist < 56 ? bumpHeight * Math.cos((dist / 56) * (Math.PI / 2)) : 0;
      const wheelY = 264 - roadZ;
      const chassisY = 200 - bodyZ;

      // Coil spring + shock absorber
      const springPts = [];
      for (let i = 0; i <= 6; i++) {
        const sy = lerp(chassisY + 26, wheelY - 8, i / 6);
        const sx = carX + (i % 2 === 0 ? -12 : 12);
        springPts.push([sx, sy]);
      }
      ctx.shape(scene, "path", { d: pathFromPoints(springPts), fill: "none", stroke: "#0369a1", "stroke-width": 3.5, "stroke-linejoin": "round" });
      ctx.shape(scene, "line", { x1: carX + 24, y1: chassisY + 24, x2: carX + 24, y2: wheelY, stroke: "#b45309", "stroke-width": 6, "stroke-linecap": "round" });

      // Car body & wheel
      ctx.shape(scene, "rect", { x: carX - 66, y: chassisY - 26, width: 132, height: 50, rx: 14, fill: "#ef4444", stroke: "#ffffff", "stroke-width": 2 });
      ctx.shape(scene, "rect", { x: carX - 36, y: chassisY - 54, width: 78, height: 32, rx: 10, fill: "#bae6fd", stroke: "#0f172a", "stroke-width": 2 });
      ctx.shape(scene, "circle", { cx: carX, cy: wheelY, r: 22, fill: "#0f172a", stroke: "#cbd5e1", "stroke-width": 3 });
      ctx.shape(scene, "circle", { cx: carX, cy: wheelY, r: 9, fill: "#94a3b8" });

      // Bounce meter bar
      ctx.shape(scene, "rect", { x: 42, y: 74, width: 168, height: 52, rx: 12, fill: "var(--car-svg-panel-alt)", stroke: "var(--car-svg-panel-stroke)" });
      ctx.shape(scene, "text", { x: 126, y: 96, "text-anchor": "middle", "font-size": 12, "font-weight": 800 }, `Damper: ${damper.toUpperCase()}`);
      ctx.shape(scene, "text", { x: 126, y: 115, "text-anchor": "middle", "font-size": 11.5, fill: "var(--car-svg-muted)" }, damper === "soft" ? "Bouncy! Many hops" : damper === "stiff" ? "Firm! Fast settle" : "Balanced ride");

      moveHandle(bumpHandle, 320, 290 - bumpHeight);
      ctx.status(`Bump ${bumpHeight}px · ${damper} shock absorber ${Math.abs(bodyV) > 15 ? "bouncing!" : "smooth"}`);
      setReadout(ctx, [
        ["Bump Height", `${bumpHeight} px`],
        ["Shock Damper", damper.toUpperCase()],
        ["Body Bounce", `${bodyZ.toFixed(1)} px`],
      ]);
    }

    const chips = ctx.chipGroup(
      [
        { value: "soft", label: "Soft (Bouncy)" },
        { value: "normal", label: "Normal" },
        { value: "stiff", label: "Stiff (Sport)" },
      ],
      "normal",
      (v) => {
        damper = v;
        render();
      },
    );
    ctx.controls.append(chips);

    render();
  }

  // 1.6 Headlights & Horn
  function mountHeadlightsHorn(ctx) {
    const svg = ctx.svg("Car headlights beam aim and dual-tone horn");
    ctx.stage.append(svg);

    let beamMode = "low"; // off, low, high
    let aimY = 232; // 140..320

    const scene = ctx.shape(svg, "g", { "pointer-events": "none" });
    const ctrlLayer = ctx.shape(svg, "g", {});

    const aimHandle = ctx.handle(ctrlLayer, 500, aimY, {
      color: "#a16207",
      r: 13,
      hitR: 26,
      label: "☀",
      pulse: true,
      attrs: { "aria-label": "Aim headlight beam up or down" },
      onDrag: {
        onMove(_, y) {
          aimY = clamp(Math.round(y), 130, 330);
          render();
        },
      },
    });

    function render() {
      scene.replaceChildren();
      // Night sky background
      ctx.shape(scene, "rect", { x: 18, y: 18, width: 604, height: 364, rx: 18, fill: "#0f172a", stroke: "#334155", "stroke-width": 2 });
      ctx.shape(scene, "rect", { x: 18, y: 278, width: 604, height: 104, rx: 12, fill: "#1e293b" });

      // Road cones at x=410 & x=530
      for (const cx of [400, 520]) {
        const lit = beamMode !== "off" && (beamMode === "high" || cx === 400 || aimY > 215);
        ctx.shape(scene, "polygon", { points: `${cx},234 ${cx - 14},280 ${cx + 14},280`, fill: lit ? "#f97316" : "#475569", stroke: "#fff", "stroke-width": 1.5 });
      }

      // Light cone
      if (beamMode !== "off") {
        const spread = beamMode === "high" ? 95 : 52;
        const reach = beamMode === "high" ? 595 : 445;
        ctx.shape(scene, "polygon", {
          points: `192,226 ${reach},${aimY - spread} ${reach},${aimY + spread}`,
          fill: "#fde047",
          opacity: beamMode === "high" ? 0.34 : 0.24,
        });
      }

      // Car front profile
      ctx.shape(scene, "rect", { x: 46, y: 204, width: 150, height: 64, rx: 14, fill: "#0284c7", stroke: "#e2e8f0", "stroke-width": 2 });
      ctx.shape(scene, "path", { d: "M 64 204 L 84 166 H 146 L 166 204 Z", fill: "#38bdf8" });
      ctx.shape(scene, "circle", { cx: 88, cy: 272, r: 20, fill: "#020617", stroke: "#cbd5e1", "stroke-width": 3 });
      ctx.shape(scene, "circle", { cx: 162, cy: 272, r: 20, fill: "#020617", stroke: "#cbd5e1", "stroke-width": 3 });
      ctx.shape(scene, "circle", { cx: 192, cy: 226, r: 10, fill: beamMode === "off" ? "#64748b" : "#fef08a" });

      ctx.shape(scene, "text", { x: 320, y: 48, "text-anchor": "middle", "font-size": 15, "font-weight": 800, fill: "#f8fafc" }, "Night Visibility & Beam Aim");

      moveHandle(aimHandle, 500, aimY);
      const glares = beamMode === "high" && aimY < 185;
      ctx.status(
        glares ? "Careful! High beam aimed too high can dazzle oncoming drivers!" : beamMode === "off" ? "Lights OFF — turn on Low or High beam!" : `Headlights ${beamMode.toUpperCase()} illuminating road cones!`,
        glares ? "warn" : beamMode !== "off" ? "good" : "",
      );
      setReadout(ctx, [
        ["Headlights", beamMode.toUpperCase()],
        ["Aim Height", `${Math.round(330 - aimY)} cm`],
        ["Cones Lit", beamMode === "off" ? "0 / 2" : beamMode === "high" ? "2 / 2 (Far)" : "1 / 2 (Near)"],
      ]);
    }

    const chips = ctx.chipGroup(
      [
        { value: "off", label: "Off" },
        { value: "low", label: "Low Beam" },
        { value: "high", label: "High Beam" },
      ],
      "low",
      (v) => {
        beamMode = v;
        render();
      },
    );
    ctx.controls.append(
      chips,
      ctx.btn("📣 Honk Horn", () => {
        ctx.sfx.tone(415, 0.14);
        setTimeout(() => ctx.sfx.tone(523, 0.2), 65);
        ctx.status("Beep-beep! Dual-tone horn warns others nearby.", "good");
      }, { primary: true }),
    );

    render();
  }

  // 1.7 Wide vs Skinny Tire Grip
  function mountWideSkinnyTires(ctx) {
    const svg = ctx.svg("Wide racing tire vs skinny tire on dry and wet curves");
    ctx.stage.append(svg);

    let tireType = "wide"; // skinny, wide, tread
    let weather = "dry"; // dry, rain
    let speed = 45; // 20..85

    const scene = ctx.shape(svg, "g", { "pointer-events": "none" });
    const ctrlLayer = ctx.shape(svg, "g", {});

    const speedHandle = ctx.handle(ctrlLayer, 140 + ((speed - 20) / 65) * 360, 336, {
      color: "#0369a1",
      r: 13,
      hitR: 26,
      label: "⚡",
      pulse: true,
      attrs: { "aria-label": "Drag cornering speed" },
      onDrag: {
        onMove(x) {
          speed = clamp(Math.round(20 + ((x - 140) / 360) * 65), 20, 85);
          render();
        },
      },
    });

    function render() {
      scene.replaceChildren();
      ctx.shape(scene, "rect", { x: 18, y: 18, width: 604, height: 364, rx: 18, fill: "var(--car-svg-panel)", stroke: "var(--car-svg-panel-stroke)" });

      // Contact patch comparison (left)
      ctx.shape(scene, "rect", { x: 34, y: 36, width: 220, height: 244, rx: 14, fill: "var(--car-svg-panel-alt)", stroke: "var(--car-svg-panel-stroke)" });
      ctx.shape(scene, "text", { x: 144, y: 60, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800 }, "Tire Footprint");
      const patchW = tireType === "skinny" ? 42 : 96;
      ctx.shape(scene, "rect", { x: 144 - patchW / 2, y: 84, width: patchW, height: 132, rx: 12, fill: "#1e293b", stroke: "#facc15", "stroke-width": 2.5 });
      if (tireType === "tread") {
        for (let ty = 98; ty < 205; ty += 20) {
          ctx.shape(scene, "path", { d: `M ${144 - patchW / 2 + 8} ${ty} L 144 ${ty + 9} L ${144 + patchW / 2 - 8} ${ty}`, fill: "none", stroke: "#38bdf8", "stroke-width": 3 });
        }
      }
      ctx.shape(scene, "text", { x: 144, y: 246, "text-anchor": "middle", "font-size": 12, "font-weight": 700 }, tireType === "wide" ? "Wide Slick (Max Dry Grip)" : tireType === "tread" ? "Grooved Tread (Drains Water!)" : "Skinny Tire (Small Patch)");

      // Cornering track (right)
      ctx.shape(scene, "rect", { x: 270, y: 36, width: 334, height: 244, rx: 14, fill: weather === "rain" ? "#1e3a5f" : "#334155" });
      ctx.shape(scene, "path", { d: "M 304 252 Q 340 80 568 78", fill: "none", stroke: "#facc15", "stroke-width": 3, "stroke-dasharray": "8 8" });

      let maxSafe = tireType === "wide" ? 72 : tireType === "tread" ? 64 : 46;
      if (weather === "rain") {
        maxSafe = tireType === "tread" ? 56 : tireType === "wide" ? 36 : 38;
      }
      const skid = speed > maxSafe;
      const carT = 0.55;
      const cx = skid ? 460 : 418;
      const cy = skid ? 158 : 132;
      ctx.shape(scene, "rect", {
        x: cx - 26,
        y: cy - 14,
        width: 52,
        height: 28,
        rx: 8,
        fill: skid ? "#ef4444" : "#10b981",
        stroke: "#ffffff",
        "stroke-width": 2,
        transform: `rotate(${skid ? -8 : -28} ${cx} ${cy})`,
      });
      ctx.shape(scene, "text", { x: 437, y: 62, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "#ffffff" }, weather === "rain" ? "Wet Puddle Curve" : "Dry Asphalt Curve");

      // Speed slider track
      ctx.shape(scene, "rect", { x: 140, y: 330, width: 360, height: 12, rx: 6, fill: "var(--car-svg-panel-stroke)" });
      ctx.shape(scene, "text", { x: 320, y: 368, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800 }, `Corner Speed: ${speed} km/h (Grip limit: ${maxSafe} km/h)`);

      moveHandle(speedHandle, 140 + ((speed - 20) / 65) * 360, 336);
      ctx.status(
        skid ? "Skidding! Wide slicks hydroplane in rain without tread grooves!" : "Holds the curve cleanly!",
        skid ? "warn" : "good",
      );
      setReadout(ctx, [
        ["Tire", tireType === "wide" ? "Wide Slick" : tireType === "tread" ? "Grooved Rain" : "Skinny"],
        ["Surface", weather === "rain" ? "Wet Puddles" : "Dry Asphalt"],
        ["Max Corner Speed", `${maxSafe} km/h`],
      ]);
    }

    const tChips = ctx.chipGroup(
      [
        { value: "skinny", label: "Skinny" },
        { value: "wide", label: "Wide Slick" },
        { value: "tread", label: "Rain Tread" },
      ],
      "wide",
      (v) => { tireType = v; render(); },
    );
    const wChips = ctx.chipGroup(
      [
        { value: "dry", label: "☀️ Dry" },
        { value: "rain", label: "🌧️ Rain" },
      ],
      "dry",
      (v) => { weather = v; render(); },
    );
    ctrlRow(ctx, [tChips, wChips]);

    render();
  }

  // 1.8 Traffic Sign Match & Drive
  function mountTrafficSignMatch(ctx) {
    const svg = ctx.svg("Match driving actions to road traffic signs");
    ctx.stage.append(svg);

    const signs = [
      { id: "stop", name: "STOP", rule: "Full Stop (0 km/h)", color: "#dc2626", action: "stop" },
      { id: "slow", name: "CURVE 25", rule: "Slow Down Gently", color: "#d97706", action: "slow" },
      { id: "go", name: "GREEN GO", rule: "Roll Ahead Safely", color: "#047857", action: "go" },
    ];
    let idx = 0;
    let carX = 110;
    let matched = false;

    const scene = ctx.shape(svg, "g", {});
    const ctrlLayer = ctx.shape(svg, "g", {});

    const carHandle = ctx.handle(ctrlLayer, carX, 240, {
      color: "#0284c7",
      r: 18,
      hitR: 28,
      label: "🚗",
      pulse: true,
      attrs: { "aria-label": "Drag car along road to the sign" },
      onDrag: {
        onMove(x) {
          carX = clamp(x, 80, 520);
          render();
        },
      },
    });

    function chooseAction(act) {
      const s = signs[idx];
      if (act === s.action) {
        matched = true;
        ctx.sfx.win();
      } else {
        matched = false;
        ctx.sfx.boing();
      }
      render();
    }

    function render() {
      scene.replaceChildren();
      const s = signs[idx];
      ctx.shape(scene, "rect", { x: 18, y: 18, width: 604, height: 364, rx: 18, fill: "var(--car-svg-panel)", stroke: "var(--car-svg-panel-stroke)" });
      ctx.shape(scene, "rect", { x: 34, y: 210, width: 572, height: 64, rx: 12, fill: "var(--car-svg-asphalt)" });
      for (let x = 56; x < 580; x += 54) {
        ctx.shape(scene, "rect", { x, y: 240, width: 26, height: 5, rx: 2, fill: "#facc15" });
      }

      // Sign post at x=470
      ctx.shape(scene, "rect", { x: 466, y: 126, width: 8, height: 84, fill: "#64748b" });
      if (s.id === "stop") {
        ctx.shape(scene, "polygon", { points: "448,54 492,54 510,72 510,116 492,134 448,134 430,116 430,72", fill: "#dc2626", stroke: "#ffffff", "stroke-width": 3 });
        ctx.shape(scene, "text", { x: 470, y: 100, "text-anchor": "middle", "font-size": 16, "font-weight": 900, fill: "#ffffff" }, "STOP");
      } else if (s.id === "slow") {
        ctx.shape(scene, "polygon", { points: "470,48 514,94 470,140 426,94", fill: "#f59e0b", stroke: "#0f172a", "stroke-width": 3 });
        ctx.shape(scene, "text", { x: 470, y: 99, "text-anchor": "middle", "font-size": 13, "font-weight": 900, fill: "#0f172a" }, "25");
      } else {
        ctx.shape(scene, "circle", { cx: 470, cy: 94, r: 42, fill: "#047857", stroke: "#ffffff", "stroke-width": 3 });
        ctx.shape(scene, "text", { x: 470, y: 100, "text-anchor": "middle", "font-size": 15, "font-weight": 900, fill: "#ffffff" }, "GO");
      }

      // 3 interactive sign-action tiles on stage
      const actions = [
        { id: "stop", label: "🛑 Brake to 0", x: 60 },
        { id: "slow", label: "🐢 Slow to 25", x: 224 },
        { id: "go", label: "🚗 Drive Go!", x: 388 },
      ];
      actions.forEach((a) => {
        const g = ctx.shape(scene, "g", { style: "cursor:pointer" });
        const hit = matched && a.id === s.action;
        ctx.shape(g, "rect", {
          x: a.x,
          y: 304,
          width: 150,
          height: 54,
          rx: 12,
          fill: hit ? "var(--success-soft)" : "var(--car-svg-panel-alt)",
          stroke: hit ? "var(--success)" : "var(--car-svg-panel-stroke)",
          "stroke-width": 2.5,
        });
        ctx.shape(g, "text", { x: a.x + 75, y: 336, "text-anchor": "middle", "font-size": 14, "font-weight": 800 }, a.label);
        makeSvgButton(g, a.label, () => chooseAction(a.id));
      });

      moveHandle(carHandle, carX, 240);
      ctx.status(matched ? `Matched! ${s.name} means ${s.rule}` : `See the ${s.name} sign? Tap the matching driving card!`);
      setReadout(ctx, [
        ["Road Sign", s.name],
        ["Car Position", `${Math.round(carX)} px`],
        ["Match", matched ? "✓ Correct!" : "Choose action"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Next Sign ➡", () => {
        idx = (idx + 1) % signs.length;
        matched = false;
        ctx.sfx.pop();
        render();
      }, { primary: true }),
    ]);

    render();
  }

  // 1.9 Hill-Climb Gear Shift
  function mountHillClimbShift(ctx) {
    const svg = ctx.svg("Car climbing adjustable steep hill in Low, Medium, or High gear");
    ctx.stage.append(svg);

    let hillDeg = 22; // 5..36 deg
    let gear = 1; // 1, 2, 3
    let climbS = 0.2;
    let last = performance.now();

    const scene = ctx.shape(svg, "g", { "pointer-events": "none" });
    const ctrlLayer = ctx.shape(svg, "g", {});

    const hillHandle = ctx.handle(ctrlLayer, 560, 320 - Math.tan((hillDeg * Math.PI) / 180) * 440, {
      color: "#047857",
      r: 13,
      hitR: 26,
      label: "⛰",
      pulse: true,
      attrs: { "aria-label": "Drag hill top up or down" },
      onDrag: {
        onMove(_, y) {
          const rise = clamp(320 - y, 36, 260);
          hillDeg = clamp(Math.round((Math.atan2(rise, 440) * 180) / Math.PI), 5, 34);
          render();
        },
      },
    });

    let rafId = null;
    function tick(now) {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const pull = gear === 1 ? 36 : gear === 2 ? 22 : 12;
      const speed = pull > hillDeg ? (gear === 1 ? 0.14 : gear === 2 ? 0.22 : 0.3) : -0.08;
      climbS = clamp(climbS + speed * dt, 0.08, 0.92);
      if (climbS >= 0.91) climbS = 0.1;
      render();
      rafId = requestAnimationFrame(tick);
    }
    rafId = requestAnimationFrame(tick);
    ctx.onCleanup(() => cancelAnimationFrame(rafId));

    function render() {
      scene.replaceChildren();
      ctx.shape(scene, "rect", { x: 18, y: 18, width: 604, height: 364, rx: 18, fill: "var(--car-svg-panel)", stroke: "var(--car-svg-panel-stroke)" });
      const rise = Math.tan((hillDeg * Math.PI) / 180) * 440;
      const x0 = 120, y0 = 320, x1 = 560, y1 = 320 - rise;
      ctx.shape(scene, "polygon", { points: `${x0},${y0} ${x1},${y1} ${x1},${y0}`, fill: "var(--car-mint)", stroke: "#047857", "stroke-width": 2.5 });

      const cx = lerp(x0, x1, climbS);
      const cy = lerp(y0, y1, climbS);
      const carG = ctx.shape(scene, "g", { transform: `translate(${cx.toFixed(1)},${cy.toFixed(1)}) rotate(${(-hillDeg).toFixed(1)})` });
      ctx.shape(carG, "rect", { x: -28, y: -32, width: 56, height: 22, rx: 6, fill: "#0369a1", stroke: "#ffffff", "stroke-width": 1.8 });
      ctx.shape(carG, "circle", { cx: -16, cy: -8, r: 8, fill: "#0f172a" });
      ctx.shape(carG, "circle", { cx: 16, cy: -8, r: 8, fill: "#0f172a" });

      const pullMax = gear === 1 ? 36 : gear === 2 ? 22 : 12;
      const climbing = pullMax > hillDeg;
      callout(ctx, scene, 150, 74, `Gear ${gear}: ${climbing ? "Climbing Strong!" : "Too Steep — Shift Down!"}`, {
        fontSize: 12.5,
        stroke: climbing ? "#047857" : "#be123c",
      });

      moveHandle(hillHandle, x1, y1);
      ctx.status(climbing ? `Gear ${gear} climbs a ${hillDeg}° hill cleanly!` : `Stalling on ${hillDeg}° hill — shift down to Gear 1 (Low)!`, climbing ? "good" : "warn");
      setReadout(ctx, [
        ["Hill Slope", `${hillDeg}°`],
        ["Selected Gear", gear === 1 ? "Gear 1 (Low/Strong)" : gear === 2 ? "Gear 2 (Medium)" : "Gear 3 (High/Fast)"],
        ["Climb Status", climbing ? "Pulling Up" : "Rolling Back!"],
      ]);
    }

    const gearChips = ctx.chipGroup(
      [
        { value: 1, label: "1 · Low" },
        { value: 2, label: "2 · Med" },
        { value: 3, label: "3 · High" },
      ],
      1,
      (v) => {
        gear = Number(v);
        render();
      },
    );
    ctx.controls.append(gearChips);

    render();
  }

  const unit1Chapters = [
    {
      id: "tire-lugs",
      tier: "3-6",
      icon: "🔧",
      title: "Tire Air & Star Lugs",
      prompt: "Drag the air hose onto the tire valve, then tap 5 lug nuts in a star!",
      speech: {
        en: "Pump the tire into the green zone, then tighten the five lug nuts in a star pattern.",
        fr: "Gonfle le pneu dans la zone verte, puis serre les cinq écrous en étoile.",
        zh: "把轮胎打气到绿色区域，再按五角星顺序拧紧五个螺母。",
        yue: "將車胎打氣去綠色區，跟住按星星順序扭緊五粒螺絲母。",
      },
      biggerIdea: {
        summary: "Correct tire pressure keeps the tread flat on the road, and tightening lug nuts in a criss-cross star pulls the wheel flush without warping the brake rotor.",
        formula: "P_target ≈ 32–35 PSI (220–240 kPa)\nStar sequence: 1 → 3 → 5 → 2 → 4",
        note: "Tightening nuts in a circle can tilt the hub on one side before the opposite side seats.",
      },
      mount: (ctx) => mountTireLugs(wrapCtx(ctx)),
    },
    {
      id: "battery-fuses",
      tier: "3-6",
      icon: "🔋",
      title: "12V Jump & Fuse Box",
      prompt: "Clip jumper cables in safe 1-2-3-4 order, then replace the blown fuse!",
      speech: {
        en: "Clip red to dead positive, red to donor positive, black to donor negative, and black to bare metal ground.",
        fr: "Pince rouge sur plus déchargé, rouge sur donneur, noir sur moins donneur, puis noir sur le châssis.",
        zh: "按安全顺序夹好电瓶线：先夹正极，最后把负极夹在车架金属上，再更换烧断的保险丝。",
        yue: "按安全順序夾好過江龍：先夾正極，最後負極夾車架金屬，再換返粒燒咗嘅保險絲。",
      },
      biggerIdea: {
        summary: "Connecting the final black clamp to unpainted chassis metal keeps any tiny spark away from hydrogen gas near the battery.",
        formula: "Safe order: 1.(+ Dead) → 2.(+ Donor) → 3.(− Donor) → 4.(Chassis Ground)",
        note: "Automotive blade fuses melt intentionally during overcurrent so wires do not catch fire.",
      },
      mount: (ctx) => mountBatteryFuses(wrapCtx(ctx)),
    },
    {
      id: "steering-wheel-turn",
      tier: "3-6",
      icon: "🚗",
      title: "Steering Wheel Turn",
      prompt: "Turn the steering wheel handle and watch the front tires guide the car!",
      speech: {
        en: "Spin the steering wheel left or right and watch the front tires bend the car around the corner.",
        fr: "Tourne le volant à gauche ou à droite pour voir les roues avant guider la voiture.",
        zh: "向左或向右转动方向盘，看看前轮怎样带动汽车转弯。",
        yue: "向左或者向右轉動軚盤，睇吓前轆點樣帶住架車轉彎。",
      },
      biggerIdea: {
        summary: "A steering rack slides sideways when you spin the wheel, angling both front tires together so the car rolls smoothly along a curve.",
        formula: "δ_wheel ≈ θ_steering / R_rack   (R_rack ≈ 4:1 visual)",
        note: "Modern power steering adds electric or hydraulic assist so turning heavy tires feels effortless.",
      },
      mount: (ctx) => mountSteeringWheelTurn(wrapCtx(ctx)),
    },
    {
      id: "gas-brake-pedals",
      tier: "3-6",
      icon: "🚦",
      title: "Gas & Brake Pedals",
      prompt: "Push the green Gas pedal to speed up and the red Brake pedal to stop!",
      speech: {
        en: "Drag the green gas pedal to speed up and the red brake pedal to stop smoothly at the sign.",
        fr: "Appuie sur l'accélérateur vert pour accélérer et sur le frein rouge pour t'arrêter au panneau.",
        zh: "按下绿色油门踏板加速，按下红色刹车踏板在停车牌前平稳停下。",
        yue: "踩綠色油門加速，踩紅色迫力踏板喺停車牌前穩陣停低。",
      },
      biggerIdea: {
        summary: "The gas pedal sends energy to push the car faster, while the brake pedal squeezes the wheels to turn motion safely into warmth.",
        formula: "a = F_drive / m − F_brake / m",
        note: "Gentle braking starts early so you glide to a smooth stop instead of jerking.",
      },
      mount: (ctx) => mountGasBrakePedals(wrapCtx(ctx)),
    },
    {
      id: "bouncy-suspension-bumps",
      tier: "3-6",
      icon: "🚙",
      title: "Bouncy Suspension Bumps",
      prompt: "Drag the speed bump taller and test Soft vs. Stiff shocks over the bump!",
      speech: {
        en: "Make the speed bump taller and switch between soft bouncy springs and firm shocks.",
        fr: "Agrandis le dos-d'âne et compare des ressorts souples et des amortisseurs fermes.",
        zh: "把减速带调高，对比软弹簧和硬减振器压过路面时的弹跳。",
        yue: "將減速帶拉高，比較軟彈簧同硬避震器過壆時嘅彈跳。",
      },
      biggerIdea: {
        summary: "Springs soak up road bumps so the car body glides smoothly, while shock absorbers stop the spring from bouncing up and down forever.",
        formula: "F_spring = −k · Δz,   F_damper = −c · v_z",
        note: "Without shock dampers, a car would keep hopping like a pogo stick after every bump!",
      },
      mount: (ctx) => mountBouncySuspension(wrapCtx(ctx)),
    },
    {
      id: "headlights-horn",
      tier: "3-6",
      icon: "💡",
      title: "Headlights & Horn",
      prompt: "Aim the golden headlight beam at the night cones and honk the friendly horn!",
      speech: {
        en: "Aim the headlights onto the night road cones and test low beam, high beam, and the horn.",
        fr: "Oriente les phares sur les cônes de nuit et essaie les feux de croisement, de route et le klaxon.",
        zh: "调节夜间车灯照射角度照亮路锥，切换近光灯和远光灯，并按响喇叭。",
        yue: "調較夜晚車頭燈照射角度照亮雪糕筒，切換低燈高燈仲可以撳喇叭。",
      },
      biggerIdea: {
        summary: "Low beams point slightly downward to light the road ahead without blinding oncoming drivers, while high beams reach far down dark empty roads.",
        formula: "Low beam dip ≈ 1° downward · Dual horn: 415 Hz + 523 Hz",
        note: "Two horn notes played together carry farther through traffic noise than a single beep.",
      },
      mount: (ctx) => mountHeadlightsHorn(wrapCtx(ctx)),
    },
    {
      id: "wide-skinny-tires",
      tier: "3-6",
      icon: "🌧️",
      title: "Wide vs Skinny Tire Grip",
      prompt: "Switch Dry vs. Rain and race Wide Slicks vs. Grooved Rain Tires around a curve!",
      speech: {
        en: "Compare skinny, wide slick, and grooved rain tires on dry pavement and wet puddles.",
        fr: "Compare pneus fins, larges lisses et rainurés sur route sèche et sous la pluie.",
        zh: "在晴天和雨天积水弯道上，对比窄胎、宽光头胎和排水花纹胎的抓地力。",
        yue: "喺乾地同濕水彎路比較窄胎、闊光頭胎同排水紋車胎嘅抓地力。",
      },
      biggerIdea: {
        summary: "Wide slick tires grip dry tracks best, but deep grooves in rain tires channel puddles away so rubber stays touching the asphalt!",
        formula: "F_grip ≤ μ · N   (Water film drops μ near 0.1!)",
        note: "When water lifts a smooth tire off the road, it is called hydroplaning.",
      },
      mount: (ctx) => mountWideSkinnyTires(wrapCtx(ctx)),
    },
    {
      id: "traffic-sign-match",
      tier: "3-6",
      icon: "🛑",
      title: "Traffic Sign Match",
      prompt: "Drag the little car toward the road sign and tap the matching safe driving card!",
      speech: {
        en: "Roll the car toward the road sign and tap whether to stop, slow down, or go.",
        fr: "Fais avancer la voiture vers le panneau et choisis s'il faut s'arrêter, ralentir ou avancer.",
        zh: "把小汽车拖动到路标前，点击对应的安全驾驶动作卡片。",
        yue: "拖架車仔去路牌前面，揀啱對應嘅安全駕駛動作卡片。",
      },
      biggerIdea: {
        summary: "Traffic signs use bright colors and unmistakable shapes—red octagons always mean STOP, yellow diamonds warn you to slow down, and green circles mean GO.",
        formula: "Octagon = STOP · Diamond = WARN · Green = GO",
        note: "Distinctive shapes help drivers recognize STOP signs even from the back or in snow.",
      },
      mount: (ctx) => mountTrafficSignMatch(wrapCtx(ctx)),
    },
    {
      id: "hill-climb-shift",
      tier: "3-6",
      icon: "⛰️",
      title: "Hill-Climb Gear Shift",
      prompt: "Drag the hill steeper and shift into Gear 1 Low so the car climbs without stalling!",
      speech: {
        en: "Make the hill steeper and shift into low gear so the car has strong pulling power.",
        fr: "Rends la pente plus raide et passe en première vitesse pour grimper avec plus de force.",
        zh: "把山坡拉陡，挂入强力低速挡，帮小汽车顺利爬上山顶。",
        yue: "將山坡拉斜啲，轉入低波增強扭力，幫架車順利爬上山頂。",
      },
      biggerIdea: {
        summary: "Low gear spins the engine faster for each turn of the wheels, trading top speed for strong uphill climbing force.",
        formula: "F_climb = (τ_engine · r_gear) / R_wheel ≥ m g sin θ",
        note: "Steep mountain grades require lower gears both going up for torque and coming down for engine braking.",
      },
      mount: (ctx) => mountHillClimbShift(wrapCtx(ctx)),
    },
  ];

  window.BabyCarsUnit1Chapters = unit1Chapters;

  const units = [
    {
      id: "u1-garage-play",
      level: "3-6",
      course: "Garage Play & Driving Basics",
      title: "Unit 1 · Tires, Pedals, Bumps & Hills",
      shortTitle: "Unit 1 · Play",
      icon: "🚗",
      script: "units/u1-garage-play.js",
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
      id: "u2-forces-geometry",
      level: "7-12",
      course: "Forces, Turning & Energy",
      title: "Unit 2 · Gears, Ackermann, Drag & Safety",
      shortTitle: "Unit 2 · Forces",
      icon: "⚙️",
      script: "units/u2-forces-geometry.js",
      chapters: [
        { id: "oil-coolant", tier: "7-12", title: "Oil Dipstick & Coolant", icon: "💧", prompt: "Check the dipstick, change oil & filter, and cool the engine before checking coolant!", formula: "Dipstick: Pull→Wipe→Read · Coolant T < 45°C" },
        { id: "gear-torque-multiplier", tier: "7-12", title: "Gear Ratios & Torque", icon: "⚙️", prompt: "Resize the driven gear teeth to multiply axle torque and climb steep ramps!", formula: "r = Z_driven / Z_drive,  τ_out = r · τ_in" },
        { id: "ackermann-turning", tier: "7-12", title: "Ackermann Turn Geometry", icon: "📐", prompt: "Drag steering angle δ to align inner and outer wheel normals at the turn center!", formula: "cot δ_o − cot δ_i = w / L" },
        { id: "friction-circle-rain", tier: "7-12", title: "Friction Circle vs Rain", icon: "🎯", prompt: "Drag the traction vector (Fx, Fy) inside the μN grip circle on Dry, Rain, or Ice!", formula: "√(Fx² + Fy²) ≤ μ N" },
        { id: "air-drag-wind-tunnel", tier: "7-12", title: "Air Drag v² Wind Tunnel", icon: "💨", prompt: "Crank wind tunnel speed v and compare Boxy Van, Sedan, and Tear-Drop Cd!", formula: "F_drag = ½ ρ Cd A v²" },
        { id: "battery-vs-gas-range", tier: "7-12", title: "EV Battery vs Gas Range", icon: "🔋", prompt: "Drag cruise speed and hill grade to compare 88% EV vs 25% Gas energy efficiency!", formula: "E_wheel = η · E_stored,  P_drag ∝ v³" },
        { id: "differential-corner-split", tier: "7-12", title: "Differential Corner Split", icon: "🔀", prompt: "Tighten corner radius R to see outer wheels spin faster along a longer arc!", formula: "ω_out / ω_in = (R + w/2) / (R − w/2)" },
        { id: "crumple-zone-impulse", tier: "7-12", title: "Crumple Zone Cushion", icon: "🛡️", prompt: "Stretch the front crumple zone Δx to cut peak crash G-force by spreading impulse!", formula: "F_avg · Δt = m · Δv  ⇒  F_avg = ½ m v² / Δx" },
        { id: "headlight-parabolic-mirror", tier: "7-12", title: "Parabolic Headlight Mirror", icon: "🔦", prompt: "Slide the bulb onto focal point F so every reflected ray shoots straight ahead!", formula: "y = x² / (4f)  ⇒  rays from (0,f) reflect parallel" },
      ],
    },
    {
      id: "u3-automotive-systems",
      level: "hs",
      course: "Automotive Engineering Foundations",
      title: "Unit 3 · Hydraulics, ICE, Motors & Aero",
      shortTitle: "Unit 3 · HS Auto",
      icon: "🔥",
      script: "units/u3-automotive-systems.js",
      chapters: [
        { id: "brake-bleed", tier: "hs", title: "Brake Pads & Bleeding", icon: "🛑", prompt: "Swap the worn brake pad, push the piston back, and bleed air bubbles out!", formula: "P = F / A · Bleed: Down→Open→Close→Release" },
        { id: "four-stroke-ice", tier: "hs", title: "4-Stroke ICE & Spark", icon: "🔥", prompt: "Spin the crankshaft through 720° and drag spark advance to hit MBT without knock!", formula: "θ_crank ∈ [0°, 720°) · MBT ≈ 18° BTDC" },
        { id: "obd2-diagnostics", tier: "hs", title: "OBD-II Fault Triage", icon: "📡", prompt: "Plug in the OBD-II scanner, read the live code & waveform, and fix the faulty part!", formula: "P0302 Misfire · P0171 Lean Trim" },
        { id: "weight-transfer-braking", tier: "hs", title: "Weight Transfer & Pitch", icon: "⚖️", prompt: "Drag braking/launch accel ax and CG height h to watch axle load shift ΔN!", formula: "ΔN = m · a_x · h / L" },
        { id: "tire-slip-angle", tier: "hs", title: "Tire Slip Angle & Grip", icon: "🏎️", prompt: "Twist slip angle α and watch contact patch rubber deform before sliding past peak!", formula: "F_y ≈ C_α · α  (linear) → saturates near 8°" },
        { id: "suspension-spring-damper", tier: "hs", title: "Spring-Damper Damping ζ", icon: "📈", prompt: "Tune damping ratio ζ from 0.15 to 1.4 and compare bounce overshoot over a step bump!", formula: "m z̈ + c ż + k z = 0,  ζ = c / (2√(mk))" },
        { id: "ev-motor-torque-rpm", tier: "hs", title: "EV Motor Torque vs RPM", icon: "⚡", prompt: "Scrub motor RPM across constant-torque boost and field-weakening constant power!", formula: "P = τ · ω ≤ P_max,  τ = min(τ_max, P_max/ω)" },
        { id: "regen-braking-efficiency", tier: "hs", title: "Regen vs Friction Blending", icon: "♻️", prompt: "Drag braking g-demand and battery SoC to blend regenerative and hydraulic braking!", formula: "E_regen = η_inv η_gear ∫ P_m dt" },
        { id: "aero-downforce-ld", tier: "hs", title: "Downforce vs Drag L/D", icon: "🪽", prompt: "Tilt rear wing angle α to trade aerodynamic cornering grip against drag penalty!", formula: "F_down = ½ ρ C_L A v²,  L/D = C_L / C_D" },
      ],
    },
    {
      id: "u4-vehicle-dynamics",
      level: "ug",
      course: "Vehicle Dynamics & Powertrains",
      title: "Unit 4 · Bicycle Model, Pacejka, ABS & EV",
      shortTitle: "Unit 4 · UG Core",
      icon: "🎓",
      script: "units/u4-vehicle-dynamics.js",
      chapters: [
        { id: "drivetrain-diff", tier: "ug", title: "Gearbox & Differential", icon: "⚙️", prompt: "Shift gears 1–5, engage the clutch, and compare Open Diff vs. LSD on blue ice!", formula: "τ_axle = τ_e r_g r_f · Open: τ_L = τ_R" },
        { id: "bicycle-lateral-dynamics", tier: "ug", title: "Bicycle Lateral Dynamics", icon: "🧭", prompt: "Slide CG position a/L and speed V to flip Understeer vs Oversteer gradient K_us!", formula: "K_us = (m/L)(b/C_f − a/C_r)" },
        { id: "pacejka-magic-formula", tier: "ug", title: "Pacejka Magic Formula", icon: "📊", prompt: "Drag stiffness B and peak D on the Magic Formula tire curve across Dry & Wet!", formula: "F_y = D sin(C arctan(Bα − E(Bα − arctan(Bα))))" },
        { id: "quarter-car-2dof", tier: "ug", title: "Quarter-Car 2-DOF Modes", icon: "〰️", prompt: "Sweep road frequency f to excite 1.3 Hz body bounce and 11 Hz wheel-hop resonance!", formula: "f_body ≈ (1/2π)√(k_s/m_s),  f_wheel ≈ (1/2π)√((k_s+k_t)/m_u)" },
        { id: "liion-thevenin-thermal", tier: "ug", title: "Li-Ion Thevenin & Runaway", icon: "🔋", prompt: "Push C-rate and ambient heat to watch RC voltage sag and SEI thermal runaway!", formula: "V_t = V_ocv − I R_0 − V_rc,  Q_gen = I²R + Q_SEI" },
        { id: "pmsm-ev-inverter", tier: "ug", title: "PMSM EV Inverter Stepper", icon: "⚡", prompt: "Drag EV throttle and road grade % using the live PMSM drivetrain integrator!", formula: "m v̇ = F_drive − ½ρC_dAv² − mg(C_rr cosθ + sinθ)" },
        { id: "abs-bang-bang-slip", tier: "ug", title: "ABS Slip-Ratio λ ≈ 0.15", icon: "🛑", prompt: "Toggle ABS vs Locked Wheel and tune target slip λ to stop shortest while steering!", formula: "λ = (v − ωR) / v,  μ_peak at λ ≈ 0.12–0.18" },
        { id: "turbocharger-compressor-map", tier: "ug", title: "Turbo Compressor & Surge", icon: "🌀", prompt: "Sweep engine RPM and boost pressure across the compressor map avoiding the Surge Line!", formula: "Π_c = P_2/P_1,  τ_lag · dP_b/dt = P_target − P_b" },
        { id: "nvh-torsional-damper", tier: "ug", title: "NVH Torsional & Cabin ANC", icon: "🔊", prompt: "Tune Dual-Mass Flywheel stiffness k_t & ANC phase to silence driveline boom!", formula: "ω_n = √(k_t (1/J_1 + 1/J_2))" },
      ],
    },
    {
      id: "u5-control-thermal-hybrid",
      level: "ms",
      course: "Automotive Control, Thermal & Hybrid",
      title: "Unit 5 · ESC, Skyhook, Cooling PDE & e-CVT",
      shortTitle: "Unit 5 · MS Control",
      icon: "🎛️",
      script: "units/u5-control-thermal-hybrid.js",
      chapters: [
        { id: "hybrid-ecvt", tier: "ms", title: "Hybrid Planetary eCVT", icon: "♻️", prompt: "Drag the Throttle and Brake pedals to balance ICE, MG1, MG2, and Battery regen!", formula: "ω_S + ρ ω_R = (1 + ρ) ω_C" },
        { id: "ev-hv-safety", tier: "ms", title: "EV High-Voltage Safety", icon: "⚡", prompt: "Follow EV Lockout/Tagout: Gloves → Orange MSD → Bleed Capacitors → Verify 0V → Open!", formula: "V_bus(t) = V_0 e^(−t/τ) < 5 V" },
        { id: "ev-bms-inverter", tier: "ms", title: "BMS & 3-Phase Inverter", icon: "🔌", prompt: "Balance Li-ion cells within 10 mV, then switch 3-phase SiC PWM to spin the PMSM!", formula: "ΔV < 10 mV · SVPWM V_abc" },
        { id: "esc-yaw-dyc", tier: "ms", title: "ESC Yaw-Moment DYC", icon: "🚨", prompt: "Trigger an icy skid and toggle ESC DYC to brake the right wheel and restore yaw rate!", formula: "r_ref = (V/L) δ / (1 + K_us V²),  ΔM_z = K_p(r_ref − r)" },
        { id: "active-skyhook-lqr", tier: "ms", title: "Skyhook, LQR & Road Preview", icon: "🛰️", prompt: "Tune LQR weight q/r or enable LiDAR Road Preview to flatten body heave over bumps!", formula: "u = −K x,  J = ∫(q z_s² + r u²) dt" },
        { id: "double-wishbone-camber", tier: "ms", title: "Double-Wishbone Camber", icon: "📐", prompt: "Drag upper arm pickup and suspension bump z to track Instant Center & Roll Center!", formula: "Δγ/Δz < 0 preserves outside tire contact patch" },
        { id: "thermal-pack-cooling-pde", tier: "ms", title: "Battery Pack Cooling PDE", icon: "🧊", prompt: "Adjust C-rate heat load and coolant flow on the 2D thermal PDE canvas to prevent hotspots!", formula: "ρ c_p ∂T/∂t = k ∇²T + I²R − h(T − T_cool)" },
        { id: "tire-mu-estimator", tier: "ms", title: "Real-Time μ Estimator", icon: "🔎", prompt: "Change road friction μ secretly and excite steering to watch the RLS observer converge!", formula: "θ̂_{k+1} = θ̂_k + K_k (y_k − φ_k^T θ̂_k)" },
      ],
    },
    {
      id: "u6-advanced-mechatronics",
      level: "ms",
      course: "Advanced Mechatronics & Powertrain",
      title: "Unit 6 · Drift, QP Vectoring, FEA & Fuel Cell",
      shortTitle: "Unit 6 · Mechatron",
      icon: "🔬",
      script: "units/u6-advanced-mechatronics.js",
      chapters: [
        { id: "aero-wake-diffuser", tier: "ms", title: "Aero Wake & Diffuser Stall", icon: "🌪️", prompt: "Drop rear ride height h and steepen diffuser angle until Venturi suction stalls!", formula: "C_p = 1 − (V/V_∞)² · Stall if h < h_crit" },
        { id: "drift-phase-portrait", tier: "ms", title: "Drift Phase Portrait", icon: "🌀", prompt: "Drag initial (β, r) sideslip-yaw state on the nonlinear phase portrait and countersteer!", formula: "β̇ = F_y/(mV) − r,  I_z ṙ = a F_yf − b F_yr" },
        { id: "torque-vectoring-qp", tier: "ms", title: "QP Torque Vectoring", icon: "🎛️", prompt: "Drag target (Fx, Mz) wrench and watch QP allocate 4 wheel torques inside friction limits!", formula: "min ½ τ^T W τ  s.t.  B τ = [Fx, Mz]^T, |τ_i| ≤ μN_i R" },
        { id: "solid-state-butler-volmer", tier: "phd", title: "Solid-State Butler-Volmer", icon: "🔋", prompt: "Tune stack pressure & overpotential η to suppress Li dendrite growth through SEI pores!", formula: "j = j_0 [e^{αFη/RT} − e^{−(1−α)Fη/RT}]" },
        { id: "coupled-tire-brush-thermo", tier: "phd", title: "Thermo-Mechanical Tire Brush", icon: "🔥", prompt: "Sweep carcass temperature T from cold glass to blistered hot to trace WLF peak grip!", formula: "log a_T = −C_1(T−T_r)/(C_2+T−T_r)" },
        { id: "crash-fea-honeycomb", tier: "ms", title: "Explicit FEA Honeycomb Crush", icon: "💥", prompt: "Launch the impactor into the 2D FEA honeycomb mesh and watch progressive plastic buckling!", formula: "M ü + K_tan(u) u = F_ext,  Δt ≤ L_min / c" },
        { id: "pem-fuel-cell-hybrid", tier: "phd", title: "H₂ PEM Fuel-Cell ECMS", icon: "💧", prompt: "Tune Pontryagin equivalence s to split highway climbs between H₂ stack and buffer battery!", formula: "min (ṁ_H2 + s · P_batt / Q_LHV)" },
      ],
    },
    {
      id: "u7-phd-autonomy-electrochem",
      level: "phd",
      course: "Doctoral Vehicle Autonomy & Electrochemistry",
      title: "Unit 7 · 14-DOF, NMPC, DFN PDE & Pontryagin",
      shortTitle: "Unit 7 · PhD",
      icon: "🧬",
      script: "units/u7-phd-autonomy-electrochem.js",
      chapters: [
        { id: "ev-thermal-loop", tier: "phd", title: "EV Octovalve Heat Pump", icon: "🌡️", prompt: "Route the 4-way octovalve at -15°C to warm the battery to 25°C for 250 kW fast charging!", formula: "C_th dT_b/dt = Q_scav + COP·P_c − hAΔT" },
        { id: "ekf-torque-vector", tier: "phd", title: "Battery EKF & Vectoring", icon: "🧭", prompt: "Drag the EKF Q/R trust handle to defeat drift, and enable torque vectoring on split-μ ice!", formula: "K_k = P_k H^T (H P_k H^T + R)^{-1}" },
        { id: "multibody-14dof-stability", tier: "phd", title: "14-DOF Multibody Stability", icon: "🕸️", prompt: "Inject crosswind yaw/roll disturbance and speed to test 14-DOF coupled stability margin!", formula: "6-DOF Sprung + 4 Wheel Spin + 4 Unsprung z_u" },
        { id: "nmpc-ggv-obstacle", tier: "phd", title: "NMPC & g-g-v Envelope", icon: "🚧", prompt: "Drag the obstacle cone and speed to watch NMPC steer along the g-g-v friction boundary!", formula: "min Σ ||x_k−x_ref||_Q² + ||Δu_k||_R²,  ||a|| ≤ μ(v)g" },
        { id: "dfn-p2d-battery-pde", tier: "phd", title: "Doyle-Fuller-Newman P2D PDE", icon: "⚛️", prompt: "Crank C-rate on the P2D electrochemical PDE canvas to observe electrolyte & particle gradients!", formula: "ε ∂c_e/∂t = ∂/∂x(D_eff ∂c_e/∂x) + a(1−t_+)j" },
        { id: "tire-hydroplaning-fsi", tier: "phd", title: "Tire Hydroplaning FSI", icon: "🌊", prompt: "Drag speed past Horne's liftoff Vp = 10.35√P and deepen tread grooves on the FSI wedge!", formula: "∂/∂x(h³ ∂p/∂x) = 6ηU ∂h/∂x,  V_p = 10.35√P_psi" },
        { id: "pontryagin-min-time-race", tier: "phd", title: "Pontryagin Min-Time Line", icon: "🏁", prompt: "Drag hairpin apex curvature κ to solve backward-forward bang-bang throttle/brake switching!", formula: "v_max(s) = √(μg / |κ(s)|),  H = 1 + λ^T f(x,u)" },
        { id: "wireless-maglev-pareto", tier: "phd", title: "Pareto, Inductive & Maglev", icon: "🧲", prompt: "Switch Multi-Motor Pareto, Dynamic Inductive Road Coils, and Active Maglev Gap control!", formula: "k_coupling = M/√(L_1 L_2),  F_mag = B²A / (2μ_0)" },
      ],
    },
    {
      id: "u8-extra-motorsport-challenges",
      level: "phd",
      course: "Extra Material · Motorsport & Frontier Case Studies",
      title: "Unit 8 · Extra: Le Mans, F1, Dakar & Challenges",
      shortTitle: "Unit 8 · Extra",
      icon: "🌟",
      isExtra: true,
      script: "units/u8-extra-motorsport-challenges.js",
      chapters: [
        { id: "dakar-sand-deflation", tier: "3-6", isExtra: true, title: "Case Study: Dakar Sand Tires", icon: "🏜️", prompt: "Deflate tire PSI from 36 down to 14 PSI so the wider footprint floats across soft desert sand!", formula: "A_contact ≈ Load / P_tire  ⇒  P↓ floats on sand" },
        { id: "baja-bump-stop", tier: "7-12", isExtra: true, title: "Case Study: Baja Trophy Truck", icon: "🏜️", prompt: "Tune hydraulic bump-stop pressure so landing a huge desert jump never bottoms out!", formula: "E_landing = mgh = ∫ F_travel dz" },
        { id: "lemans-pit-energy", tier: "hs", isExtra: true, title: "Case Study: Le Mans Pit Energy", icon: "⏱️", prompt: "Compare 1000V hyper-charging vs high-flow fuel stops over a 24-hour endurance stint!", formula: "t_pit = ΔE / (V_bus · I_max · η)" },
        { id: "challenge-wet-downhill-abs", tier: "hs", isExtra: true, title: "Challenge: Wet Downhill ABS", icon: "🏆", prompt: "Tune front/rear brake bias and ABS target slip so the car stops 10m before the barrier!", formula: "d_stop = v₀² / (2 g (μ_eff cosθ − sinθ))" },
        { id: "f1-drs-porpoising", tier: "ug", isExtra: true, title: "Case Study: F1 DRS & Porpoising", icon: "🏎️", prompt: "Pop open the DRS wing flap on straights and tune Venturi floor stiffness to stop porpoising!", formula: "F_z = ½ ρ C_L(h) A v² · Stall limit cycle" },
        { id: "landspeed-centrifugal-stress", tier: "ug", isExtra: true, title: "Frontier: Supersonic Wheel Stress", icon: "🚀", prompt: "Spin solid forged aluminum wheels toward Mach 1 and watch hoop stress σ_θ = ρω²r² climb!", formula: "σ_θ ≈ ρ ω² r² ≤ σ_yield / SF" },
        { id: "ev-800v-winter-heatpump", tier: "ms", isExtra: true, title: "Case Study: 800V Winter Range", icon: "❄️", prompt: "Switch Resistive PTC vs Heat Pump at -20°C and 800V SiC inverter to rescue winter EV range!", formula: "P_cab = Q_loss / COP,  I²R_cable ∝ 1 / V_bus²" },
        { id: "nurburgring-brake-fade", tier: "phd", isExtra: true, title: "Frontier: Nürburgring Rotor Fade", icon: "🔥", prompt: "Hammer repeated 280 km/h braking zones and cool carbon-ceramic vs iron rotors before fade!", formula: "C_r dT/dt = P_brk − hA(T−T_∞) − εσA(T⁴−T_∞⁴)" },
        { id: "solar-nuna-cda", tier: "phd", isExtra: true, title: "Case Study: Solar Nuna CdA=0.07", icon: "☀️", prompt: "Sculpt canopy camber & wheel fairings toward CdA = 0.07 m² to cruise at 100 km/h on 1 kW!", formula: "P_total = (½ ρ CdA v² + C_rr mg) v ≤ P_solar" },
      ],
    },
  ];

  S.create({
    id: "cars",
    title: "Car Garage",
    icon: "🚗",
    subtitle: "68 interactive labs from turning the wheel to 14-DOF stability & battery PDEs.",
    help: "Drag handles on tools and curves, tap gears or pedals, or open All Chapters from Ages 3–6 to PhD!",
    units,
    initialChapters: unit1Chapters,
  });
})();
