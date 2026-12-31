/* Calculus · Change Playground — 68 interactive chapters across 8 units (Ages 3–6 to PhD + Extra). */
(() => {
  const S = window.StemStudio;
  const EC = window.StemEngines?.common;
  const clamp = EC ? EC.clamp : (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const lerp = EC ? EC.lerp : (a, b, t) => a + (b - a) * t;
  const safeDiv = EC
    ? EC.safeDiv
    : (n, d, fb = 0) => (!Number.isFinite(n) || !Number.isFinite(d) || d === 0 ? fb : n / d);
  const fmt = EC
    ? EC.fmt
    : (v, d = 2) => {
        if (!Number.isFinite(v)) return "0";
        const n = Math.abs(v) < 1e-9 ? 0 : v;
        return n.toFixed(d);
      };

  function wrapCtx(ctx) {
    if (ctx.__calcWrapped) return ctx;
    ctx.__calcWrapped = true;
    const origShape = ctx.shape;
    const origHandle = ctx.handle;
    const origStatus = ctx.status;
    let activeDrag = null;

    ctx.shape = (parent, tag, attrs, text) =>
      origShape(
        parent,
        tag,
        tag === "text" ? { fill: "var(--calc-ink)", ...(attrs || {}) } : attrs,
        text,
      );

    ctx.status = (msg, tone = "") => {
      const s = String(msg || "");
      origStatus(s.length > 74 ? s.slice(0, 73) + "…" : s, tone);
    };

    if (typeof origHandle === "function") {
      ctx.handle = (svgParent, x, y, opts = {}) => {
        const idx = svgParent && svgParent.children ? svgParent.children.length : 0;
        const key = `${opts.label || ""}|${opts.attrs?.["aria-label"] || ""}|${idx}`;
        const g = origHandle(svgParent, x, y, opts);
        if (g) {
          g.__calcKey = key;
          g.__calcOnDrag = opts.onDrag || null;
          if (activeDrag && activeDrag.key === key && opts.onDrag) {
            activeDrag.onDrag = opts.onDrag;
            activeDrag.latestNode = g;
          }
        }
        return g;
      };

      const onCaptureDown = (e) => {
        const targetG = e.target && e.target.closest ? e.target.closest(".stem-handle") : null;
        if (!targetG || !targetG.__calcKey || !targetG.__calcOnDrag) return;
        activeDrag = {
          pointerId: e.pointerId,
          key: targetG.__calcKey,
          onDrag: targetG.__calcOnDrag,
          origNode: targetG,
          latestNode: targetG,
          svg: targetG.ownerSVGElement,
        };
      };

      const toSvgPt = (svgRoot, e) => {
        if (svgRoot && typeof svgRoot.getScreenCTM === "function") {
          const ctm = svgRoot.getScreenCTM();
          if (ctm) return new DOMPoint(e.clientX, e.clientY).matrixTransform(ctm.inverse());
        }
        return { x: e.clientX, y: e.clientY };
      };

      const onWinMove = (e) => {
        if (!activeDrag || e.pointerId !== activeDrag.pointerId) return;
        if (activeDrag.origNode.isConnected) return;
        const pt = toSvgPt(activeDrag.svg, e);
        const h = activeDrag.onDrag;
        const fn = typeof h === "function" ? h : h?.onMove;
        fn?.(pt.x, pt.y, e);
      };

      const onWinUp = (e) => {
        if (!activeDrag || e.pointerId !== activeDrag.pointerId) return;
        if (!activeDrag.origNode.isConnected && activeDrag.onDrag && typeof activeDrag.onDrag !== "function") {
          const pt = toSvgPt(activeDrag.svg, e);
          activeDrag.onDrag.onEnd?.(pt.x, pt.y, e);
        }
        activeDrag = null;
      };

      ctx.stage.addEventListener("pointerdown", onCaptureDown, true);
      window.addEventListener("pointermove", onWinMove);
      window.addEventListener("pointerup", onWinUp);
      window.addEventListener("pointercancel", onWinUp);
      ctx.onCleanup(() => {
        activeDrag = null;
        ctx.stage.removeEventListener("pointerdown", onCaptureDown, true);
        window.removeEventListener("pointermove", onWinMove);
        window.removeEventListener("pointerup", onWinUp);
        window.removeEventListener("pointercancel", onWinUp);
      });
    }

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
    if (EC && typeof EC.readout === "function") {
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
    const row = ctx.E("div", { class: "calc-ctrl-row" }, nodes);
    ctx.controls.append(row);
    return row;
  }

  function pathFromPoints(pts) {
    if (!pts || !pts.length) return "";
    return pts
      .filter((p) => Number.isFinite(p[0]) && Number.isFinite(p[1]))
      .map((p, i) => (i === 0 ? "M " : "L ") + p[0].toFixed(1) + " " + p[1].toFixed(1))
      .join(" ");
  }

  function callout(ctx, parent, x, y, text, opts = {}) {
    if (EC && typeof EC.callout === "function") {
      return EC.callout(ctx, parent, x, y, text, {
        bg: "var(--calc-panel)",
        color: "var(--calc-ink)",
        stroke: "var(--calc-line-strong)",
        ...opts,
      });
    }
    return null;
  }

  function makeClip(ctx, svg, id, x = 44, y = 24, width = 552, height = 352, rx = 14) {
    const defs = ctx.shape(svg, "defs", {});
    const clip = ctx.shape(defs, "clipPath", { id });
    ctx.shape(clip, "rect", { x, y, width, height, rx });
    return `url(#${id})`;
  }

  function cssVar(ctx, name, fallback) {
    const val = getComputedStyle(ctx.stage).getPropertyValue(name).trim();
    return val || fallback;
  }

  window.CalcLab = {
    clamp,
    lerp,
    safeDiv,
    fmt,
    wrapCtx,
    moveHandle,
    addReadout,
    ctrlRow,
    pathFromPoints,
    callout,
    makeClip,
    cssVar,
  };

  // --- Unit 1 (Ages 3–6): Synchronous Initial Chapters for 0-fetch Instant Boot ---

  // 1.1: Toy Car Speedometer & Ramp (Preserved Ch.0)
  function mountCarSpeedometer(ctx) {
    const svg = ctx.svg("Toy car climbing a curved distance ramp with live speedometer", "0 0 640 400");
    ctx.stage.append(svg);

    let t = 2.2;
    let playing = false;
    let rafId = 0;
    let lastTs = 0;

    const toPx = (x) => 76 + x * 88;
    const toPy = (y) => 338 - y * 34;

    const plotLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const carHandle = ctx.handle(handleLayer, toPx(t), toPy((t * t) / 2), {
      color: "var(--calc-ink-amber)",
      r: 14,
      hitR: 25,
      label: "t",
      pulse: true,
      attrs: { "aria-label": "Drag time t to drive the toy car" },
      onDrag: {
        onMove: (px) => {
          playing = false;
          const next = clamp(Math.round(((px - 76) / 88) * 10) / 10, 0, 4);
          if (next !== t) {
            t = next;
            ctx.sfx.tone(220 + t * 90, 0.05);
            render();
          }
        },
      },
    });

    function tick(ts) {
      if (!playing) {
        rafId = 0;
        return;
      }
      if (!lastTs) lastTs = ts;
      const dt = Math.min(0.05, (ts - lastTs) / 1000);
      lastTs = ts;
      t += dt * 1.1;
      if (t >= 4) {
        t = 4;
        playing = false;
        ctx.sfx.win();
      }
      render();
      if (playing) rafId = requestAnimationFrame(tick);
      else rafId = 0;
    }

    ctx.onCleanup(() => {
      playing = false;
      if (rafId) cancelAnimationFrame(rafId);
    });

    function render() {
      plotLayer.replaceChildren();
      ctx.shape(plotLayer, "rect", { x: 56, y: 42, width: 388, height: 304, rx: 14, fill: "var(--calc-panel)", stroke: "var(--calc-line)", "stroke-width": 1.6 });
      for (let i = 0; i <= 4; i++) {
        ctx.shape(plotLayer, "line", { x1: toPx(i), y1: 54, x2: toPx(i), y2: 338, stroke: "var(--calc-line)", "stroke-width": 1 });
        ctx.shape(plotLayer, "text", { x: toPx(i), y: 366, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--calc-ink)" }, `${i}s`);
      }

      const pts = [];
      for (let i = 0; i <= 80; i++) {
        const tv = (i / 80) * 4;
        pts.push([toPx(tv), toPy((tv * tv) / 2)]);
      }
      ctx.shape(plotLayer, "path", { d: pathFromPoints(pts), fill: "none", stroke: "var(--calc-ink-teal)", "stroke-width": 4.5 });

      const s = (t * t) / 2;
      const v = t;
      const x1 = Math.max(0, t - 0.65);
      const x2 = Math.min(4, t + 0.65);
      ctx.shape(plotLayer, "line", {
        x1: toPx(x1),
        y1: clamp(toPy(s + v * (x1 - t)), 50, 340),
        x2: toPx(x2),
        y2: clamp(toPy(s + v * (x2 - t)), 50, 340),
        stroke: "var(--calc-ink-amber)",
        "stroke-width": 5,
        "stroke-linecap": "round",
      });

      const cx = toPx(t);
      const cy = toPy(s);
      ctx.shape(plotLayer, "text", { x: cx, y: clamp(cy - 24, 66, 330), "text-anchor": "middle", "font-size": 22 }, "🚗");

      const dx = 532;
      const dy = 192;
      const dr = 64;
      ctx.shape(plotLayer, "circle", { cx: dx, cy: dy, r: dr + 10, fill: "var(--calc-panel)", stroke: "var(--calc-ink-blue)", "stroke-width": 3 });
      ctx.shape(plotLayer, "path", {
        d: `M ${dx - dr + 8} ${dy + 16} A ${dr - 8} ${dr - 8} 0 1 1 ${dx + dr - 8} ${dy + 16}`,
        fill: "none",
        stroke: "var(--calc-line-strong)",
        "stroke-width": 8,
        "stroke-linecap": "round",
      });
      const ang = (-140 + (v / 4) * 280) * (Math.PI / 180) - Math.PI / 2;
      ctx.shape(plotLayer, "line", {
        x1: dx,
        y1: dy,
        x2: dx + Math.cos(ang) * 44,
        y2: dy + Math.sin(ang) * 44,
        stroke: "var(--calc-ink-crimson)",
        "stroke-width": 4.5,
        "stroke-linecap": "round",
      });
      ctx.shape(plotLayer, "circle", { cx: dx, cy: dy, r: 7, fill: "var(--calc-ink-blue)" });
      ctx.shape(plotLayer, "text", { x: dx, y: dy + 42, "text-anchor": "middle", "font-size": 16, "font-weight": 900, fill: "var(--calc-ink-blue)" }, `${fmt(v, 1)} m/s`);
      ctx.shape(plotLayer, "text", { x: dx, y: dy - 86, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800, fill: "var(--calc-muted)" }, "Speedometer");

      moveHandle(carHandle, cx, cy);

      ctx.status(
        v === 0
          ? "🚗 Parked at t = 0: flat slope means speed = 0!"
          : v < 2
            ? `Gentle hill slope at t = ${fmt(t, 1)}s → cruising at ${fmt(v, 1)} m/s`
            : `Steep ramp at t = ${fmt(t, 1)}s → zooming at ${fmt(v, 1)} m/s!`,
      );
      addReadout(ctx, [
        ["Time t", `${fmt(t, 1)} s`],
        ["Distance s(t) = t²/2", `${fmt(s, 2)} m`, "var(--calc-ink-teal)"],
        ["Slope = Speed v(t)", `${fmt(v, 1)} m/s`, "var(--calc-ink-amber)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("▶ Drive Car", () => {
        if (t >= 3.95) t = 0;
        playing = !playing;
        if (playing) {
          lastTs = 0;
          ctx.sfx.whoosh();
          rafId = requestAnimationFrame(tick);
        }
      }, { primary: true }),
      ctx.btn("↺ Start Line (t=0)", () => {
        playing = false;
        t = 0;
        ctx.sfx.pop();
        render();
      }, { className: "calc-btn-sky" }),
    ]);

    render();
  }

  // 1.2: Rain-Bucket Integrator (Preserved)
  function mountRainBuckets(ctx) {
    const svg = ctx.svg("Rain buckets measuring total distance under a speed curve", "0 0 640 400");
    ctx.stage.append(svg);

    let T = 4.0;
    let n = 6;

    const toPx = (x) => 86 + x * 116;
    const toPy = (y) => 332 - y * 60;

    const barLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const endHandle = ctx.handle(handleLayer, toPx(T), 332, {
      color: "var(--calc-ink-blue)",
      r: 13,
      hitR: 25,
      label: "T",
      pulse: true,
      attrs: { "aria-label": "Drag time horizon T" },
      onDrag: {
        onMove: (px) => {
          const next = clamp(Math.round(((px - 86) / 116) * 10) / 10, 1.0, 4.0);
          if (next !== T) {
            T = next;
            ctx.sfx.tone(240 + T * 70, 0.05);
            render();
          }
        },
      },
    });

    function render() {
      barLayer.replaceChildren();
      ctx.shape(barLayer, "rect", { x: 64, y: 44, width: 512, height: 294, rx: 14, fill: "var(--calc-panel)", stroke: "var(--calc-line)", "stroke-width": 1.6 });

      const dt = T / n;
      let sum = 0;
      for (let i = 0; i < n; i++) {
        const tm = (i + 0.5) * dt;
        const h = tm;
        sum += h * dt;
        const bx = toPx(i * dt);
        const bw = dt * 116;
        const by = toPy(h);
        ctx.shape(barLayer, "rect", {
          x: bx + 1,
          y: by,
          width: Math.max(4, bw - 2),
          height: 332 - by,
          rx: 4,
          fill: "var(--calc-sky-bg)",
          "fill-opacity": 0.85,
          stroke: "var(--calc-ink-blue)",
          "stroke-width": 1.8,
        });
      }

      ctx.shape(barLayer, "line", { x1: toPx(0), y1: toPy(0), x2: toPx(4), y2: toPy(4), stroke: "var(--calc-ink-teal)", "stroke-width": 4.5, "stroke-linecap": "round" });
      ctx.shape(barLayer, "line", { x1: 86, y1: 332, x2: 556, y2: 332, stroke: "var(--calc-ink)", "stroke-width": 2.2 });
      for (let i = 0; i <= 4; i++) {
        ctx.shape(barLayer, "text", { x: toPx(i), y: 368, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--calc-ink)" }, `${i}s`);
      }

      callout(ctx, barLayer, 260, 74, `💧 ${n} Rain Buckets · Width Δt = ${fmt(dt, 2)}s`, {
        bg: "var(--calc-sky-bg)",
        color: "var(--calc-sky-fg)",
        stroke: "var(--calc-ink-blue)",
        fontSize: 13.5,
      });

      moveHandle(endHandle, toPx(T), 332);

      const exact = (T * T) / 2;
      ctx.status(`Add more buckets (${n}) to fill every corner under the speed ramp!`);
      addReadout(ctx, [
        ["Time Horizon T", `${fmt(T, 1)} s`],
        ["Buckets (n)", String(n), "var(--calc-ink-blue)"],
        ["Bucket Total", fmt(sum, 2), "var(--calc-ink-blue)"],
        ["Exact Area T²/2", fmt(exact, 2), "var(--calc-ink-teal)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "2", label: "2 Buckets" },
          { value: "4", label: "4" },
          { value: "8", label: "8" },
          { value: "16", label: "16" },
        ],
        String(n),
        (v) => {
          n = Number(v);
          ctx.sfx.chime();
          render();
        },
      ),
    ]);

    render();
  }

  // 1.3: Smooth Hills vs Pointy Corners
  function mountSmoothVsPointy(ctx) {
    const svg = ctx.svg("Smooth hill curve versus sharp pointy mountain peak", "0 0 640 400");
    ctx.stage.append(svg);

    let mode = "smooth"; // smooth | pointy
    let x = 0.0;

    const toPx = (xv) => 320 + xv * 84; // [-2.6, 2.6] -> [101, 539]
    const toPy = (yv) => 326 - yv * 76;

    const fSmooth = (xv) => 2.5 - 0.36 * xv * xv;
    const dfSmooth = (xv) => -0.72 * xv;

    const fPointy = (xv) => 2.5 - 0.9 * Math.abs(xv);
    const dfPointy = (xv) => (Math.abs(xv) < 0.08 ? NaN : xv < 0 ? 0.9 : -0.9);

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const marbleHandle = ctx.handle(handleLayer, toPx(x), toPy(fSmooth(x)), {
      color: "var(--calc-ink-amber)",
      r: 14,
      hitR: 25,
      label: "●",
      pulse: true,
      attrs: { "aria-label": "Slide marble across the hill or pointy peak" },
      onDrag: {
        onMove: (px) => {
          const next = clamp(Math.round(((px - 320) / 84) * 20) / 20, -2.2, 2.2);
          if (next !== x) {
            x = next;
            if (mode === "pointy" && Math.abs(x) < 0.08) ctx.sfx.boing();
            else ctx.sfx.tone(300 - Math.abs(x) * 45, 0.05);
            render();
          }
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      ctx.shape(drawLayer, "rect", { x: 46, y: 38, width: 548, height: 320, rx: 16, fill: "var(--calc-panel)", stroke: "var(--calc-line)", "stroke-width": 1.6 });

      const f = mode === "smooth" ? fSmooth : fPointy;
      const df = mode === "smooth" ? dfSmooth : dfPointy;

      const pts = [];
      for (let i = 0; i <= 100; i++) {
        const xv = -2.4 + (i / 100) * 4.8;
        pts.push([toPx(xv), toPy(f(xv))]);
      }
      ctx.shape(drawLayer, "path", {
        d: pathFromPoints(pts),
        fill: "none",
        stroke: mode === "smooth" ? "var(--calc-ink-teal)" : "var(--calc-ink-crimson)",
        "stroke-width": 5,
        "stroke-linejoin": mode === "smooth" ? "round" : "miter",
      });

      const y = f(x);
      const slope = df(x);
      const atTip = mode === "pointy" && Math.abs(x) < 0.08;

      if (atTip) {
        // Show two conflicting left & right tangent arrows at the kink
        ctx.shape(drawLayer, "line", { x1: toPx(-0.8), y1: toPy(fPointy(0) - 0.9 * 0.8), x2: toPx(0.35), y2: toPy(fPointy(0) + 0.9 * 0.35), stroke: "var(--calc-ink-blue)", "stroke-width": 3.5, "stroke-dasharray": "6 4" });
        ctx.shape(drawLayer, "line", { x1: toPx(-0.35), y1: toPy(fPointy(0) + 0.9 * 0.35), x2: toPx(0.8), y2: toPy(fPointy(0) - 0.9 * 0.8), stroke: "var(--calc-ink-amber)", "stroke-width": 3.5, "stroke-dasharray": "6 4" });
        callout(ctx, drawLayer, 320, 74, "⚡ Sharp Corner! Left slope +0.9 ≠ Right slope −0.9", {
          bg: "var(--calc-rose-bg)",
          color: "var(--calc-rose-fg)",
          stroke: "var(--calc-ink-crimson)",
          fontSize: 13,
        });
      } else {
        const span = 0.7;
        ctx.shape(drawLayer, "line", {
          x1: toPx(x - span),
          y1: clamp(toPy(y - slope * span), 48, 344),
          x2: toPx(x + span),
          y2: clamp(toPy(y + slope * span), 48, 344),
          stroke: "var(--calc-ink-amber)",
          "stroke-width": 4.5,
          "stroke-linecap": "round",
        });
        callout(ctx, drawLayer, 320, 74, mode === "smooth" ? "✨ Smooth Hill: tangent tilts gently!" : "Straight roof side: constant slope", {
          bg: mode === "smooth" ? "var(--calc-mint-bg)" : "var(--calc-amber-bg)",
          color: mode === "smooth" ? "var(--calc-mint-fg)" : "var(--calc-amber-fg)",
          stroke: mode === "smooth" ? "var(--calc-ink-teal)" : "var(--calc-ink-amber)",
          fontSize: 13,
        });
      }

      // Slope zoom preview lens in bottom-right corner
      const lx = 516;
      const ly = 286;
      ctx.shape(drawLayer, "circle", { cx: lx, cy: ly, r: 52, fill: "var(--calc-panel-alt)", stroke: "var(--calc-line-strong)", "stroke-width": 2.4 });
      ctx.shape(drawLayer, "text", { x: lx, y: ly - 32, "text-anchor": "middle", "font-size": 10.5, "font-weight": 800, fill: "var(--calc-muted)" }, "Zoom Lens");
      if (atTip) {
        ctx.shape(drawLayer, "polyline", { points: `${lx - 32},${ly + 20} ${lx},${ly - 12} ${lx + 32},${ly + 20}`, fill: "none", stroke: "var(--calc-ink-crimson)", "stroke-width": 3.5 });
      } else {
        const dyL = clamp(-slope * 26, -26, 26);
        ctx.shape(drawLayer, "line", { x1: lx - 30, y1: ly - dyL, x2: lx + 30, y2: ly + dyL, stroke: "var(--calc-ink-teal)", "stroke-width": 3.5, "stroke-linecap": "round" });
      }

      moveHandle(marbleHandle, toPx(x), toPy(y), atTip ? "var(--calc-ink-crimson)" : "var(--calc-ink-amber)");

      ctx.status(
        atTip
          ? "Ouch! Sharp V-corner has two different slopes — no single tangent!"
          : Math.abs(x) < 0.12 && mode === "smooth"
            ? "Smooth peak! Right at the top, the hill levels flat (slope = 0)!"
            : "Slide the marble across the crest to feel smooth vs pointy slopes!",
        atTip ? "warn" : "good",
      );
      addReadout(ctx, [
        ["Hill Shape", mode === "smooth" ? "Smooth Parabola" : "Pointy V-Roof"],
        ["Position x", fmt(x, 2)],
        ["Tangent Slope", atTip ? "Undefined (Kink!)" : fmt(slope, 2), atTip ? "var(--calc-ink-crimson)" : "var(--calc-ink-teal)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "smooth", label: "Smooth Hill" },
          { value: "pointy", label: "Pointy Peak" },
        ],
        mode,
        (v) => {
          mode = v;
          ctx.sfx.pop();
          render();
        },
      ),
      ctx.btn("Jump to Top (x=0)", () => {
        x = 0;
        if (mode === "pointy") ctx.sfx.boing();
        else ctx.sfx.win();
        render();
      }, { className: "calc-btn-amber" }),
    ]);

    render();
  }

  // 1.4: Shrinking Steps to Zero
  function mountShrinkingStepsZero(ctx) {
    const svg = ctx.svg("Frog hopping halfway each step toward the finish flag", "0 0 640 400");
    ctx.stage.append(svg);

    let hops = 2;
    let totalGoal = 8.0;

    const toPx = (x) => 76 + (x / 8.0) * 488;
    const baseLineY = 266;

    const sceneLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const goalHandle = ctx.handle(handleLayer, toPx(totalGoal), baseLineY + 52, {
      color: "var(--calc-ink-teal)",
      r: 13,
      hitR: 25,
      label: "F",
      attrs: { "aria-label": "Drag finish flag distance" },
      onDrag: {
        onMove: (px) => {
          const next = clamp(Math.round(((px - 76) / 488) * 8.0 * 2) / 2, 4.0, 8.0);
          if (next !== totalGoal) {
            totalGoal = next;
            ctx.sfx.tone(240 + totalGoal * 30, 0.05);
            render();
          }
        },
      },
    });

    function render() {
      sceneLayer.replaceChildren();
      ctx.shape(sceneLayer, "rect", { x: 42, y: 40, width: 556, height: 320, rx: 16, fill: "var(--calc-panel)", stroke: "var(--calc-line)", "stroke-width": 1.6 });

      // Pond line
      ctx.shape(sceneLayer, "line", { x1: 76, y1: baseLineY, x2: 564, y2: baseLineY, stroke: "var(--calc-line-strong)", "stroke-width": 3, "stroke-linecap": "round" });

      let pos = 0;
      const colors = ["var(--calc-ink-teal)", "var(--calc-ink-blue)", "var(--calc-ink-violet)", "var(--calc-ink-amber)"];
      for (let i = 0; i < hops; i++) {
        const nextPos = pos + (totalGoal - pos) * 0.5;
        const x1 = toPx(pos);
        const x2 = toPx(nextPos);
        const arcH = Math.max(14, (x2 - x1) * 0.42);
        const midX = (x1 + x2) * 0.5;
        const c = colors[i % colors.length];
        ctx.shape(sceneLayer, "path", {
          d: `M ${x1} ${baseLineY} Q ${midX} ${baseLineY - arcH * 1.4} ${x2} ${baseLineY}`,
          fill: "none",
          stroke: c,
          "stroke-width": 3.5,
          "stroke-linecap": "round",
        });
        ctx.shape(sceneLayer, "circle", { cx: x2, cy: baseLineY, r: 5, fill: c });
        if (x2 - x1 > 34) {
          ctx.shape(sceneLayer, "text", { x: midX, y: baseLineY - arcH * 0.85, "text-anchor": "middle", "font-size": 11.5, "font-weight": 800, fill: c }, fmt(nextPos - pos, 2));
        }
        pos = nextPos;
      }

      const gap = totalGoal - pos;
      // Finish flag
      const fx = toPx(totalGoal);
      ctx.shape(sceneLayer, "line", { x1: fx, y1: baseLineY, x2: fx, y2: baseLineY - 56, stroke: "var(--calc-ink)", "stroke-width": 3 });
      ctx.shape(sceneLayer, "text", { x: fx + 8, y: baseLineY - 38, "font-size": 22 }, "🚩");

      // Frog at current pos
      ctx.shape(sceneLayer, "text", { x: toPx(pos), y: baseLineY - 12, "text-anchor": "middle", "font-size": 24 }, "🐸");

      // Remaining tiny gap bracket
      ctx.shape(sceneLayer, "line", { x1: toPx(pos), y1: baseLineY + 18, x2: fx, y2: baseLineY + 18, stroke: "var(--calc-ink-crimson)", "stroke-width": 3 });
      callout(ctx, sceneLayer, 320, 76, `After ${hops} half-hops: gap left = ${fmt(gap, 4)} (shrinks toward 0!)`, {
        bg: gap < 0.05 ? "var(--calc-mint-bg)" : "var(--calc-sky-bg)",
        color: gap < 0.05 ? "var(--calc-mint-fg)" : "var(--calc-sky-fg)",
        stroke: gap < 0.05 ? "var(--calc-ink-teal)" : "var(--calc-ink-blue)",
        fontSize: 13,
      });

      moveHandle(goalHandle, fx, baseLineY + 52);

      ctx.status(
        gap < 0.05
          ? `🐸 Tiny gap ${fmt(gap, 4)}! Cutting in half forever reaches the flag as a limit!`
          : `Tap Halfway Hop to watch each step shrink closer to zero!`,
        gap < 0.05 ? "good" : "",
      );
      addReadout(ctx, [
        ["Hops Taken", String(hops), "var(--calc-ink-blue)"],
        ["Distance Hopped", fmt(pos, 4), "var(--calc-ink-teal)"],
        ["Remaining Gap", fmt(gap, 4), gap < 0.05 ? "var(--calc-ink-green)" : "var(--calc-ink-crimson)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("🐸 +1 Halfway Hop", () => {
        hops = clamp(hops + 1, 1, 12);
        if (hops >= 8) ctx.sfx.win();
        else ctx.sfx.chime();
        render();
      }, { primary: true }),
      ctx.btn("↺ Reset (1 Hop)", () => {
        hops = 1;
        ctx.sfx.pop();
        render();
      }, { className: "calc-btn-sky" }),
    ]);

    render();
  }

  // 1.5: Balancing Area Blocks (Mean Height)
  function mountBalancingAreaBlocks(ctx) {
    const svg = ctx.svg("Balancing stacked blocks into equal-height average bars", "0 0 640 400");
    ctx.stage.append(svg);

    let heights = [2, 6, 4, 4]; // sum = 16, mean = 4
    let leveled = false;

    const colCenters = [150, 260, 370, 480];
    const baseY = 330;
    const unitH = 34;

    const boardLayer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});

    const colHandles = heights.map((h, idx) =>
      ctx.handle(handleLayer, colCenters[idx], baseY - h * unitH, {
        color: "var(--calc-ink-amber)",
        r: 12,
        hitR: 24,
        label: String(idx + 1),
        attrs: { "aria-label": `Drag height of stack ${idx + 1}` },
        onDrag: {
          onMove: (_px, py) => {
            leveled = false;
            const nextH = clamp(Math.round((baseY - py) / unitH), 1, 7);
            if (nextH !== heights[idx]) {
              heights[idx] = nextH;
              ctx.sfx.tone(240 + nextH * 45, 0.05);
              render();
            }
          },
        },
      }),
    );

    function render() {
      boardLayer.replaceChildren();
      ctx.shape(boardLayer, "rect", { x: 48, y: 42, width: 544, height: 318, rx: 16, fill: "var(--calc-panel)", stroke: "var(--calc-line)", "stroke-width": 1.6 });

      const total = heights.reduce((a, b) => a + b, 0);
      const mean = total / 4;
      const meanY = baseY - mean * unitH;

      // Dashed average line
      ctx.shape(boardLayer, "line", { x1: 82, y1: meanY, x2: 558, y2: meanY, stroke: "var(--calc-ink-teal)", "stroke-width": 3, "stroke-dasharray": "7 5" });
      callout(ctx, boardLayer, 502, clamp(meanY - 22, 68, 310), `Avg = ${fmt(mean, 2)}`, {
        bg: "var(--calc-mint-bg)",
        color: "var(--calc-mint-fg)",
        stroke: "var(--calc-ink-teal)",
        fontSize: 12.5,
      });

      const shown = leveled ? [mean, mean, mean, mean] : heights;
      shown.forEach((val, idx) => {
        const cx = colCenters[idx];
        const whole = Math.floor(val);
        const frac = val - whole;
        for (let b = 0; b < whole; b++) {
          ctx.shape(boardLayer, "rect", {
            x: cx - 36,
            y: baseY - (b + 1) * unitH + 2,
            width: 72,
            height: unitH - 4,
            rx: 7,
            fill: leveled ? "var(--calc-mint-bg)" : "var(--calc-sky-bg)",
            stroke: leveled ? "var(--calc-ink-teal)" : "var(--calc-ink-blue)",
            "stroke-width": 2,
          });
        }
        if (frac > 0.05) {
          const fh = frac * unitH;
          ctx.shape(boardLayer, "rect", {
            x: cx - 36,
            y: baseY - val * unitH + 2,
            width: 72,
            height: Math.max(4, fh - 3),
            rx: 5,
            fill: "var(--calc-amber-bg)",
            stroke: "var(--calc-ink-amber)",
            "stroke-width": 1.8,
          });
        }
        moveHandle(colHandles[idx], cx, baseY - heights[idx] * unitH);
      });

      ctx.shape(boardLayer, "line", { x1: 82, y1: baseY, x2: 558, y2: baseY, stroke: "var(--calc-ink)", "stroke-width": 2.2 });
      callout(ctx, boardLayer, 240, 72, leveled ? "⚖️ All 4 stacks leveled — same total area!" : "Drag any stack top or tap Level Blocks!", {
        bg: leveled ? "var(--calc-mint-bg)" : "var(--calc-amber-bg)",
        color: leveled ? "var(--calc-mint-fg)" : "var(--calc-amber-fg)",
        stroke: leveled ? "var(--calc-ink-teal)" : "var(--calc-ink-amber)",
        fontSize: 13,
      });

      ctx.status(
        leveled
          ? `Balanced! 4 × ${fmt(mean, 2)} = ${total} total blocks — exact same area!`
          : `Total area = ${total} blocks across 4 stacks → average height ${fmt(mean, 2)}!`,
        leveled ? "good" : "",
      );
      addReadout(ctx, [
        ["Stack Heights", heights.join(" · ")],
        ["Total Area", `${total} blocks`, "var(--calc-ink-blue)"],
        ["Level Height (Mean)", fmt(mean, 2), "var(--calc-ink-teal)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn(leveled ? "Show Uneven Stacks" : "⚖️ Level All Blocks!", () => {
        leveled = !leveled;
        if (leveled) ctx.sfx.win();
        else ctx.sfx.pop();
        render();
      }, { primary: true }),
      ctx.btn("🎲 New Stacks", () => {
        leveled = false;
        heights = heights.map(() => 1 + Math.floor(Math.random() * 6));
        ctx.sfx.chime();
        render();
      }, { className: "calc-btn-sky" }),
    ]);

    render();
  }

  // 1.6: Zoom-In Straight Line (Local Linearity)
  function mountZoomInStraightLine(ctx) {
    const svg = ctx.svg("Magnifying lens zooming into a curve until it looks straight", "0 0 640 400");
    ctx.stage.append(svg);

    let x0 = 1.2;
    let zoom = 1; // 1, 4, 16, 64

    const f = (x) => 0.35 * x * x + 0.5 * Math.sin(1.4 * x) + 1.4;
    const df = (x) => 0.7 * x + 0.7 * Math.cos(1.4 * x);

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    // Left overview [44..294], x in [-2, 3], y in [0, 5]
    const toLx = (x) => 60 + ((x + 2) / 5) * 218;
    const toLy = (y) => 332 - (y / 5) * 250;

    const ptHandle = ctx.handle(handleLayer, toLx(x0), toLy(f(x0)), {
      color: "var(--calc-ink-amber)",
      r: 13,
      hitR: 25,
      label: "🔍",
      pulse: true,
      attrs: { "aria-label": "Drag magnifying spot along the curve" },
      onDrag: {
        onMove: (px) => {
          const next = clamp(Math.round((((px - 60) / 218) * 5 - 2) * 10) / 10, -1.6, 2.4);
          if (next !== x0) {
            x0 = next;
            ctx.sfx.tone(240 + (x0 + 2) * 55, 0.05);
            render();
          }
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      // Left panel
      ctx.shape(drawLayer, "rect", { x: 42, y: 40, width: 254, height: 318, rx: 16, fill: "var(--calc-panel)", stroke: "var(--calc-line)", "stroke-width": 1.6 });
      ctx.shape(drawLayer, "text", { x: 169, y: 66, "text-anchor": "middle", "font-size": 13.5, "font-weight": 900, fill: "var(--calc-ink)" }, "Rollercoaster Track");

      const ptsL = [];
      for (let i = 0; i <= 80; i++) {
        const xv = -2 + (i / 80) * 5;
        ptsL.push([toLx(xv), clamp(toLy(f(xv)), 74, 344)]);
      }
      ctx.shape(drawLayer, "path", { d: pathFromPoints(ptsL), fill: "none", stroke: "var(--calc-ink-teal)", "stroke-width": 4 });

      const y0 = f(x0);
      const slope = df(x0);
      ctx.shape(drawLayer, "circle", { cx: toLx(x0), cy: toLy(y0), r: Math.max(8, 36 / Math.sqrt(zoom)), fill: "var(--calc-amber-bg)", "fill-opacity": 0.45, stroke: "var(--calc-ink-amber)", "stroke-width": 2.2 });

      // Right magnifying glass panel [326..598]
      const cxR = 462;
      const cyR = 198;
      const R = 128;
      ctx.shape(drawLayer, "circle", { cx: cxR, cy: cyR, r: R + 8, fill: "var(--calc-panel)", stroke: "var(--calc-ink-blue)", "stroke-width": 4 });
      const clipUrl = makeClip(ctx, svg, "zoom-lens-clip", cxR - R, cyR - R, R * 2, R * 2, R);
      const lensGroup = ctx.shape(drawLayer, "g", { "clip-path": clipUrl });

      // Zoom window half-width in data units
      const halfSpan = 2.0 / zoom;
      const pxPerUnit = R / halfSpan;
      const ptsR = [];
      for (let i = 0; i <= 80; i++) {
        const dx = -halfSpan + (i / 80) * 2 * halfSpan;
        const dy = f(x0 + dx) - y0;
        ptsR.push([cxR + dx * pxPerUnit, cyR - dy * pxPerUnit]);
      }
      // Tangent line reference
      ctx.shape(lensGroup, "line", {
        x1: cxR - halfSpan * pxPerUnit,
        y1: cyR + slope * halfSpan * pxPerUnit,
        x2: cxR + halfSpan * pxPerUnit,
        y2: cyR - slope * halfSpan * pxPerUnit,
        stroke: "var(--calc-ink-amber)",
        "stroke-width": 3,
        "stroke-dasharray": "6 5",
      });
      ctx.shape(lensGroup, "path", { d: pathFromPoints(ptsR), fill: "none", stroke: "var(--calc-ink-teal)", "stroke-width": 4.5 });
      ctx.shape(lensGroup, "circle", { cx: cxR, cy: cyR, r: 5.5, fill: "var(--calc-ink-amber)" });

      // Measure bend error at edges of lens
      const edgeErr = Math.abs(f(x0 + halfSpan) - (y0 + slope * halfSpan)) * zoom;
      callout(ctx, drawLayer, cxR, 52, `Magnifier: ${zoom}× Zoom`, {
        bg: zoom >= 16 ? "var(--calc-mint-bg)" : "var(--calc-sky-bg)",
        color: zoom >= 16 ? "var(--calc-mint-fg)" : "var(--calc-sky-fg)",
        stroke: zoom >= 16 ? "var(--calc-ink-teal)" : "var(--calc-ink-blue)",
        fontSize: 13.5,
      });

      moveHandle(ptHandle, toLx(x0), toLy(y0));

      ctx.status(
        zoom >= 16
          ? `🔍 At ${zoom}× zoom, the curve hugs its straight tangent line!`
          : `Zoom in from 1× to 64× to watch the curved hill straighten out!`,
        zoom >= 16 ? "good" : "",
      );
      addReadout(ctx, [
        ["Zoom Level", `${zoom}×`, "var(--calc-ink-blue)"],
        ["Point x₀", fmt(x0, 1)],
        ["Local Slope", fmt(slope, 2), "var(--calc-ink-teal)"],
        ["Visible Curve Bend", edgeErr < 0.05 ? "Flat Straight!" : fmt(edgeErr, 2), edgeErr < 0.05 ? "var(--calc-ink-green)" : "var(--calc-ink-amber)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "1", label: "1×" },
          { value: "4", label: "4×" },
          { value: "16", label: "16×" },
          { value: "64", label: "64× Straight!" },
        ],
        String(zoom),
        (v) => {
          zoom = Number(v);
          if (zoom >= 16) ctx.sfx.win();
          else ctx.sfx.chime();
          render();
        },
      ),
    ]);

    render();
  }

  // 1.7: Race-Car Distance vs Speed
  function mountRaceCarDistanceSpeed(ctx) {
    const svg = ctx.svg("Two race cars comparing speed graphs and total distance traveled", "0 0 640 400");
    ctx.stage.append(svg);

    let T = 3.2;
    let boost = 1.4; // green car slope factor

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const toPx = (t) => 82 + (t / 4.0) * 476;
    const tHandle = ctx.handle(handleLayer, toPx(T), 240, {
      color: "var(--calc-ink-amber)",
      r: 13,
      hitR: 25,
      label: "t",
      pulse: true,
      attrs: { "aria-label": "Drag race timer t" },
      onDrag: {
        onMove: (px) => {
          const next = clamp(Math.round(((px - 82) / 476) * 4.0 * 10) / 10, 0.4, 4.0);
          if (next !== T) {
            T = next;
            ctx.sfx.tone(240 + T * 70, 0.05);
            render();
          }
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      // Top speed graph [42..248]
      ctx.shape(drawLayer, "rect", { x: 54, y: 36, width: 532, height: 204, rx: 14, fill: "var(--calc-panel)", stroke: "var(--calc-line)", "stroke-width": 1.6 });
      const speedY = (v) => 222 - v * 28; // v in [0, 5.8]

      // Blue steady speed v1 = 2.4
      const v1 = 2.4;
      const d1 = v1 * T;
      // Green accelerating speed v2(t) = boost * t
      const v2T = boost * T;
      const d2 = 0.5 * boost * T * T;

      // Shaded areas up to T
      ctx.shape(drawLayer, "rect", {
        x: toPx(0),
        y: speedY(v1),
        width: toPx(T) - toPx(0),
        height: speedY(0) - speedY(v1),
        fill: "var(--calc-sky-bg)",
        "fill-opacity": 0.55,
      });
      ctx.shape(drawLayer, "polygon", {
        points: `${toPx(0)},${speedY(0)} ${toPx(T)},${speedY(0)} ${toPx(T)},${speedY(v2T)}`,
        fill: "var(--calc-mint-bg)",
        "fill-opacity": 0.6,
      });

      ctx.shape(drawLayer, "line", { x1: toPx(0), y1: speedY(v1), x2: toPx(4), y2: speedY(v1), stroke: "var(--calc-ink-blue)", "stroke-width": 3.5 });
      ctx.shape(drawLayer, "line", { x1: toPx(0), y1: speedY(0), x2: toPx(4), y2: speedY(boost * 4), stroke: "var(--calc-ink-teal)", "stroke-width": 3.5 });
      ctx.shape(drawLayer, "line", { x1: toPx(T), y1: 48, x2: toPx(T), y2: 230, stroke: "var(--calc-ink-amber)", "stroke-width": 2.2, "stroke-dasharray": "5 4" });

      ctx.shape(drawLayer, "text", { x: 92, y: 60, "font-size": 12.5, "font-weight": 900, fill: "var(--calc-ink-blue)" }, `Steady Blue: v = ${fmt(v1, 1)}`);
      ctx.shape(drawLayer, "text", { x: 92, y: 80, "font-size": 12.5, "font-weight": 900, fill: "var(--calc-ink-teal)" }, `Turbo Green: v = ${fmt(boost, 1)}·t`);

      // Bottom race track [264..364]
      ctx.shape(drawLayer, "rect", { x: 54, y: 262, width: 532, height: 100, rx: 14, fill: "var(--calc-panel-alt)", stroke: "var(--calc-line)", "stroke-width": 1.6 });
      const trackToX = (dist) => 86 + clamp(dist / 12.0, 0, 1) * 452;

      ctx.shape(drawLayer, "line", { x1: 86, y1: 294, x2: 554, y2: 294, stroke: "var(--calc-line-strong)", "stroke-width": 2 });
      ctx.shape(drawLayer, "line", { x1: 86, y1: 334, x2: 554, y2: 334, stroke: "var(--calc-line-strong)", "stroke-width": 2 });

      ctx.shape(drawLayer, "text", { x: trackToX(d1), y: 298, "text-anchor": "middle", "font-size": 22 }, "🚙");
      ctx.shape(drawLayer, "text", { x: trackToX(d2), y: 338, "text-anchor": "middle", "font-size": 22 }, "🏎️");

      const lead = d2 > d1 + 0.05 ? "Turbo Green leads!" : d1 > d2 + 0.05 ? "Steady Blue leads!" : "Dead tie!";
      callout(ctx, drawLayer, 468, 66, lead, {
        bg: d2 >= d1 ? "var(--calc-mint-bg)" : "var(--calc-sky-bg)",
        color: d2 >= d1 ? "var(--calc-mint-fg)" : "var(--calc-sky-fg)",
        stroke: d2 >= d1 ? "var(--calc-ink-teal)" : "var(--calc-ink-blue)",
        fontSize: 13,
      });

      moveHandle(tHandle, toPx(T), 240);

      ctx.status(`Area under each speed curve equals how far that car raced! (${lead})`);
      addReadout(ctx, [
        ["Race Time t", `${fmt(T, 1)} s`],
        ["Blue Distance", `${fmt(d1, 2)} m`, "var(--calc-ink-blue)"],
        ["Green Distance", `${fmt(d2, 2)} m`, "var(--calc-ink-teal)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "1.0", label: "Mild Turbo" },
          { value: "1.4", label: "Medium Turbo" },
          { value: "1.8", label: "Super Turbo" },
        ],
        String(boost),
        (v) => {
          boost = Number(v);
          ctx.sfx.whoosh();
          render();
        },
      ),
    ]);

    render();
  }

  // 1.8: Fair Slice Trapezoid Strips
  function mountFairSliceTrapezoids(ctx) {
    const svg = ctx.svg("Comparing flat rectangle strips and slanted trapezoid strips under a hill", "0 0 640 400");
    ctx.stage.append(svg);

    let shapeMode = "trap"; // rect | trap
    let n = 4;

    const f = (x) => 0.32 * x * x + 0.8;
    const exact = (0.32 / 3) * 64 + 0.8 * 4; // integral on [0,4] = 10.0267

    const toPx = (x) => 86 + x * 116;
    const toPy = (y) => 334 - y * 42;

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const nHandle = ctx.handle(handleLayer, 86 + ((n - 2) / 10) * 464, 360, {
      color: "var(--calc-ink-teal)",
      r: 12,
      hitR: 24,
      label: "n",
      pulse: true,
      attrs: { "aria-label": "Drag strip count n" },
      onDrag: {
        onMove: (px) => {
          const next = clamp(Math.round(((px - 86) / 464) * 10) + 2, 2, 12);
          if (next !== n) {
            n = next;
            ctx.sfx.tone(240 + n * 22, 0.05);
            render();
          }
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      ctx.shape(drawLayer, "rect", { x: 58, y: 42, width: 524, height: 298, rx: 14, fill: "var(--calc-panel)", stroke: "var(--calc-line)", "stroke-width": 1.6 });

      const dx = 4.0 / n;
      let approx = 0;
      for (let i = 0; i < n; i++) {
        const x0 = i * dx;
        const x1 = (i + 1) * dx;
        const y0 = f(x0);
        const y1 = f(x1);
        if (shapeMode === "rect") {
          approx += y0 * dx;
          ctx.shape(drawLayer, "rect", {
            x: toPx(x0) + 1,
            y: toPy(y0),
            width: dx * 116 - 2,
            height: toPy(0) - toPy(y0),
            fill: "var(--calc-sky-bg)",
            "fill-opacity": 0.8,
            stroke: "var(--calc-ink-blue)",
            "stroke-width": 1.8,
          });
        } else {
          approx += 0.5 * (y0 + y1) * dx;
          ctx.shape(drawLayer, "polygon", {
            points: `${toPx(x0) + 1},${toPy(0)} ${toPx(x0) + 1},${toPy(y0)} ${toPx(x1) - 1},${toPy(y1)} ${toPx(x1) - 1},${toPy(0)}`,
            fill: "var(--calc-mint-bg)",
            "fill-opacity": 0.85,
            stroke: "var(--calc-ink-teal)",
            "stroke-width": 1.8,
          });
        }
      }

      const pts = [];
      for (let i = 0; i <= 80; i++) {
        const xv = (i / 80) * 4.0;
        pts.push([toPx(xv), toPy(f(xv))]);
      }
      ctx.shape(drawLayer, "path", { d: pathFromPoints(pts), fill: "none", stroke: "var(--calc-ink-amber)", "stroke-width": 4 });
      ctx.shape(drawLayer, "line", { x1: 86, y1: toPy(0), x2: 556, y2: toPy(0), stroke: "var(--calc-ink)", "stroke-width": 2 });
      ctx.shape(drawLayer, "line", { x1: 86, y1: 360, x2: 550, y2: 360, stroke: "var(--calc-line-strong)", "stroke-width": 4, "stroke-linecap": "round" });

      const err = Math.abs(approx - exact);
      callout(ctx, drawLayer, 265, 74, shapeMode === "trap" ? `Slanted Roofs (${n} strips): tiny gap ${fmt(err, 3)}` : `Flat Steps (${n} strips): missing gap ${fmt(err, 3)}`, {
        bg: shapeMode === "trap" ? "var(--calc-mint-bg)" : "var(--calc-amber-bg)",
        color: shapeMode === "trap" ? "var(--calc-mint-fg)" : "var(--calc-amber-fg)",
        stroke: shapeMode === "trap" ? "var(--calc-ink-teal)" : "var(--calc-ink-amber)",
        fontSize: 13,
      });

      moveHandle(nHandle, 86 + ((n - 2) / 10) * 464, 360);

      ctx.status(
        shapeMode === "trap"
          ? `Slanted trapezoid tops hug the hill — error drops to ${fmt(err, 3)}!`
          : `Flat step strips leave triangle corners empty — try Trapezoids!`,
      );
      addReadout(ctx, [
        ["Strip Roof", shapeMode === "trap" ? "Slanted Trapezoid" : "Flat Rectangle"],
        ["Strips (n)", String(n)],
        ["Strip Sum", fmt(approx, 3), "var(--calc-ink-teal)"],
        ["Gap Error", fmt(err, 3), err < 0.15 ? "var(--calc-ink-green)" : "var(--calc-ink-amber)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "rect", label: "Flat Steps" },
          { value: "trap", label: "Slanted Trapezoids" },
        ],
        shapeMode,
        (v) => {
          shapeMode = v;
          ctx.sfx.chime();
          render();
        },
      ),
    ]);

    render();
  }

  const initialChapters = [
    {
      id: "car-speedometer",
      tier: "3-6",
      icon: "🚗",
      title: "Toy Car Speedometer",
      prompt: "Drag the toy car along the hill — watch the slope and speedometer climb together!",
      speech: {
        en: "Drive the car up the curved road and watch the speedometer climb as the hill gets steeper!",
        fr: "Fais grimper la voiture sur la pente et regarde le compteur accélérer quand la colline devient raide !",
        zh: "沿着弯曲的斜坡开动小汽车，山坡越陡，速度表指针转得越快！",
        yue: "沿住彎曲嘅斜坡推郁架車仔，山坡越斜，速度錶就會跳得越快！",
      },
      biggerIdea: {
        summary: "On a distance-versus-time graph s(t) = t²/2, how steep the curve tilts at any instant is the car's exact speed v(t) = t.",
        formula: "ds/dt = v(t) = t",
        note: "Flat curve means parked (0 m/s); steep curve means zooming fast!",
      },
      mount: (ctx) => mountCarSpeedometer(wrapCtx(ctx)),
    },
    {
      id: "rain-bucket-integrator",
      tier: "3-6",
      icon: "💧",
      title: "Rain-Bucket Integrator",
      prompt: "Add rain buckets under the speed line and drag T to measure total distance!",
      speech: {
        en: "Stack narrow rain buckets under the speed ramp to add up the total distance traveled!",
        fr: "Empile des seaux de pluie sous la courbe de vitesse pour mesurer toute la distance parcourue !",
        zh: "在速度曲线下面摆满小雨桶，把每一小段路程加起来就是总距离！",
        yue: "喺速度曲線下面放滿細雨桶，將每一小段路程加埋一齊就係總距離！",
      },
      biggerIdea: {
        summary: "Distance equals speed × time. When speed changes steadily, slicing time into many thin buckets and summing their areas recovers exact distance.",
        formula: "Distance ≈ Σ v(tᵢ) Δt",
        note: "Try switching from 2 buckets to 16 buckets and watch the corners fill in cleanly.",
      },
      mount: (ctx) => mountRainBuckets(wrapCtx(ctx)),
    },
    {
      id: "smooth-vs-pointy",
      tier: "3-6",
      icon: "⛰️",
      title: "Smooth vs Pointy Corners",
      prompt: "Slide the marble over a smooth hill and a pointy roof — spot where the tangent breaks!",
      speech: {
        en: "Roll the marble across a rounded hill and a sharp corner to feel why smooth curves have one clear slope!",
        fr: "Fais rouler la bille sur une colline douce et un sommet pointu pour voir où la pente casse !",
        zh: "让弹珠滑过圆润山坡和尖锐折角，感受为什么光滑曲线处处都有唯一切线！",
        yue: "推郁粒波仔經過圓滑山坡同尖角屋頂，感受下點解平滑曲線處處都有單一切線！",
      },
      biggerIdea: {
        summary: "A smooth hill bends gradually, so left and right slopes agree everywhere. At a sharp corner, the slope jumps suddenly and the zoom lens never turns flat.",
        formula: "Differentiable ⇔ lim_{h→0⁻} = lim_{h→0⁺}",
        note: "Try jumping to x = 0 in both modes and compare the zoom lens!",
      },
      mount: (ctx) => mountSmoothVsPointy(wrapCtx(ctx)),
    },
    {
      id: "shrinking-steps-zero",
      tier: "3-6",
      icon: "🐸",
      title: "Shrinking Steps to Zero",
      prompt: "Tap Halfway Hop to watch the frog cut the remaining distance in half toward zero!",
      speech: {
        en: "Hop halfway to the flag again and again and watch the leftover gap shrink toward zero!",
        fr: "Saute à mi-chemin vers le drapeau encore et encore pour voir l'écart tendre vers zéro !",
        zh: "每次向小旗跳剩下路程的一半，看看剩下的空隙怎样越来越小、趋近于零！",
        yue: "每次向旗仔跳剩低路程嘅一半，睇下剩低嘅空隙點樣越縮越細、逼近零！",
      },
      biggerIdea: {
        summary: "Even though each hop shrinks by half, adding all the hops together approaches the full flag distance F — the leftover gap shrinks smaller than any speck!",
        formula: "F·(½ + ¼ + ⅛ + …) = F,   gap = F / 2ⁿ → 0",
        note: "Drag the finish flag F or keep hopping past 8 steps!",
      },
      mount: (ctx) => mountShrinkingStepsZero(wrapCtx(ctx)),
    },
    {
      id: "balancing-area-blocks",
      tier: "3-6",
      icon: "⚖️",
      title: "Balancing Area Blocks",
      prompt: "Drag stack tops up or down, then tap Level All Blocks to find the average height!",
      speech: {
        en: "Move the block stacks up and down, then flatten them to see the average height keep the exact same area!",
        fr: "Fais varier les piles de blocs puis aplatis-les pour découvrir la hauteur moyenne à aire égale !",
        zh: "上下拖动方块柱的高度，再一键拉平，体会总面积不变的平均高度！",
        yue: "上下拖動積木柱高度，再撳掣拉平，睇下總面積不變嘅平均高度！",
      },
      biggerIdea: {
        summary: "Leveling tall and short stacks to one flat height without adding or losing blocks reveals the Mean Value of an integral.",
        formula: "Average Height = (1 / (b−a)) ∫_a^b f(x) dx",
        note: "No matter how bumpy the skyline, one fair average bar holds the same block count!",
      },
      mount: (ctx) => mountBalancingAreaBlocks(wrapCtx(ctx)),
    },
    {
      id: "zoom-in-straight-line",
      tier: "3-6",
      icon: "🔍",
      title: "Zoom-In Straight Line",
      prompt: "Slide the magnifying spot along the rollercoaster and zoom 64× until the curve looks flat!",
      speech: {
        en: "Aim the magnifying glass at any spot on the curve and zoom in until it looks just like a straight line!",
        fr: "Zoome sur n'importe quel point de la courbe jusqu'à ce qu'elle paraisse toute droite !",
        zh: "把放大镜移到曲线上并放大到64倍，你会发现弯曲的轨道变得像直线一样平直！",
        yue: "將放大鏡移到曲線上並放大到64倍，彎曲嘅軌道就會變得好似直線咁平直！",
      },
      biggerIdea: {
        summary: "Every smooth curve looks straight if you zoom in closely enough. That local straight line IS the tangent line, and its steepness IS the derivative!",
        formula: "f(x₀ + Δx) ≈ f(x₀) + f'(x₀) Δx",
        note: "This idea—local linearity—is the secret heart of differential calculus.",
      },
      mount: (ctx) => mountZoomInStraightLine(wrapCtx(ctx)),
    },
    {
      id: "race-car-distance-speed",
      tier: "3-6",
      icon: "🏎️",
      title: "Race-Car Distance vs Speed",
      prompt: "Drag race timer t and change turbo boost — watch speed area turn into track distance!",
      speech: {
        en: "Compare the steady blue car against the accelerating green racer as area under speed turns into distance!",
        fr: "Compare la voiture bleue constante et la verte qui accélère : l'aire sous la vitesse donne la distance !",
        zh: "对比匀速蓝车和加速绿车，速度曲线下的阴影面积就是跑道上开出的距离！",
        yue: "對比勻速藍車同加速綠車，速度線下面嘅陰影面積就係賽道上行出嘅距離！",
      },
      biggerIdea: {
        summary: "Starting slow does not mean losing forever! As the green car's speed triangle grows taller than the blue car's rectangle, its total area catches up and passes.",
        formula: "Distance = ∫₀ᵗ v(τ) dτ",
        note: "Watch the exact moment when the green triangle area beats the blue rectangle!",
      },
      mount: (ctx) => mountRaceCarDistanceSpeed(wrapCtx(ctx)),
    },
    {
      id: "fair-slice-trapezoids",
      tier: "3-6",
      icon: "📐",
      title: "Fair Slice Trapezoids",
      prompt: "Switch flat steps to slanted trapezoid strips and drag n to hug the smooth curve!",
      speech: {
        en: "Tilt the tops of your paper strips into trapezoids so they hug the curve with almost zero empty gaps!",
        fr: "Incline le sommet des bandes en trapèzes pour épouser la courbe sans laisser de trous !",
        zh: "把平顶矩形条换成斜顶梯形条，看看它怎样紧贴曲线、大大减少误差！",
        yue: "將平頂長方形條換成斜頂梯形條，睇下佢點樣緊貼曲線、大幅減少誤差！",
      },
      biggerIdea: {
        summary: "Flat rectangles miss triangular wedges under a tilted curve. Slanting each strip top connects both corners cleanly, cutting area error dramatically!",
        formula: "Trapezoid = ½(y_left + y_right) · Δx",
        note: "Drag n from 2 to 12 strips and compare the gap error readout.",
      },
      mount: (ctx) => mountFairSliceTrapezoids(wrapCtx(ctx)),
    },
  ];

  window.CalcUnit1Chapters = initialChapters;

  const units = [
    {
      id: "u1-early-rates",
      level: "3-6",
      course: "Early Motion, Shapes & Area",
      title: "Unit 1 · Hills, Buckets & Zoom Lines",
      shortTitle: "Unit 1 · Early Play",
      icon: "🌱",
      script: "units/u1-early-rates.js",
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
      id: "u2-change-and-area",
      level: "7-12",
      course: "Rates, Tangents & Accumulation",
      title: "Unit 2 · Limits, FTC, Exponentials & Boxes",
      shortTitle: "Unit 2 · Change & Area",
      icon: "📈",
      script: "units/u2-change-and-area.js",
      chapters: [
        { id: "secant-tangent-limit", tier: "7-12", title: "Secant-to-Tangent Limit", icon: "🎯", prompt: "Slide t + h right onto t — watch the secant line snap into the tangent as h → 0!", formula: "f'(t) = lim_{h→0} [f(t+h)−f(t)]/h" },
        { id: "area-changing-rate", tier: "7-12", title: "Riemann Staircase & Area", icon: "📐", prompt: "Drag time T along v(t) = t and toggle Riemann staircase rectangles vs exact triangle!", formula: "∫₀ᵀ t dt = T² / 2" },
        { id: "ftc-live", tier: "7-12", title: "Fundamental Theorem Mirror", icon: "🔗", prompt: "Drag x — watch height f(x) above equal tangent slope F'(x) below!", formula: "d/dx ∫₀ˣ f(t) dt = f(x)" },
        { id: "mean-value-theorem-car", tier: "7-12", title: "Local Peaks, Valleys & MVT", icon: "🚗", prompt: "Drive car c to match average secant slope or switch to Peaks & Valleys f'(x) = 0!", formula: "f'(c) = [f(b)−f(a)]/(b−a)" },
        { id: "related-rates-shadow-tank", tier: "7-12", title: "Related Rates: Shadow & Tank", icon: "💡", prompt: "Drag the walker past the lamppost or raise water in a cone to watch linked rates race!", formula: "dh/dt = (dV/dt) / (π r(h)²)" },
        { id: "velocity-accel-position", tier: "7-12", title: "Position, Velocity & Accel Trio", icon: "🎢", prompt: "Drag time t across three stacked graphs x(t), v(t), a(t) to sync height, slope, and bend!", formula: "v = dx/dt,   a = dv/dt = d²x/dt²" },
        { id: "euler-compound-e", tier: "7-12", title: "Exponential eˣ Self-Slope", icon: "🌱", prompt: "Step compounding periods n → ∞ on the 100% growth jar and drag x on y = eˣ!", formula: "e = lim (1+1/n)ⁿ,  (eˣ)' = eˣ" },
        { id: "trapezoid-vs-rectangle-error", tier: "7-12", title: "Trapezoid vs Rectangle Error", icon: "📊", prompt: "Compare Left, Right, Midpoint, and Trapezoid errors as strip count n doubles!", formula: "E_trap = O(1/n²) vs E_left = O(1/n)" },
        { id: "optimization-arena", tier: "7-12", title: "Optimization: Box & Rescue", icon: "📦", prompt: "Cut corners to maximize 3D box volume or steer Snell's beach rescue until derivative = 0!", formula: "dV/dx = 0  or  dT/dx = 0" },
      ],
    },
    {
      id: "u3-hs-calculus",
      level: "hs",
      course: "Single-Variable Calculus",
      title: "Unit 3 · Rules, L'Hôpital, Taylor & Logistic",
      shortTitle: "Unit 3 · HS Calculus",
      icon: "⚙️",
      script: "units/u3-hs-calculus.js",
      chapters: [
        { id: "epsilon-delta-squeeze", tier: "hs", title: "ε–δ Limit Squeeze", icon: "🔬", prompt: "Drag ε height and δ width to trap every curve point inside the target box!", formula: "∀ε>0 ∃δ>0: |x−a|<δ ⇒ |f(x)−L|<ε" },
        { id: "chain-rule-gears", tier: "hs", title: "Power, Product & Chain Rules", icon: "⚙️", prompt: "Spin nested chain gears, expand product-rule rectangles u·v, or slice power squares!", formula: "(fg)' = f'g + fg',  (f∘g)' = f'(g)g'" },
        { id: "lhopital-zero-over-zero", tier: "hs", title: "L'Hôpital Race to 0/0", icon: "🏁", prompt: "Slide x → a near a 0/0 hole to watch f(x)/g(x) converge to tangent ratio f'(a)/g'(a)!", formula: "lim f(x)/g(x) = lim f'(x)/g'(x)" },
        { id: "u-substitution-warp", tier: "hs", title: "u-Substitution Area Warp", icon: "🌀", prompt: "Drag integration bounds [a, b] and watch curved warp u = g(x) preserve exact shaded area!", formula: "∫_a^b f(g(x))g'(x)dx = ∫_{g(a)}^{g(b)} f(u)du" },
        { id: "integration-by-parts", tier: "hs", title: "Integration by Parts Split", icon: "🧩", prompt: "Drag (u, v) along the curve — split rectangle u·v into ∫ u dv and ∫ v du!", formula: "∫ u dv = u·v − ∫ v du" },
        { id: "taylor-polynomial-hug", tier: "hs", title: "Taylor Polynomial Hug", icon: "〰️", prompt: "Step degree n = 0..7 and drag center x₀ to watch polynomials hug sin, cos, and eˣ!", formula: "Pₙ(x) = Σ f⁽ᵏ⁾(x₀)(x−x₀)ᵏ / k!" },
        { id: "improper-integral-tails", tier: "hs", title: "Improper Tails ∫₁^∞ x⁻ᵖ dx", icon: "🌊", prompt: "Drag exponent p across p = 1 and push cutoff R → ∞ to separate finite vs infinite tails!", formula: "∫₁^∞ x⁻ᵖ dx converges ⇔ p > 1" },
        { id: "disk-washer-revolution", tier: "hs", title: "Arc Length & Solids of Rev", icon: "🥣", prompt: "Spin 3D disks and washers or switch to Arc Length & Surface of Revolution strips!", formula: "V = ∫ π(R²−r²)dx,  L = ∫ √(1+y'²)dx" },
        { id: "logistic-carrying-capacity", tier: "hs", title: "Logistic Carrying Capacity", icon: "🌿", prompt: "Drag starting population P₀ and cap K to watch growth peak right at inflection K/2!", formula: "dP/dt = rP(1 − P/K)" },
      ],
    },
    {
      id: "u4-ug-analysis",
      level: "ug",
      course: "Undergraduate Real & Fourier Analysis",
      title: "Unit 4 · Darboux, Uniform, Gamma & Lebesgue",
      shortTitle: "Unit 4 · UG Analysis",
      icon: "🎓",
      script: "units/u4-ug-analysis.js",
      chapters: [
        { id: "riemann-vs-darboux", tier: "ug", title: "Riemann vs Darboux Sums", icon: "📏", prompt: "Drag partition count n to squeeze Upper Darboux U(f,P) down onto Lower L(f,P)!", formula: "U(f,P) − L(f,P) → 0" },
        { id: "uniform-vs-pointwise", tier: "ug", title: "Uniform vs Pointwise Limits", icon: "🎯", prompt: "Step n upward and drag the ε-tube to see xⁿ fail uniform convergence near x = 1!", formula: "sup_x |fₙ(x) − f(x)| → 0" },
        { id: "sequences-cauchy-criterion", tier: "ug", title: "Sequences & Cauchy Tail", icon: "🔭", prompt: "Drag threshold N and tolerance ε to verify every tail pair |aₘ − aₙ| < ε!", formula: "∀ε>0 ∃N: m,n≥N ⇒ |aₘ−aₙ|<ε" },
        { id: "power-series-radius", tier: "ug", title: "Power Series Radius R", icon: "⭕", prompt: "Drag probe x inside and past (−R, R) to test root convergence on Σ cₙ xⁿ!", formula: "R = 1 / lim sup |cₙ|^{1/n}" },
        { id: "infinite-series", tier: "ug", title: "Alternating, p- & Ratio Tests", icon: "♾️", prompt: "Add terms up to N = 24 — contrast divergent Σ 1/n with convergent Σ 1/n² and alternating Σ (−1)ⁿ⁻¹/n!", formula: "Σ 1/n=∞,  Σ 1/n²=π²/6,  Σ (−1)ⁿ⁻¹/n=ln2" },
        { id: "gamma-factorial-bridge", tier: "ug", title: "Gamma Function Γ(s) Bridge", icon: "🌉", prompt: "Drag s continuously across (0.3, 4.5] to weave a smooth curve through (n − 1)! factorials!", formula: "Γ(s) = ∫₀^∞ t^{s−1} e⁻ᵗ dt,  Γ(n)=(n−1)!" },
        { id: "fourier-gibbs-phenomenon", tier: "ug", title: "Fourier Gibbs Phenomenon", icon: "🎹", prompt: "Step harmonics N = 1..35 on a square wave and zoom the jump to spot the 9% Gibbs horn!", formula: "lim Sₙ(π/N) ≈ 1.0895 (9% overshoot)" },
        { id: "riemann-vs-lebesgue", tier: "ug", title: "Lebesgue Slice Integration", icon: "📊", prompt: "Toggle vertical dx vs horizontal dy slicing and drag y to measure {x : f(x) > y}!", formula: "∫ f dμ = ∫₀^∞ μ({x : f(x) > y}) dy" },
        { id: "quadrature-comparator", tier: "ug", title: "Simpson & Gauss Quadrature", icon: "📐", prompt: "Compare Left, Midpoint, Trapezoid, Simpson, and Gauss-Legendre nodes on curved integrals!", formula: "S = (h/3)[f₀+4f₁+f₂],  G₂ = f(−1/√3)+f(1/√3)" },
      ],
    },
    {
      id: "u5-ms-real-functional",
      level: "ms",
      course: "Graduate Measure, Fourier & Sobolev",
      title: "Unit 5 · Cantor, DCT, Hölder & Sobolev",
      shortTitle: "Unit 5 · MS Measure",
      icon: "⚙️",
      script: "units/u5-ms-real-functional.js",
      chapters: [
        { id: "cantor-staircase-measure", tier: "ms", title: "Cantor Staircase & Measure 0", icon: "📶", prompt: "Step middle-third removals k = 0..6 and drag x — watch flat plateaus eat measure 1!", formula: "μ(Cantor) = 0,  c'(x) = 0 a.e.,  c(1)−c(0)=1" },
        { id: "dct-vs-fatou", tier: "ms", title: "DCT vs Fatou Counterexamples", icon: "⚖️", prompt: "Step n on an escaping unit-area spike vs a dominated bell to test ∫ lim fₙ vs lim ∫ fₙ!", formula: "∫ lim inf fₙ ≤ lim inf ∫ fₙ" },
        { id: "lp-duality-holder", tier: "ms", title: "Lᵖ Duality & Hölder", icon: "🔗", prompt: "Drag conjugate exponent p ∈ (1.1, 8] so 1/p + 1/q = 1 and test ‖fg‖₁ ≤ ‖f‖ₚ‖g‖_q!", formula: "‖fg‖₁ ≤ ‖f‖ₚ ‖g‖_q  (1/p+1/q=1)" },
        { id: "laplace-steepest-descent", tier: "ms", title: "Laplace Steepest Descent", icon: "⛰️", prompt: "Crank parameter λ upward to watch ∫ e^{−λφ(x)} collapse onto a sharp Gaussian peak!", formula: "∫ e^{−λφ}dx ~ e^{−λφ(x₀)}√(2π/(λφ''(x₀)))" },
        { id: "fourier-plancherel-energy", tier: "ms", title: "Fourier Plancherel Energy", icon: "🌊", prompt: "Drag pulse width σ in x-space — watch dual f̂(ξ) stretch while total L² energy stays locked!", formula: "∫ |f(x)|² dx = ∫ |f̂(ξ)|² dξ" },
        { id: "convolution-mollifiers", tier: "ms", title: "Convolution Mollifiers", icon: "🧈", prompt: "Drag mollifier radius ε across a jagged jump to watch (f * η_ε)(x) smooth corners to C^∞!", formula: "(f * η_ε)(x) = ∫ f(x−y) η_ε(y) dy" },
        { id: "sobolev-weak-derivatives", tier: "ms", title: "Sobolev Weak Derivatives", icon: "🧪", prompt: "Drag test bump φ across a tent kink vs a jump cliff to verify −∫ u φ' = ∫ v φ!", formula: "‖u‖_{H¹}² = ‖u‖_{L²}² + ‖u'‖_{L²}²" },
        { id: "euler-lagrange-path", tier: "ms", title: "Euler-Lagrange Variations", icon: "🎢", prompt: "Drag the path bend to beat the straight ramp — discover the fastest gravity descent curve!", formula: "d/dx (∂L/∂y') − ∂L/∂y = 0" },
      ],
    },
    {
      id: "u6-ms-phd-operators",
      level: "ms",
      course: "Operators, Distributions & Harmonic Analysis",
      title: "Unit 6 · Banach, Compact Ops & Singular Integrals",
      shortTitle: "Unit 6 · Operators",
      icon: "🕸️",
      script: "units/u6-ms-phd-operators.js",
      chapters: [
        { id: "banach-schauder-fixed-point", tier: "ms", title: "Banach & Schauder Fixed Point", icon: "🌀", prompt: "Drag seed x₀ and tune contraction factor k < 1 to watch cobwebs lock onto x*!", formula: "d(Tx,Ty) ≤ k·d(x,y),  k < 1 ⇒ ∃! x*" },
        { id: "spectral-compact-operators", tier: "ms", title: "Compact Operator Spectrum", icon: "🎻", prompt: "Tune kernel smoothness and inspect eigenvalues λₙ → 0 clustering strictly at zero!", formula: "Tf = Σ λₙ ⟨f, eₙ⟩ eₙ,  λₙ → 0" },
        { id: "distributions-tempered-duals", tier: "ms", title: "Distributions & Tempered Duals", icon: "⚡", prompt: "Shrink δ_ε width toward 0 and drag test peak x₀ to evaluate ⟨δ', φ⟩ = −φ'(0)!", formula: "⟨T', φ⟩ = −⟨T, φ'⟩,  ℱ(δ) = 1" },
        { id: "stationary-phase-integrals", tier: "ms", title: "Stationary Phase Oscillations", icon: "〰️", prompt: "Crank frequency ω high on ∫ e^{iωφ(x)}dx — rapid waves cancel except where φ'(x₀) = 0!", formula: "∫ e^{iωφ}dx ~ √(2π/(ω|φ''(x₀)|))e^{iωφ±iπ/4}" },
        { id: "coarea-geometric-perimeter", tier: "phd", title: "Coarea Formula & Perimeter", icon: "🗺️", prompt: "Drag level contour t and eccentricity to verify ∫ ℋ¹({u=t}) dt = ∫ |∇u| dx!", formula: "∫ |∇u| dx = ∫_ℝ ℋ^{n−1}({u=t}) dt" },
        { id: "hardy-littlewood-maximal", tier: "phd", title: "Hardy-Littlewood Maximal Op", icon: "📡", prompt: "Drag ball center x and radius r over sharp spikes to find the supremum average (Mf)(x)!", formula: "(Mf)(x) = sup_{r>0} (1/2r) ∫_{x−r}^{x+r} |f| dy" },
        { id: "paley-wiener-bandlimited", tier: "phd", title: "Paley-Wiener Bandlimited", icon: "📻", prompt: "Drag frequency bandwidth Ω and inspect the analytic sinc-envelope tails in space!", formula: "supp(f̂) ⊂ [−Ω, Ω] ⇒ f entire exp type Ω" },
        { id: "calderon-zygmund-singular", tier: "phd", title: "Calderón-Zygmund Hilbert PV", icon: "☯️", prompt: "Shrink cutoff ε → 0 around the 1/t singularity to watch odd sides cancel into a finite PV!", formula: "Hf(x) = p.v. (1/π) ∫ f(x−t)/t dt" },
      ],
    },
    {
      id: "u7-phd-frontiers",
      level: "phd",
      course: "Doctoral Stochastic, Transport & PDE",
      title: "Unit 7 · Itô, Transport, Fractional & Nash-Kuiper",
      shortTitle: "Unit 7 · PhD Frontiers",
      icon: "🔬",
      script: "units/u7-phd-frontiers.js",
      chapters: [
        { id: "stochastic-ito-stratonovich", tier: "phd", title: "Itô vs Stratonovich Calculus", icon: "🎲", prompt: "Draw noisy Brownian paths on canvas and drag volatility σ to spot the −½σ²t Itô drift gap!", formula: "dX = σX dW ⇒ X_t = X₀ exp(σW_t − ½σ²t)" },
        { id: "malliavin-pathwise-variation", tier: "phd", title: "Malliavin Pathwise Variation", icon: "🌿", prompt: "Shift a Brownian path along smooth direction h on canvas to measure Malliavin D_h F!", formula: "D_h F(W) = d/dε F(W + ε∫h) |_{ε=0}" },
        { id: "gamma-convergence-phase", tier: "phd", title: "Γ-Convergence & Phase Walls", icon: "🧱", prompt: "Shrink transition width ε → 0 to watch smooth phase walls crystallize into sharp jumps!", formula: "F_ε(u) = ∫(ε|u'|² + W(u)/ε)dx → c₀·#J(u)" },
        { id: "optimal-transport-kantorovich", tier: "phd", title: "Optimal Transport & Duality", icon: "🚚", prompt: "Drag supply pile weights and toggle L¹ vs W₂ cost to match Monge couplings & potentials!", formula: "inf ∫ c(x,y) dπ = sup (∫ φ dμ + ∫ ψ dν)" },
        { id: "fractional-laplacian-nonlocal", tier: "phd", title: "Nonlocal Fractional (−Δ)ˢ", icon: "🕸️", prompt: "Drag fractional order s ∈ (0.15, 1.0] to morph local diffusion into heavy-tailed Lévy jumps!", formula: "(−Δ)ˢ u(x) = c_{n,s} p.v. ∫ (u(x)−u(y))/|x−y|^{n+2s} dy" },
        { id: "pseudodiff-symbol-calculus", tier: "phd", title: "Pseudo-Differential Symbols", icon: "🌌", prompt: "Drag phase-space point (x, ξ) and order m to inspect microlocal symbol p(x,ξ) cones!", formula: "(Op(p)u)(x) = (2π)⁻ⁿ ∫ e^{ix·ξ} p(x,ξ) û(ξ) dξ" },
        { id: "carleson-hunt-fourier", tier: "phd", title: "Carleson-Hunt Maximal Sum", icon: "📈", prompt: "Drag x across step & chirp signals to test maximal Fourier envelope S*f(x) = sup_N |S_N f(x)|!", formula: "‖S* f‖_{L²} ≤ C ‖f‖_{L²} ⇒ S_N f → f a.e." },
        { id: "h-principle-nash-kuiper", tier: "phd", title: "Nash-Kuiper Wrinkling", icon: "〰️", prompt: "Add isometric corrugation waves k = 1..5 to shrink a loop's radius without changing arc length!", formula: "Isometric C¹ immersion into tiny ball via corrugations" },
      ],
    },
    {
      id: "u8-extra-calculus",
      level: "hs",
      isExtra: true,
      course: "Extra Material · Physics, Economics & Challenge Labs",
      title: "Unit 8 · Rockets, MRI, Gini, Bridges & Orbits",
      shortTitle: "Unit 8 · Extra",
      icon: "🌟",
      script: "units/u8-extra-calculus.js",
      chapters: [
        { id: "extra-rocket-tsiolkovsky", tier: "3-6", isExtra: true, title: "Rocket Variable-Mass Flight", icon: "🚀", prompt: "Drag fuel ratio m₀/m_f and exhaust speed v_e — launch to see why lighter tanks boost Δv!", formula: "Δv = v_e ∫ dm/m = v_e ln(m₀/m_f)" },
        { id: "extra-brachistochrone-race", tier: "7-12", isExtra: true, title: "Brachistochrone Cycloid Race", icon: "🛷", prompt: "Drop 4 beads down Line, Circle, Parabola & Cycloid — drag target x to test the fastest slide!", formula: "T[y] = ∫ √((1+y'²)/(2gy)) dx" },
        { id: "extra-mri-gibbs-ringing", tier: "hs", isExtra: true, title: "MRI k-Space Gibbs Ringing", icon: "🧠", prompt: "Drag k-space cutoff K and toggle Hanning filter to calm edge ringing on a brain scan slice!", formula: "f_K(x) = (f * 2K sinc(2Kx))(x)" },
        { id: "extra-mp3-mdct-windows", tier: "hs", isExtra: true, title: "Audio MP3 MDCT Windows", icon: "🎧", prompt: "Slide overlapping Hann windows across a tone to kill boundary clicks and spectral leakage!", formula: "w²(n) + w²(n + N/2) = 1 (Princen-Bradley)" },
        { id: "extra-epidemic-sir-auc", tier: "ug", isExtra: true, title: "Epidemic Area-Under-Curve", icon: "🦠", prompt: "Drag contact rate β and recovery γ to connect peak curves to total ∫ I(t) dt epidemic size!", formula: "1 − s_∞ = 1 − exp(−R₀(1 − s_∞))" },
        { id: "extra-weierstrass-monster", tier: "ms", isExtra: true, title: "Challenge: Weierstrass Wave", icon: "⚡", prompt: "Zoom into a continuous curve with zero smooth tangents anywhere — tune a and b past ab > 1!", formula: "W(x) = Σ aⁿ cos(bⁿ π x),  ab > 1" },
        { id: "extra-gini-lorenz-integral", tier: "ug", isExtra: true, title: "Economics Gini & Lorenz", icon: "📊", prompt: "Drag Lorenz curve handles on [0,1]² to measure wealth inequality area G = 2∫(x − L(x)) dx!", formula: "G = 2 ∫₀¹ (x − L(x)) dx ∈ [0, 1]" },
        { id: "extra-bridge-catenary-arc", tier: "ms", isExtra: true, title: "Bridge Arch & Cable Tension", icon: "🌉", prompt: "Switch hanging Catenary cosh vs loaded Parabola and drag sag a to measure arc length!", formula: "s = ∫ √(1 + y'²) dx,  T = H √(1 + y'²)" },
        { id: "extra-orbital-hohmann-dv", tier: "phd", isExtra: true, title: "Orbital Hohmann Transfer Δv", icon: "🛰️", prompt: "Drag target orbit ratio r₂/r₁ and transfer phase ν to integrate both engine burns Δv₁ + Δv₂!", formula: "Δv₁ = √(μ/r₁)(√(2r₂/(r₁+r₂)) − 1)" },
      ],
    },
  ];

  const hadChapterParam = new URLSearchParams(location.search).has("chapter");
  const initialUrl = location.pathname + location.search + location.hash;

  S.create({
    id: "calculus",
    title: "Calculus · Change Playground",
    icon: "🎢",
    subtitle: "68 interactive chapters across 8 units — from toy car slopes to PhD analysis & orbital burns.",
    help: "Drag curves, buckets, gears, and phase handles right on the stage, and explore 8 units from Ages 3–6 to PhD!",
    units,
    initialChapters,
  });

  if (!hadChapterParam) {
    try {
      history.replaceState(history.state, "", initialUrl);
    } catch {}
  }

  document.title = "Calculus · Change Playground · Baby Apps";
})();
