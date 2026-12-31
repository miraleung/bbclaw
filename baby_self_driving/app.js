/* Autopilot Lab — 66 interactive chapters across 8 units from Ages 3–6 to PhD + Extra Material. */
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

  function wrapCtx(ctx) {
    if (ctx._sdWrapped) return ctx;
    const origShape = ctx.shape;
    ctx.shape = (parent, tag, attrs, text) =>
      origShape(
        parent,
        tag,
        tag === "text" ? { fill: "var(--sd-ink)", ...(attrs || {}) } : attrs,
        text,
      );
    const origStatus = ctx.status;
    ctx.status = (msg, tone = "") => {
      const clean = EC ? EC.sanitizeText(msg, "") : String(msg || "");
      origStatus(clean.length > 76 ? clean.slice(0, 75) + "…" : clean, tone);
    };
    ctx._sdWrapped = true;
    return ctx;
  }

  function setHandlePos(g, x, y, color = null) {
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
    }
  }

  function moveHandle(g, nx, ny) {
    if (!g || !Number.isFinite(nx) || !Number.isFinite(ny)) return;
    g.setAttribute("transform", `translate(${nx.toFixed(1)},${ny.toFixed(1)})`);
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

  function makeButton(el, onPress, ariaLabel = "") {
    if (!el) return el;
    el.setAttribute("role", "button");
    el.setAttribute("tabindex", "0");
    if (ariaLabel) el.setAttribute("aria-label", ariaLabel);
    el.style.cursor = "pointer";
    el.addEventListener("click", (ev) => {
      ev.stopPropagation?.();
      onPress(ev);
    });
    el.addEventListener("keydown", (ev) => {
      if (ev.key === "Enter" || ev.key === " ") {
        ev.preventDefault();
        onPress(ev);
      }
    });
    return el;
  }

  function ctrlRow(ctx, nodes) {
    for (const n of nodes) {
      if (n && n.tagName === "BUTTON") {
        n.style.flex = "1 1 auto";
        n.style.whiteSpace = "normal";
        n.style.lineHeight = "1.15";
      }
    }
    const row = ctx.E("div", { class: "sd-ctrl-row" }, nodes);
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

  function makeClip(ctx, svg, id, x = 14, y = 14, width = 612, height = 372, rx = 14) {
    const defs = ctx.shape(svg, "defs", {});
    const clip = ctx.shape(defs, "clipPath", { id });
    ctx.shape(clip, "rect", { x, y, width, height, rx });
    return `url(#${id})`;
  }

  function drawArrow(ctx, parent, x1, y1, x2, y2, color, opts = {}) {
    const { width = 3, dash = "", headSize = 10, opacity = 1 } = opts;
    if (!Number.isFinite(x1) || !Number.isFinite(y1) || !Number.isFinite(x2) || !Number.isFinite(y2)) return;
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len = Math.hypot(dx, dy);
    if (len < 2) {
      ctx.shape(parent, "circle", { cx: x1, cy: y1, r: 3.5, fill: color, opacity });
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
        bg: opts.dark ? "#0f172a" : "var(--sd-panel)",
        stroke: opts.dark ? "#475569" : "var(--sd-panel-stroke)",
        color: opts.dark ? "#f8fafc" : "var(--sd-ink)",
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
        fill: opts.color || "var(--sd-ink)",
      },
      text,
    );
  }

  function drawCarTop(ctx, parent, x, y, angleDeg = 0, opts = {}) {
    const { color = "var(--accent)", label = "EGO", w = 48, h = 26, lidar = true } = opts;
    const isLightBody =
      color === "#f97316" ||
      color === "#38bdf8" ||
      color === "#f59e0b" ||
      color === "#eab308" ||
      color === "#22c55e" ||
      color === "#4ade80";
    const labelFill = opts.labelColor || (color === "var(--accent)" ? "var(--accent-on)" : isLightBody ? "#0f172a" : "#ffffff");
    const g = ctx.shape(parent, "g", {
      transform: `translate(${fmt(x, 1)},${fmt(y, 1)}) rotate(${fmt(angleDeg, 1)})`,
    });
    ctx.shape(g, "rect", {
      x: -w / 2,
      y: -h / 2,
      width: w,
      height: h,
      rx: 7,
      fill: color,
      stroke: "#ffffff",
      "stroke-width": 2,
    });
    // Windshield towards +x
    ctx.shape(g, "rect", {
      x: w * 0.14,
      y: -h * 0.36,
      width: w * 0.22,
      height: h * 0.72,
      rx: 3,
      fill: "#bae6fd",
    });
    if (lidar) {
      ctx.shape(g, "circle", { cx: -w * 0.04, cy: 0, r: 4, fill: "#38bdf8", stroke: "#ffffff", "stroke-width": 1.3 });
    }
    if (label) {
      const availW = Math.max(18, w * 0.54);
      const fontSize = Math.min(8.5, Math.max(6.2, availW / Math.max(1, label.length * 0.7)));
      ctx.shape(
        g,
        "text",
        {
          x: -w * 0.21,
          y: Number((fontSize * 0.36).toFixed(1)),
          "text-anchor": "middle",
          "font-size": Number(fontSize.toFixed(1)),
          "font-weight": 800,
          fill: labelFill,
          "pointer-events": "none",
        },
        label,
      );
    }
    return g;
  }

  function canvasStage(ctx, ariaLabel = "Interactive simulation stage") {
    const W = 640;
    const H = 400;
    const wrap = ctx.E("div", {
      style: "position:relative;width:100%;height:100%;display:grid;place-items:center;",
    });
    const canvas = ctx.E("canvas", {
      width: W,
      height: H,
      style: "width:100%;height:100%;display:block;border-radius:14px;",
    });
    const svg = ctx.svg(ariaLabel, "0 0 640 400");
    svg.style.position = "absolute";
    svg.style.inset = "0";
    svg.style.width = "100%";
    svg.style.height = "100%";
    wrap.append(canvas, svg);
    ctx.stage.append(wrap);
    return { wrap, canvas, g2d: canvas.getContext("2d"), svg, W, H };
  }

  window.BabySelfDrivingKit = {
    clamp,
    lerp,
    safeDiv,
    fmt,
    fmtInt,
    wrapCtx,
    setHandlePos,
    moveHandle,
    addReadout,
    makeButton,
    ctrlRow,
    pathFromPoints,
    makeClip,
    drawArrow,
    callout,
    drawCarTop,
    canvasStage,
  };

  // ============================================================
  // UNIT 1 (Ages 3–6): Perception & Street Friends (8 chapters, synchronous)
  // ============================================================
  const unit1Chapters = [
    // 1.1 (Original Ch.0 preserved!) · Signs & Ultrasonic Stop
    {
      id: "signs-stop",
      tier: "3-6",
      icon: "🚦",
      title: "Signs & Ultrasonic Stop",
      prompt: "Drive along the street and stop before the line for Stop signs, Red lights, or Ducks!",
      speech: {
        en: "Watch the ultrasonic waves turn from green to yellow to red, and stop safely before the line.",
        fr: "Regarde les ondes passer du vert au jaune puis au rouge, et arrête la voiture avant la ligne.",
        zh: "观察车头超声波从绿变黄再变红，在停止线前安全刹车停住。",
        yue: "睇住車頭超聲波由綠變黃再變紅，喺停車線前安全煞停架車。",
      },
      biggerIdea: {
        summary: "Ultrasonic bumper sensors send gentle sound pulses that bounce off obstacles—shorter echo time means closer distance, triggering smooth braking before the stop line.",
        formula: "d = (v_sound · Δt) / 2   (v_sound ≈ 343 m/s)",
        note: "Green (>4 m), Yellow (1.5–4 m), and Red (<1.5 m) zones prevent collisions at crosswalks.",
      },
      mount(ctx) {
        wrapCtx(ctx);
        const svg = ctx.svg("Autonomous Street Stop Sign, Traffic Light, and Duck Crosswalk");
        ctx.stage.append(svg);

        let hazard = "stop";
        let carX = 76;
        let speed = 2.0;
        let driving = true;
        let autoStop = true;
        let braked = false;
        let rafId = null;

        ctx.shape(svg, "rect", { x: 14, y: 16, width: 612, height: 150, rx: 16, fill: "var(--sky-soft)" });
        ctx.shape(svg, "rect", { x: 14, y: 166, width: 612, height: 170, rx: 12, fill: "#334155" });
        ctx.shape(svg, "line", { x1: 24, y1: 252, x2: 616, y2: 252, stroke: "#fde047", "stroke-width": 4, "stroke-dasharray": "18 14" });
        ctx.shape(svg, "rect", { x: 428, y: 172, width: 10, height: 158, fill: "#ffffff" });
        for (let y = 178; y < 326; y += 26) {
          ctx.shape(svg, "rect", { x: 452, y, width: 52, height: 14, rx: 3, fill: "#f8fafc" });
        }

        const signG = ctx.shape(svg, "g", {});
        ctx.shape(signG, "polygon", { points: "478,48 498,48 512,62 512,82 498,96 478,96 464,82 464,62", fill: "#b91c1c", stroke: "#fff", "stroke-width": 3 });
        ctx.shape(signG, "text", { x: 488, y: 77, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "#fff" }, "STOP");
        makeButton(signG, () => {
          hazard = hazard === "stop" ? "red" : "stop";
          braked = false;
          ctx.sfx.pop();
          render();
        }, "Switch street hazard");

        const lightBox = ctx.shape(svg, "g", {});
        ctx.shape(lightBox, "rect", { x: 468, y: 36, width: 40, height: 84, rx: 10, fill: "#1e293b", stroke: "#94a3b8", "stroke-width": 2 });
        const redBulb = ctx.shape(lightBox, "circle", { cx: 488, cy: 58, r: 12, fill: "#ef4444" });
        const greenBulb = ctx.shape(lightBox, "circle", { cx: 488, cy: 96, r: 12, fill: "#14532d" });
        makeButton(lightBox, () => {
          hazard = hazard === "red" ? "green" : "red";
          braked = false;
          if (hazard === "green") driving = true;
          ctx.sfx.pop();
          render();
        }, "Toggle traffic light red or green");

        const duckTxt = ctx.shape(svg, "text", { x: 478, y: 244, "text-anchor": "middle", "font-size": 34 }, "🦆🦆");

        const arc1 = ctx.shape(svg, "path", { fill: "none", stroke: "#22c55e", "stroke-width": 4, "stroke-linecap": "round" });
        const arc2 = ctx.shape(svg, "path", { fill: "none", stroke: "#22c55e", "stroke-width": 4, "stroke-linecap": "round" });
        const arc3 = ctx.shape(svg, "path", { fill: "none", stroke: "#22c55e", "stroke-width": 4, "stroke-linecap": "round" });

        const carG = ctx.shape(svg, "g", { style: "cursor:grab" });
        ctx.shape(carG, "rect", { x: 0, y: 210, width: 104, height: 48, rx: 14, fill: "var(--accent)", stroke: "#fff", "stroke-width": 2.5 });
        ctx.shape(carG, "rect", { x: 18, y: 192, width: 62, height: 26, rx: 10, fill: "#bae6fd" });
        ctx.shape(carG, "circle", { cx: 24, cy: 258, r: 12, fill: "#0f172a" });
        ctx.shape(carG, "circle", { cx: 80, cy: 258, r: 12, fill: "#0f172a" });
        ctx.shape(carG, "text", { x: 52, y: 238, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--accent-on)" }, "AUTO");

        ctx.drag(carG, {
          onMove(x) {
            driving = false;
            carX = clamp(x - 52, 24, 500);
            render();
          },
        });

        function step() {
          const stopNeeded = hazard !== "green";
          const distToLine = 424 - (carX + 104);
          if (driving) {
            if (stopNeeded && autoStop && distToLine < 95 && distToLine > 0) {
              speed = Math.max(0, (distToLine - 8) * 0.045);
              if (speed < 0.06) {
                speed = 0;
                driving = false;
                if (!braked) {
                  braked = true;
                  ctx.sfx.chime();
                }
              }
            } else if (stopNeeded && distToLine <= 4 && autoStop) {
              speed = 0;
              driving = false;
            } else {
              speed = 2.1;
            }
            carX += speed;
            if (carX > 520) carX = 40;
            render();
          }
          rafId = requestAnimationFrame(step);
        }
        rafId = requestAnimationFrame(step);
        ctx.onCleanup(() => cancelAnimationFrame(rafId));

        function render() {
          carG.setAttribute("transform", `translate(${carX.toFixed(1)},0)`);
          signG.setAttribute("opacity", hazard === "stop" ? "1" : "0");
          signG.style.pointerEvents = hazard === "stop" ? "auto" : "none";
          lightBox.setAttribute("opacity", hazard === "red" || hazard === "green" ? "1" : "0");
          lightBox.style.pointerEvents = hazard === "red" || hazard === "green" ? "auto" : "none";
          redBulb.setAttribute("fill", hazard === "red" ? "#ef4444" : "#450a0a");
          greenBulb.setAttribute("fill", hazard === "green" ? "#22c55e" : "#052e16");
          duckTxt.setAttribute("opacity", hazard === "ducks" ? "1" : "0");

          const frontX = carX + 108;
          const distPx = Math.max(0, 428 - frontX);
          const distM = (distPx / 28).toFixed(1);
          const stopNeeded = hazard !== "green";
          const arcColor = !stopNeeded || distPx > 140 ? "#22c55e" : distPx > 55 ? "#eab308" : "#ef4444";

          [arc1, arc2, arc3].forEach((a, i) => {
            const r = 18 + i * 16;
            a.setAttribute("d", `M ${frontX + r * 0.6} ${234 - r * 0.7} A ${r} ${r} 0 0 1 ${frontX + r * 0.6} ${234 + r * 0.7}`);
            a.setAttribute("stroke", arcColor);
          });

          const crossed = stopNeeded && frontX > 432;
          if (crossed) {
            ctx.status("Crossed the stop line! Drag the car back or tap Drive.", "danger");
          } else if (stopNeeded && !driving && distPx <= 32) {
            ctx.status("Stopped safely before the line!", "good");
          } else if (!stopNeeded) {
            ctx.status("Green Light! Clear path ahead — cruising smoothly.", "good");
          } else {
            ctx.status(`Distance to line: ${distM} m · Ultrasonic ${arcColor === "#ef4444" ? "RED" : arcColor === "#eab308" ? "YELLOW" : "GREEN"}`);
          }

          addReadout(ctx, [
            ["Street Hazard", hazard === "stop" ? "STOP Sign" : hazard === "red" ? "Red Light" : hazard === "ducks" ? "Duck Crosswalk" : "Green Go!"],
            ["Ultrasonic Dist", `${distM} m`],
            ["Auto-Stop", autoStop ? "Armed (ON)" : "Manual Brake"],
          ]);
        }

        const hzChips = ctx.chipGroup(
          [
            { value: "stop", label: "🛑 Stop" },
            { value: "red", label: "🔴 Red" },
            { value: "ducks", label: "🦆 Ducks" },
            { value: "green", label: "🟢 Go!" },
          ],
          "stop",
          (v) => {
            hazard = v;
            braked = false;
            if (v === "green") driving = true;
            render();
          },
        );

        ctx.controls.append(hzChips);
        ctrlRow(ctx, [
          ctx.btn("▶ Drive", () => {
            if (carX + 108 > 420) carX = 48;
            braked = false;
            driving = true;
            ctx.sfx.pop();
            render();
          }, { primary: true }),
          ctx.btn("🛑 Brake", () => {
            driving = false;
            speed = 0;
            ctx.sfx.chime();
            render();
          }),
          ctx.btn("🤖 Auto-Stop", () => {
            autoStop = !autoStop;
            ctx.sfx.pop();
            render();
          }),
        ]);

        render();
      },
    },

    // 1.2 · Crosswalk Zebra Scan
    {
      id: "crosswalk-zebra",
      tier: "3-6",
      icon: "🦓",
      title: "Crosswalk Zebra Scan",
      prompt: "Drag the walker across the zebra stripes and watch the car's camera spot them and wait!",
      speech: {
        en: "Drag the pedestrian across the bright zebra crosswalk. The car spots the stripes and waits until everyone is safe on the sidewalk.",
        fr: "Fais traverser le piéton sur les bandes zébrées et regarde la voiture patienter jusqu'au trottoir.",
        zh: "把行人拖过黑白斑马线，看看小车摄像头怎么认出斑马线并乖乖停车等待。",
        yue: "拖動行人行過黑白斑馬線，睇吓架車點樣認出斑馬線再停低等齊人過晒先。",
      },
      biggerIdea: {
        summary: "Self-driving cameras look for repeating white zebra stripes on dark asphalt, then check a wide safety box over the whole crosswalk before rolling forward.",
        formula: "Yield if any walker ∈ Crosswalk_Box + 1.5 m buffer",
        note: "Checking both sidewalks prevents surprises when someone steps off the curb.",
      },
      mount(ctx) {
        wrapCtx(ctx);
        const svg = ctx.svg("Zebra Crosswalk Vision Scanner and Yielding Car");
        ctx.stage.append(svg);

        let walkerY = 195;
        let carX = 80;
        let scanOn = true;
        let rafId = null;

        // Sidewalks & road
        ctx.shape(svg, "rect", { x: 14, y: 14, width: 612, height: 84, rx: 14, fill: "#cbd5e1" });
        ctx.shape(svg, "rect", { x: 14, y: 302, width: 612, height: 84, rx: 14, fill: "#cbd5e1" });
        ctx.shape(svg, "rect", { x: 14, y: 98, width: 612, height: 204, fill: "#334155" });
        ctx.shape(svg, "text", { x: 96, y: 58, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "#1e293b" }, "Sidewalk");

        // Zebra stripes
        const stripes = [];
        for (let y = 112; y <= 272; y += 34) {
          const r = ctx.shape(svg, "rect", { x: 380, y, width: 88, height: 20, rx: 4, fill: "#f8fafc" });
          stripes.push(r);
        }
        ctx.shape(svg, "rect", { x: 356, y: 102, width: 10, height: 196, fill: "#ffffff" });

        // Vision bounding box around zebra + walker
        const camBeam = ctx.shape(svg, "polygon", { fill: "rgba(56,189,248,0.22)", stroke: "#38bdf8", "stroke-width": 1.6, "stroke-dasharray": "5 4" });
        const walkerBox = ctx.shape(svg, "rect", { x: 400, y: 168, width: 48, height: 54, rx: 8, fill: "none", stroke: "#facc15", "stroke-width": 2.5 });
        const boxTagBg = ctx.shape(svg, "rect", { x: 392, y: 146, width: 64, height: 18, rx: 6, fill: "#0f172a", stroke: "#facc15", "stroke-width": 1.2 });
        const boxTag = ctx.shape(svg, "text", { x: 424, y: 159, "text-anchor": "middle", "font-size": 10.5, "font-weight": 800, fill: "#fde047" }, "WALKER");

        // Car sprite
        const carG = ctx.shape(svg, "g", {});
        drawCarTop(ctx, carG, 0, 200, 0, { color: "var(--accent)", label: "CAR", w: 86, h: 46 });

        // Draggable pedestrian handle
        const walkerHandle = ctx.handle(svg, 424, walkerY, {
          color: "#f59e0b",
          r: 21,
          hitR: 28,
          label: "🚶",
          pulse: true,
          attrs: { "aria-label": "Drag pedestrian across the zebra crosswalk" },
          onDrag: (px, py) => {
            walkerY = clamp(py, 54, 344);
            ctx.sfx.tone(walkerY > 98 && walkerY < 302 ? 320 : 480, 0.03);
            render();
          },
        });

        function step() {
          const onCrosswalk = walkerY > 92 && walkerY < 308;
          const mustYield = scanOn && onCrosswalk;
          const stopX = 308;
          if (mustYield) {
            if (carX < stopX) carX = Math.min(stopX, carX + 2.2);
          } else {
            carX += 2.6;
            if (carX > 576) carX = 60;
          }
          render();
          rafId = requestAnimationFrame(step);
        }
        rafId = requestAnimationFrame(step);
        ctx.onCleanup(() => cancelAnimationFrame(rafId));

        function render() {
          setHandlePos(walkerHandle, 424, walkerY);
          carG.setAttribute("transform", `translate(${carX.toFixed(1)},0)`);

          const onCrosswalk = walkerY > 92 && walkerY < 308;
          const frontX = carX + 43;
          camBeam.setAttribute("opacity", scanOn ? "1" : "0");
          camBeam.setAttribute("points", `${frontX.toFixed(1)},200 468,108 468,292`);
          stripes.forEach((s) => s.setAttribute("fill", scanOn && onCrosswalk ? "#fef08a" : "#f8fafc"));
          walkerBox.setAttribute("opacity", scanOn ? "1" : "0");
          walkerBox.setAttribute("y", (walkerY - 27).toFixed(1));
          walkerBox.setAttribute("stroke", onCrosswalk ? "#ef4444" : "#22c55e");
          boxTagBg.setAttribute("opacity", scanOn ? "1" : "0");
          boxTagBg.setAttribute("y", (walkerY - 48).toFixed(1));
          boxTagBg.setAttribute("stroke", onCrosswalk ? "#ef4444" : "#22c55e");
          boxTag.setAttribute("opacity", scanOn ? "1" : "0");
          boxTag.setAttribute("y", (walkerY - 35).toFixed(1));
          boxTag.textContent = onCrosswalk ? "YIELD!" : "CLEAR";

          if (!scanOn) {
            ctx.status("Scanner OFF — turn Zebra Scan ON so the car sees the crosswalk!", "warn");
          } else if (onCrosswalk) {
            ctx.status("Walker on zebra stripes! Car is yielding patiently.", "good");
          } else {
            ctx.status("Sidewalk safe — car rolls smoothly past the zebra stripes!", "good");
          }

          addReadout(ctx, [
            ["Zebra Scanner", scanOn ? "Active (Seeing)" : "Paused"],
            ["Crosswalk State", onCrosswalk ? "Walker Crossing" : "All Clear"],
            ["Car Action", scanOn && onCrosswalk ? "Yielding" : "Cruising"],
          ]);
        }

        ctrlRow(ctx, [
          ctx.btn("🚶 Cross Street", () => {
            walkerY = walkerY > 200 ? 195 : walkerY < 100 ? 200 : 58;
            ctx.sfx.pop();
            render();
          }, { primary: true }),
          ctx.btn("👁️ Toggle Scanner", () => {
            scanOn = !scanOn;
            ctx.sfx.chime();
            render();
          }),
          ctx.btn("↺ Reset", () => {
            walkerY = 195;
            carX = 80;
            scanOn = true;
            ctx.sfx.pop();
            render();
          }),
        ]);

        render();
      },
    },

    // 1.3 · Ultrasound Whiskers
    {
      id: "ultrasound-whiskers",
      tier: "3-6",
      icon: "〰️",
      title: "Ultrasound Whiskers",
      prompt: "Drag the car near the ball, curb, or bush to feel its invisible sound whiskers bend!",
      speech: {
        en: "Slide the little car near the ball, curb, or bush. Watch the invisible ultrasound whiskers shrink and turn bright red when close.",
        fr: "Fais glisser la voiture près du ballon, du trottoir ou du buisson pour voir les moustaches ultrasoniques rétrécir.",
        zh: "把小车拖向皮球、路沿或灌木丛，看看车头的超声波胡须怎么变短变红发出提醒。",
        yue: "拖動架車行近波波、路邊或者草叢，睇吓超聲波觸鬚點樣縮短變紅提醒你。",
      },
      biggerIdea: {
        summary: "Just like a cat's whiskers or a bat's echolocation, bumper transducers send 40 kHz chirps in a fan around the car so it feels nearby walls at parking speed.",
        formula: "d_i = 0.5 · v_sound · Δt_echo   (40 kHz ultrasonic array)",
        note: "Short-range sonar works up to ~5 meters and ignores dark shadows.",
      },
      mount(ctx) {
        wrapCtx(ctx);
        const svg = ctx.svg("Car with Ultrasonic Sound Whiskers Around Obstacles");
        ctx.stage.append(svg);

        let car = { x: 160, y: 210 };
        const obstacles = [
          { x: 420, y: 120, r: 30, emoji: "⚽", label: "Ball" },
          { x: 470, y: 280, r: 36, emoji: "🌳", label: "Bush" },
          { x: 280, y: 332, r: 28, emoji: "🧱", label: "Curb" },
        ];

        ctx.shape(svg, "rect", { x: 14, y: 14, width: 612, height: 372, rx: 18, fill: "#1e293b" });
        const raysGroup = ctx.shape(svg, "g", {});

        obstacles.forEach((o) => {
          ctx.shape(svg, "circle", { cx: o.x, cy: o.y, r: o.r, fill: "rgba(248,250,252,0.12)", stroke: "#94a3b8", "stroke-width": 1.8 });
          ctx.shape(svg, "text", { x: o.x, y: o.y + 9, "text-anchor": "middle", "font-size": 26, fill: "#f8fafc" }, o.emoji);
          ctx.shape(svg, "text", { x: o.x, y: o.y + o.r + 16, "text-anchor": "middle", "font-size": 11, "font-weight": 800, fill: "#cbd5e1" }, o.label);
        });

        const carVisual = ctx.shape(svg, "g", { "pointer-events": "none" });
        const carHandle = ctx.handle(svg, car.x, car.y, {
          color: "var(--accent)",
          r: 22,
          hitR: 30,
          label: "🚗",
          pulse: true,
          attrs: { "aria-label": "Drag car to test ultrasonic whiskers" },
          onDrag: (nx, ny) => {
            car.x = clamp(nx, 64, 576);
            car.y = clamp(ny, 60, 340);
            render();
          },
        });

        const whiskerAngles = [-0.7, -0.35, 0, 0.35, 0.7, Math.PI - 0.4, Math.PI, Math.PI + 0.4];
        let lastBeep = 0;

        function castWhisker(ang) {
          const dx = Math.cos(ang);
          const dy = Math.sin(ang);
          let best = 135;
          for (const o of obstacles) {
            const fx = car.x - o.x;
            const fy = car.y - o.y;
            const b = 2 * (fx * dx + fy * dy);
            const c = fx * fx + fy * fy - o.r * o.r;
            const disc = b * b - 4 * c;
            if (disc >= 0) {
              const t = (-b - Math.sqrt(disc)) / 2;
              if (t > 12 && t < best) best = t;
            }
          }
          // Wall bounds
          if (dx > 0.01) best = Math.min(best, (620 - car.x) / dx);
          if (dx < -0.01) best = Math.min(best, (20 - car.x) / dx);
          if (dy > 0.01) best = Math.min(best, (380 - car.y) / dy);
          if (dy < -0.01) best = Math.min(best, (20 - car.y) / dy);
          return Math.max(12, best);
        }

        function render() {
          setHandlePos(carHandle, car.x, car.y);
          raysGroup.replaceChildren();
          carVisual.replaceChildren();

          let minD = 135;
          whiskerAngles.forEach((ang) => {
            const d = castWhisker(ang);
            minD = Math.min(minD, d);
            const ex = car.x + Math.cos(ang) * d;
            const ey = car.y + Math.sin(ang) * d;
            const col = d < 52 ? "#ef4444" : d < 92 ? "#facc15" : "#22c55e";
            ctx.shape(raysGroup, "line", {
              x1: car.x.toFixed(1),
              y1: car.y.toFixed(1),
              x2: ex.toFixed(1),
              y2: ey.toFixed(1),
              stroke: col,
              "stroke-width": d < 92 ? 4 : 2.5,
              "stroke-linecap": "round",
            });
            if (d < 130) {
              ctx.shape(raysGroup, "circle", { cx: ex.toFixed(1), cy: ey.toFixed(1), r: 5, fill: col });
            }
          });

          const now = performance.now();
          if (minD < 52 && now - lastBeep > 260) {
            lastBeep = now;
            ctx.sfx.tone(620, 0.04);
          }

          const minM = ((minD - 18) / 28).toFixed(1);
          const zone = minD < 52 ? "RED · Too Close!" : minD < 92 ? "YELLOW · Slow Down" : "GREEN · Clear Space";
          ctx.status(`Closest whisker: ${Math.max(0, Number(minM))} m · ${zone}`, minD < 52 ? "danger" : minD < 92 ? "warn" : "good");
          addReadout(ctx, [
            ["Closest Echo", `${Math.max(0, Number(minM)).toFixed(1)} m`],
            ["Whisker Zone", minD < 52 ? "Red Alert" : minD < 92 ? "Yellow Caution" : "Green Open"],
            ["Active Beams", `${whiskerAngles.length} sonar whiskers`],
          ]);
        }

        ctrlRow(ctx, [
          ctx.btn("⚽ Near Ball", () => { car = { x: 355, y: 128 }; ctx.sfx.pop(); render(); }),
          ctx.btn("🧱 Near Curb", () => { car = { x: 265, y: 274 }; ctx.sfx.pop(); render(); }),
          ctx.btn("↺ Open Spot", () => { car = { x: 160, y: 210 }; ctx.sfx.chime(); render(); }, { primary: true }),
        ]);

        render();
      },
    },

    // 1.4 · Lane-Line Stay-Between
    {
      id: "lane-stay-between",
      tier: "3-6",
      icon: "🛣️",
      title: "Lane-Line Stay-Between",
      prompt: "Drag the car gently sideways between the yellow and white lines—Lane Assist keeps you centered!",
      speech: {
        en: "Slide the car sideways inside the painted road lane. If you touch a stripe, lane assist gently nudges you back to the middle.",
        fr: "Déplace la voiture dans la voie. Si tu touches une ligne, l'assistant te ramène doucement au centre.",
        zh: "左右拖动小车，让它稳稳留在黄线和白线之间。碰到边线时，车道保持会轻轻把你拉回中间。",
        yue: "左右拖動架車保持喺黃線同白線中間，一掂到線，車道保持就會輕輕拉返你入中心。",
      },
      biggerIdea: {
        summary: "Lane-keeping cameras track the yellow left stripe and white right stripe, computing lateral offset e from lane center and nudging steering proportional to −e.",
        formula: "δ_keep = −k_p · e_center   (Keep |e_center| < 0.7 m)",
        note: "Smooth gentle nudges feel comfortable instead of jerky zig-zags.",
      },
      mount(ctx) {
        wrapCtx(ctx);
        const svg = ctx.svg("Lane-Keeping Assist Between Yellow and White Road Lines");
        ctx.stage.append(svg);

        let laneX = 320; // 170 .. 470 (center=320, left stripe=230, right stripe=410)
        let assistOn = true;
        let roadScroll = 0;
        let rafId = null;

        ctx.shape(svg, "rect", { x: 14, y: 14, width: 612, height: 372, rx: 18, fill: "#1e293b" });
        // Grass shoulders
        ctx.shape(svg, "rect", { x: 14, y: 14, width: 120, height: 372, rx: 14, fill: "#14532d" });
        ctx.shape(svg, "rect", { x: 506, y: 14, width: 120, height: 372, rx: 14, fill: "#14532d" });

        // Painted lines
        const leftLine = ctx.shape(svg, "line", { x1: 225, y1: 18, x2: 225, y2: 382, stroke: "#fde047", "stroke-width": 7 });
        const rightLine = ctx.shape(svg, "line", { x1: 415, y1: 18, x2: 415, y2: 382, stroke: "#f8fafc", "stroke-width": 7 });
        const centerGuide = ctx.shape(svg, "line", { x1: 320, y1: 18, x2: 320, y2: 382, stroke: "#38bdf8", "stroke-width": 2, "stroke-dasharray": "10 10", opacity: 0.65 });
        const dashes = [];
        for (let i = 0; i < 6; i++) {
          dashes.push(ctx.shape(svg, "rect", { x: 316, y: 20 + i * 64, width: 8, height: 32, rx: 3, fill: "#64748b", opacity: 0.35 }));
        }

        const carVisual = ctx.shape(svg, "g", { "pointer-events": "none" });
        const nudgeArrow = ctx.shape(svg, "g", { "pointer-events": "none" });

        const carHandle = ctx.handle(svg, laneX, 240, {
          color: "var(--accent)",
          r: 22,
          hitR: 30,
          label: "🚗",
          pulse: true,
          attrs: { "aria-label": "Drag car left or right in the lane" },
          onDrag: (nx) => {
            laneX = clamp(nx, 155, 485);
            render();
          },
        });

        function tick() {
          roadScroll = (roadScroll + 3.5) % 64;
          dashes.forEach((d, i) => {
            const yy = 16 + ((i * 64 + roadScroll) % 368);
            d.setAttribute("y", yy.toFixed(1));
          });
          if (assistOn && Math.abs(laneX - 320) > 2) {
            const drift = Math.abs(laneX - 320);
            const pull = drift > 58 ? 1.8 : 0.7;
            laneX += (320 - laneX) > 0 ? pull : -pull;
          }
          render();
          rafId = requestAnimationFrame(tick);
        }
        rafId = requestAnimationFrame(tick);
        ctx.onCleanup(() => cancelAnimationFrame(rafId));

        function render() {
          setHandlePos(carHandle, laneX, 240);
          nudgeArrow.replaceChildren();
          carVisual.replaceChildren();

          const offsetM = (laneX - 320) / 60;
          const touchingLeft = laneX < 252;
          const touchingRight = laneX > 388;
          leftLine.setAttribute("stroke", touchingLeft ? "#ef4444" : "#fde047");
          rightLine.setAttribute("stroke", touchingRight ? "#ef4444" : "#f8fafc");
          centerGuide.setAttribute("opacity", assistOn ? "0.75" : "0.25");

          if (assistOn && Math.abs(laneX - 320) > 22) {
            drawArrow(ctx, nudgeArrow, laneX, 194, 320, 194, "#38bdf8", { width: 3.5 });
          }

          if (touchingLeft || touchingRight) {
            ctx.status(assistOn ? "Line touched! Lane Assist nudging back inside." : "Crossing lane line! Turn Lane Assist ON.", "warn");
          } else {
            ctx.status(`Centered nicely! Offset ${offsetM >= 0 ? "+" : ""}${offsetM.toFixed(2)} m`, "good");
          }

          addReadout(ctx, [
            ["Center Offset", `${offsetM >= 0 ? "+" : ""}${offsetM.toFixed(2)} m`],
            ["Lane Assist", assistOn ? "Gentle Nudge ON" : "Manual Only"],
            ["Stripe Status", touchingLeft ? "Left Line!" : touchingRight ? "Right Line!" : "Inside Lane"],
          ]);
        }

        ctrlRow(ctx, [
          ctx.btn("🤖 Toggle Assist", () => {
            assistOn = !assistOn;
            ctx.sfx.chime();
            render();
          }, { primary: true }),
          ctx.btn("⬅ Drift Left", () => { laneX = 236; ctx.sfx.pop(); render(); }),
          ctx.btn("➡ Drift Right", () => { laneX = 404; ctx.sfx.pop(); render(); }),
        ]);

        render();
      },
    },

    // 1.5 (Original Ch.2 preserved!) · Blind Spots & Sensors
    {
      id: "blind-spots",
      tier: "3-6",
      icon: "👁️",
      title: "Blind Spots & Sensors",
      prompt: "Drag the truck, bike, and walker around the car to discover blind spots—then turn on 360° Fusion!",
      speech: {
        en: "Drag the truck, bicycle, and pedestrian around the car to find blind spots, then toggle full sensor fusion.",
        fr: "Déplace le camion, le vélo et le piéton autour de la voiture pour découvrir les angles morts, puis active la fusion 360°.",
        zh: "拖动卡车、自行车和行人环绕车辆，找出盲区，然后开启全景传感器融合消除盲区。",
        yue: "拖動貨車、單車同行人圍住架車，搵出盲區，再開三百六十度感測融合消滅盲區。",
      },
      biggerIdea: {
        summary: "A single front camera sees a narrow cone and misses vehicles tucked beside rear fenders. Combining cameras, side radar, and 360° LiDAR eliminates blind spots.",
        formula: "FOV_camera ≈ 60° front   vs.   FOV_fused = 360° surround",
        note: "Redundancy means if glare blinds a camera, radar still sees the truck's metal reflection.",
      },
      mount(ctx) {
        wrapCtx(ctx);
        const svg = ctx.svg("360 Surround Sensor Blind Spots and Fusion");
        ctx.stage.append(svg);

        let fusionOn = false;
        const actors = [
          { id: "truck", emoji: "🚛", label: "Truck", x: 165, y: 112 },
          { id: "bike", emoji: "🚲", label: "Bike", x: 465, y: 278 },
          { id: "walker", emoji: "🚶", label: "Person", x: 320, y: 74 },
        ];

        ctx.shape(svg, "rect", { x: 16, y: 16, width: 608, height: 368, rx: 18, fill: "#1e293b" });

        const cx = 320, cy = 220;
        const fusionCircle = ctx.shape(svg, "circle", { cx, cy, r: 170, fill: "rgba(16,185,129,0.16)", stroke: "#10b981", "stroke-width": 2, "stroke-dasharray": "6 5" });
        ctx.shape(svg, "polygon", { points: `${cx},${cy} 224,26 416,26`, fill: "rgba(56,189,248,0.28)", stroke: "#38bdf8", "stroke-width": 1.5 });
        ctx.shape(svg, "path", { d: "M 280 264 Q 320 356 360 264 Z", fill: "rgba(250,204,21,0.26)", stroke: "#facc15", "stroke-width": 1.5 });
        const blindL = ctx.shape(svg, "polygon", { points: `${cx - 18},${cy - 10} 90,145 90,340 ${cx - 18},${cy + 40}`, fill: "rgba(239,68,68,0.22)", stroke: "#ef4444", "stroke-dasharray": "5 4" });
        const blindR = ctx.shape(svg, "polygon", { points: `${cx + 18},${cy - 10} 550,145 550,340 ${cx + 18},${cy + 40}`, fill: "rgba(239,68,68,0.22)", stroke: "#ef4444", "stroke-dasharray": "5 4" });

        const egoG = ctx.shape(svg, "g", {});
        ctx.shape(egoG, "rect", { x: cx - 22, y: cy - 38, width: 44, height: 76, rx: 12, fill: "var(--accent)", stroke: "#fff", "stroke-width": 2.5 });
        ctx.shape(egoG, "text", { x: cx, y: cy + 5, "text-anchor": "middle", "font-size": 11, "font-weight": 800, fill: "var(--accent-on)" }, "EGO");
        makeButton(egoG, () => {
          fusionOn = !fusionOn;
          ctx.sfx[fusionOn ? "chime" : "pop"]();
          render();
        }, "Toggle 360 degree sensor fusion");

        function isSeen(x, y) {
          if (fusionOn) return Math.hypot(x - cx, y - cy) <= 185;
          const dx = x - cx, dy = y - cy;
          if (dy < -20 && Math.abs(dx) <= -dy * 0.55) return true;
          if (dy > 24 && dy < 130 && Math.abs(dx) < 42) return true;
          return false;
        }

        const actorNodes = actors.map((a) => {
          const g = ctx.shape(svg, "g", { style: "cursor:grab" });
          ctx.shape(g, "circle", { cx: 0, cy: 0, r: 28, fill: "transparent" });
          const ring = ctx.shape(g, "circle", { cx: 0, cy: 0, r: 22, fill: "var(--surface)", stroke: "#ef4444", "stroke-width": 3 });
          ctx.shape(g, "text", { x: 0, y: 7, "text-anchor": "middle", "font-size": 22, "pointer-events": "none" }, a.emoji);
          const tag = ctx.shape(g, "text", { x: 0, y: 34, "text-anchor": "middle", "font-size": 10, "font-weight": 800, fill: "#fff", "pointer-events": "none" }, a.label);
          ctx.drag(g, {
            onMove(x, y) {
              a.x = clamp(x, 48, 592);
              a.y = clamp(y, 48, 352);
              render();
            },
          });
          return { a, g, ring, tag };
        });

        function render() {
          fusionCircle.setAttribute("opacity", fusionOn ? "1" : "0");
          blindL.setAttribute("opacity", fusionOn ? "0" : "1");
          blindR.setAttribute("opacity", fusionOn ? "0" : "1");

          let hiddenCount = 0;
          actorNodes.forEach(({ a, g, ring, tag }) => {
            g.setAttribute("transform", `translate(${a.x.toFixed(1)},${a.y.toFixed(1)})`);
            const seen = isSeen(a.x, a.y);
            if (!seen) hiddenCount++;
            ring.setAttribute("stroke", seen ? "#22c55e" : "#ef4444");
            tag.textContent = seen ? `${a.label} ✅` : `${a.label} ❓`;
          });

          if (fusionOn) {
            ctx.status("360° Sensor Fusion ON — zero blind spots around the car!", "good");
          } else if (hiddenCount > 0) {
            ctx.status(`${hiddenCount} road user(s) hidden in side blind spots!`, "warn");
          } else {
            ctx.status("All objects seen — drag one beside the rear fender!");
          }

          addReadout(ctx, [
            ["Sensor Mode", fusionOn ? "360° Cam+Radar+LiDAR" : "Front Cam + Rear Sonar"],
            ["Visible / Hidden", `${actors.length - hiddenCount} seen · ${hiddenCount} blind`],
          ]);
        }

        ctrlRow(ctx, [
          ctx.btn("🛰️ Toggle 360° Fusion", () => {
            fusionOn = !fusionOn;
            ctx.sfx[fusionOn ? "chime" : "pop"]();
            render();
          }, { primary: true }),
          ctx.btn("↺ Reset Positions", () => {
            actors[0].x = 165; actors[0].y = 112;
            actors[1].x = 465; actors[1].y = 278;
            actors[2].x = 320; actors[2].y = 74;
            ctx.sfx.pop();
            render();
          }),
        ]);

        render();
      },
    },

    // 1.6 · Rain Wiper Camera Blur
    {
      id: "rain-wiper-blur",
      tier: "3-6",
      icon: "🌧️",
      title: "Rain Wiper Camera Blur",
      prompt: "Swipe the windshield wiper handle to clear rain blur—or flip on Radar Vision to see right through!",
      speech: {
        en: "Sweep the windshield wiper across the glass to clear raindrops from the camera lens, or toggle radar vision to spot obstacles right through the storm.",
        fr: "Fais glisser l'essuie-glace pour chasser la pluie devant la caméra, ou active le radar qui voit à travers l'averse.",
        zh: "来回滑动雨刮把手擦掉镜头上的雨滴模糊，或开启毫米波雷达直接穿透雨幕看清前方。",
        yue: "來回掃動水撥清走鏡頭前面嘅雨點，或者開毫米波雷達直接睇穿大雨。",
      },
      biggerIdea: {
        summary: "Raindrops scatter visible light and blur camera pixels, lowering object confidence. Tiny wipers keep glass clean, while millimeter-wave radar wavelengths pass right around raindrops.",
        formula: "λ_radar ≈ 4 mm  >>  r_raindrop   (Low Mie scattering in rain)",
        note: "Sensor cleaning plus weather-proof radar keep perception sharp in storms.",
      },
      mount(ctx) {
        wrapCtx(ctx);
        const svg = ctx.svg("Rainy Windshield Wiper Cleaning and Radar Penetration");
        ctx.stage.append(svg);

        let wiperAngle = -0.7; // -0.9 .. +0.9 rad
        let clarity = 0.2; // 0 .. 1
        let radarOn = false;
        let lastAng = wiperAngle;
        let rafId = null;

        // Road view through windshield
        ctx.shape(svg, "rect", { x: 14, y: 14, width: 612, height: 372, rx: 18, fill: "#1e293b" });
        ctx.shape(svg, "polygon", { points: "180,386 280,150 360,150 460,386", fill: "#334155" });
        ctx.shape(svg, "line", { x1: 320, y1: 156, x2: 320, y2: 382, stroke: "#fde047", "stroke-width": 4, "stroke-dasharray": "16 14" });

        // Cyclist ahead
        ctx.shape(svg, "text", { x: 320, y: 215, "text-anchor": "middle", "font-size": 46 }, "🚴");
        const radarBox = ctx.shape(svg, "rect", { x: 282, y: 162, width: 76, height: 68, rx: 10, fill: "none", stroke: "#22d3ee", "stroke-width": 3, "stroke-dasharray": "5 4" });
        const radarTag = ctx.shape(svg, "text", { x: 320, y: 154, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "#22d3ee" }, "RADAR LOCK 12m");

        // Rain blur overlay
        const blurRect = ctx.shape(svg, "rect", { x: 14, y: 14, width: 612, height: 372, rx: 18, fill: "#94a3b8", opacity: 0.72, "pointer-events": "none" });
        const dropsG = ctx.shape(svg, "g", { "pointer-events": "none" });
        const drops = Array.from({ length: 24 }, (_, i) => ({
          x: 45 + ((i * 97) % 550),
          y: 35 + ((i * 61) % 310),
          el: null,
        }));
        drops.forEach((d) => {
          d.el = ctx.shape(dropsG, "circle", { cx: d.x, cy: d.y, r: 9, fill: "rgba(226,232,240,0.45)", stroke: "rgba(255,255,255,0.4)" });
        });

        // Wiper arm pivoted at (320, 366)
        const pivot = { x: 320, y: 366 };
        const armLen = 210;
        const wiperArm = ctx.shape(svg, "line", { x1: pivot.x, y1: pivot.y, x2: 320, y2: 160, stroke: "#0f172a", "stroke-width": 8, "stroke-linecap": "round" });
        ctx.shape(svg, "circle", { cx: pivot.x, cy: pivot.y, r: 10, fill: "#cbd5e1", stroke: "#0f172a", "stroke-width": 2 });

        const wiperHandle = ctx.handle(svg, 220, 200, {
          color: "#38bdf8",
          r: 15,
          hitR: 28,
          label: "🧹",
          pulse: true,
          attrs: { "aria-label": "Swipe wiper handle left and right" },
          onDrag: (px, py) => {
            const ang = Math.atan2(px - pivot.x, pivot.y - py);
            wiperAngle = clamp(ang, -0.95, 0.95);
            const swept = Math.abs(wiperAngle - lastAng);
            lastAng = wiperAngle;
            clarity = clamp(clarity + swept * 0.42, 0.15, 1);
            if (swept > 0.12) ctx.sfx.whoosh();
            render();
          },
        });

        function tick() {
          // Gentle rain slowly re-clouds the glass
          clarity = clamp(clarity - 0.0022, 0.12, 1);
          render();
          rafId = requestAnimationFrame(tick);
        }
        rafId = requestAnimationFrame(tick);
        ctx.onCleanup(() => cancelAnimationFrame(rafId));

        function render() {
          const hx = pivot.x + Math.sin(wiperAngle) * armLen;
          const hy = pivot.y - Math.cos(wiperAngle) * armLen;
          wiperArm.setAttribute("x2", hx.toFixed(1));
          wiperArm.setAttribute("y2", hy.toFixed(1));
          setHandlePos(wiperHandle, hx, hy);

          const blurOp = clamp((1 - clarity) * 0.78, 0.04, 0.78);
          blurRect.setAttribute("opacity", blurOp.toFixed(2));
          drops.forEach((d, idx) => {
            const vis = (idx / drops.length) > clarity * 0.85;
            d.el.setAttribute("opacity", vis ? "0.75" : "0.1");
          });

          radarBox.setAttribute("opacity", radarOn ? "1" : "0");
          radarTag.setAttribute("opacity", radarOn ? "1" : "0");

          const camConf = Math.round(clarity * 95);
          if (radarOn) {
            ctx.status(`Radar sees the cyclist cleanly! Camera ${camConf}% + Radar 99%`, "good");
          } else if (clarity > 0.72) {
            ctx.status(`Glass wiped clear! Camera confidence ${camConf}%`, "good");
          } else {
            ctx.status(`Rain blur! Swipe wiper or flip Radar ON (Cam ${camConf}%)`, "warn");
          }

          addReadout(ctx, [
            ["Camera Clarity", `${camConf}%`],
            ["Radar Backup", radarOn ? "ON (99% Clear)" : "OFF"],
            ["Cyclist Ahead", radarOn || clarity > 0.65 ? "Detected 12 m" : "Blurry!"],
          ]);
        }

        ctrlRow(ctx, [
          ctx.btn("🧹 Wipe Once", () => {
            wiperAngle = wiperAngle < 0 ? 0.85 : -0.85;
            clarity = clamp(clarity + 0.5, 0.15, 1);
            ctx.sfx.whoosh();
            render();
          }, { primary: true }),
          ctx.btn("📡 Radar Vision", () => {
            radarOn = !radarOn;
            ctx.sfx.chime();
            render();
          }),
        ]);

        render();
      },
    },

    // 1.7 · Gentle Brake Cushion
    {
      id: "gentle-brake-cushion",
      tier: "3-6",
      icon: "☕",
      title: "Gentle Brake Cushion",
      prompt: "Drag the orange Brake Cone early before the red line so the hot cocoa inside stays cozy and unspilled!",
      speech: {
        en: "Drag the brake cone farther back to start braking early and gently. If you brake too late, the cup of cocoa tips over!",
        fr: "Recule le cône orange pour freiner tôt et en douceur, sinon la tasse de chocolat se renverse !",
        zh: "把橙色刹车锥桶往后拖，早一点轻轻减速，车里的热可可就不会洒出来啦！",
        yue: "將橙色煞車筒拉後啲，早少少溫柔減速，杯熱朱古力就唔會倒瀉啦！",
      },
      biggerIdea: {
        summary: "Constant deceleration over a longer distance d keeps peak jerk and acceleration low: a = v² / (2d). Doubling braking distance cuts braking g-force in half!",
        formula: "a = v² / (2 · d_brake)   (Comfort target: a ≤ 2.5 m/s²)",
        note: "Smooth ramp-in braking protects passengers and stops right on the mark.",
      },
      mount(ctx) {
        wrapCtx(ctx);
        const svg = ctx.svg("Early Gentle Braking vs Late Hard Braking Comfort");
        ctx.stage.append(svg);

        let brakeStartX = 200; // 110 .. 410 (stop line at 500)
        let carX = 64;
        let vel = 3.2;
        let rolling = false;
        let spilled = false;
        let peakG = 0;
        let rafId = null;

        ctx.shape(svg, "rect", { x: 14, y: 14, width: 612, height: 146, rx: 16, fill: "var(--sd-panel-alt)", stroke: "var(--sd-panel-stroke)" });
        ctx.shape(svg, "text", { x: 320, y: 40, "text-anchor": "middle", "font-size": 14, "font-weight": 800 }, "Passenger Cocoa Comfort Meter");
        const cupTiltG = ctx.shape(svg, "g", { transform: "translate(320, 102)" });
        ctx.shape(cupTiltG, "rect", { x: -24, y: -22, width: 48, height: 42, rx: 8, fill: "#78350f", stroke: "var(--sd-ink)", "stroke-width": 2.5 });
        ctx.shape(cupTiltG, "rect", { x: -20, y: -14, width: 40, height: 12, rx: 4, fill: "#d97706" });
        const splashTxt = ctx.shape(svg, "text", { x: 320, y: 144, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--sd-green)" }, "Cozy & Smooth!");

        // Street
        ctx.shape(svg, "rect", { x: 14, y: 176, width: 612, height: 196, rx: 16, fill: "#334155" });
        ctx.shape(svg, "line", { x1: 24, y1: 274, x2: 616, y2: 274, stroke: "#fde047", "stroke-width": 3, "stroke-dasharray": "16 12" });
        ctx.shape(svg, "rect", { x: 500, y: 184, width: 10, height: 180, fill: "#ef4444" });
        ctx.shape(svg, "text", { x: 516, y: 204, "font-size": 11, "font-weight": 800, fill: "#fca5a5" }, "STOP");

        const cushionBar = ctx.shape(svg, "rect", { x: brakeStartX, y: 318, width: 500 - brakeStartX, height: 14, rx: 7, fill: "rgba(34,197,94,0.45)", stroke: "#22c55e" });
        const carG = ctx.shape(svg, "g", {});
        drawCarTop(ctx, carG, 0, 274, 0, { color: "var(--accent)", label: "CAR", w: 76, h: 40 });

        const coneHandle = ctx.handle(svg, brakeStartX, 325, {
          color: "#f97316",
          r: 14,
          hitR: 26,
          label: "▲",
          pulse: true,
          attrs: { "aria-label": "Drag brake start cone earlier or later" },
          onDrag: (nx) => {
            brakeStartX = clamp(nx, 110, 420);
            if (!rolling) {
              carX = 64;
              vel = 3.2;
              spilled = false;
              peakG = 0;
            }
            render();
          },
        });

        function resetRun() {
          carX = 64;
          vel = 3.2;
          rolling = false;
          spilled = false;
          peakG = 0;
        }

        function tick() {
          if (rolling) {
            const front = carX + 38;
            if (front >= brakeStartX) {
              const rem = Math.max(8, 498 - front);
              const decel = (vel * vel) / (2 * rem);
              peakG = Math.max(peakG, decel * 18);
              vel = Math.max(0, vel - decel);
              if (decel * 18 > 0.42) spilled = true;
            }
            carX += vel;
            if (vel < 0.04 || carX + 38 >= 502) {
              vel = 0;
              rolling = false;
              ctx.sfx[spilled ? "boing" : "win"]();
            }
            render();
          }
          rafId = requestAnimationFrame(tick);
        }
        rafId = requestAnimationFrame(tick);
        ctx.onCleanup(() => cancelAnimationFrame(rafId));

        function render() {
          setHandlePos(coneHandle, brakeStartX, 325);
          carG.setAttribute("transform", `translate(${carX.toFixed(1)},0)`);
          const distPx = Math.max(10, 500 - brakeStartX);
          const distM = (distPx / 18).toFixed(1);
          const estDecel = ((10 * 10) / (2 * Number(distM))).toFixed(2);
          const smoothZone = distPx >= 180;

          cushionBar.setAttribute("x", brakeStartX.toFixed(1));
          cushionBar.setAttribute("width", distPx.toFixed(1));
          cushionBar.setAttribute("fill", smoothZone ? "rgba(34,197,94,0.38)" : "rgba(239,68,68,0.38)");
          cushionBar.setAttribute("stroke", smoothZone ? "#22c55e" : "#ef4444");

          const tilt = spilled ? 28 : rolling && carX + 38 >= brakeStartX ? clamp(Number(estDecel) * 3, 2, 16) : 0;
          cupTiltG.setAttribute("transform", `translate(320, 102) rotate(${tilt.toFixed(1)})`);
          splashTxt.textContent = spilled ? "Whoa—Cocoa Spilled! Brake Earlier!" : smoothZone ? "Gentle Cushion · Zero Spills!" : "Short Cushion · Watch the Cocoa!";
          splashTxt.setAttribute("fill", spilled ? "var(--sd-coral)" : smoothZone ? "var(--sd-green)" : "var(--sd-amber)");

          ctx.status(
            spilled ? "Hard stop spilled the cocoa! Drag cone left to brake earlier." : `Brake cushion: ${distM} m · Smooth decel ${estDecel} m/s²`,
            spilled ? "danger" : smoothZone ? "good" : "warn",
          );

          addReadout(ctx, [
            ["Brake Distance", `${distM} m`],
            ["Peak Decel", `${estDecel} m/s²`],
            ["Cocoa Cup", spilled ? "Spilled!" : "Full & Steady"],
          ]);
        }

        ctrlRow(ctx, [
          ctx.btn("▶ Roll & Test", () => {
            resetRun();
            rolling = true;
            ctx.sfx.pop();
            render();
          }, { primary: true }),
          ctx.btn("Early (Smooth)", () => { brakeStartX = 160; resetRun(); ctx.sfx.chime(); render(); }),
          ctx.btn("Late (Sudden)", () => { brakeStartX = 395; resetRun(); ctx.sfx.pop(); render(); }),
        ]);

        render();
      },
    },

    // 1.8 · Roundabout Yield Turn
    {
      id: "roundabout-yield",
      tier: "3-6",
      icon: "🔄",
      title: "Roundabout Yield Turn",
      prompt: "Watch the traffic ring! Tap Merge Now when a green gap opens so our car joins safely!",
      speech: {
        en: "Wait at the yield line while cars circle the roundabout. When a wide green gap opens in front of you, tap Merge Now to join smoothly!",
        fr: "Attends à la ligne de cédez le passage. Quand un grand espace vert s'ouvre dans le rond-point, touche Entrer !",
        zh: "在环岛让行线前耐心观察，等圈内出现宽阔的绿色空档时点击汇入，安全驶入环岛！",
        yue: "喺迴旋處讓線前睇實車流，見到有大大個綠色空位就撳入去安全匯入！",
      },
      biggerIdea: {
        summary: "Inside a roundabout, circling vehicles have right-of-way. Merging planners measure angular time-gap τ between approaching cars and enter only when τ ≥ 3 seconds.",
        formula: "τ_gap = Δθ / ω_ring   (Safe merge when τ_gap ≥ 3.0 s)",
        note: "Yielding at the entry line avoids blocking the circling ring.",
      },
      mount(ctx) {
        wrapCtx(ctx);
        const svg = ctx.svg("Roundabout Traffic Ring and Safe Gap Merge");
        ctx.stage.append(svg);

        const cx = 320, cy = 192, R = 112;
        const ringCars = [0, 1.35, 3.3, 4.5]; // angles in radians (notice big gap 1.35..3.3!)
        let egoMode = "waiting"; // waiting | merging | inside | exited
        let egoAngle = Math.PI * 0.5;
        let egoDist = 178;
        let outcome = "";
        let rafId = null;

        ctx.shape(svg, "rect", { x: 14, y: 14, width: 612, height: 372, rx: 18, fill: "#1e293b" });
        // Entry road at bottom, exit road at top
        ctx.shape(svg, "rect", { x: 286, y: 270, width: 68, height: 116, fill: "#334155" });
        ctx.shape(svg, "rect", { x: 286, y: 14, width: 68, height: 100, fill: "#334155" });
        // Ring road
        ctx.shape(svg, "circle", { cx, cy, r: R, fill: "none", stroke: "#334155", "stroke-width": 54 });
        ctx.shape(svg, "circle", { cx, cy, r: R, fill: "none", stroke: "#94a3b8", "stroke-width": 1.8, "stroke-dasharray": "8 6" });
        // Grass center island
        ctx.shape(svg, "circle", { cx, cy, r: 74, fill: "#15803d", stroke: "#fde047", "stroke-width": 2.5 });
        ctx.shape(svg, "text", { x: cx, y: cy + 5, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "#f8fafc" }, "ROUNDABOUT");

        // Yield dashed line at bottom entry
        ctx.shape(svg, "line", { x1: 290, y1: 320, x2: 350, y2: 320, stroke: "#f8fafc", "stroke-width": 4, "stroke-dasharray": "8 6" });

        const gapIndicator = ctx.shape(svg, "circle", { cx: 320, cy: 304, r: 16, fill: "#22c55e", stroke: "#fff", "stroke-width": 2 });
        const ringSprites = ringCars.map(() => ctx.shape(svg, "g", {}));
        const egoSprite = ctx.shape(svg, "g", {});

        function attemptMerge() {
          if (egoMode !== "waiting") return;
          const gapOk = isGapSafe();
          if (gapOk) {
            egoMode = "merging";
            outcome = "good";
            ctx.sfx.chime();
          } else {
            outcome = "blocked";
            ctx.sfx.boing();
          }
          render();
        }
        makeButton(egoSprite, attemptMerge, "Merge into roundabout when gap is green");

        function normAng(a) {
          let x = a % (Math.PI * 2);
          if (x < 0) x += Math.PI * 2;
          return x;
        }

        function nearestApproachingRad() {
          // Entry point is at pi/2 (bottom); cars travel CCW (increasing angle) or CW? Let's circle CCW (+angle), so approaching cars are slightly < pi/2!
          const entry = Math.PI * 0.5;
          let minAhead = Math.PI * 2;
          for (const a of ringCars) {
            const diff = normAng(entry - a);
            minAhead = Math.min(minAhead, diff);
          }
          return minAhead;
        }

        function isGapSafe() {
          return nearestApproachingRad() > 0.72;
        }

        function tick() {
          for (let i = 0; i < ringCars.length; i++) {
            ringCars[i] = normAng(ringCars[i] + 0.016);
          }
          if (egoMode === "merging") {
            egoDist = Math.max(R, egoDist - 2.4);
            if (egoDist <= R + 1) {
              egoMode = "inside";
              egoAngle = Math.PI * 0.5;
            }
          } else if (egoMode === "inside") {
            egoAngle = normAng(egoAngle - 0.022); // wait—let's align direction!
          }
          render();
          rafId = requestAnimationFrame(tick);
        }
        // Keep ring cars moving CCW (+0.016), and once inside, ego moves CCW (+0.02) until top exit (3*pi/2)!
        cancelAnimationFrame(rafId);
        function tickLoop() {
          for (let i = 0; i < ringCars.length; i++) {
            ringCars[i] = normAng(ringCars[i] + 0.016);
          }
          if (egoMode === "merging") {
            egoDist = Math.max(R, egoDist - 2.5);
            if (egoDist <= R + 1) {
              egoMode = "inside";
              egoAngle = Math.PI * 0.5;
            }
          } else if (egoMode === "inside") {
            egoAngle = normAng(egoAngle + 0.022);
            if (egoAngle > Math.PI * 1.45 && egoAngle < Math.PI * 1.6) {
              egoMode = "exited";
              ctx.sfx.win();
            }
          } else if (egoMode === "exited") {
            egoDist = Math.min(182, egoDist + 2.5);
            if (egoDist >= 180) {
              egoMode = "waiting";
              egoDist = 166;
              egoAngle = Math.PI * 0.5;
              outcome = "";
            }
          }
          render();
          rafId = requestAnimationFrame(tickLoop);
        }
        rafId = requestAnimationFrame(tickLoop);
        ctx.onCleanup(() => cancelAnimationFrame(rafId));

        function render() {
          ringSprites.forEach((g, idx) => {
            g.replaceChildren();
            const a = ringCars[idx];
            const x = cx + Math.cos(a) * R;
            const y = cy + Math.sin(a) * R;
            const deg = ((a + Math.PI / 2) * 180) / Math.PI;
            drawCarTop(ctx, g, x, y, deg, { color: "#f97316", label: "", w: 36, h: 20, lidar: false });
          });

          egoSprite.replaceChildren();
          let ex = cx, ey = cy + egoDist, edeg = -90;
          if (egoMode === "inside") {
            ex = cx + Math.cos(egoAngle) * R;
            ey = cy + Math.sin(egoAngle) * R;
            edeg = ((egoAngle + Math.PI / 2) * 180) / Math.PI;
          } else if (egoMode === "exited") {
            ex = cx;
            ey = cy - egoDist;
            edeg = -90;
          }
          drawCarTop(ctx, egoSprite, ex, ey, edeg, { color: "var(--accent)", label: "EGO", w: 42, h: 22 });

          const safe = isGapSafe();
          const gapSec = (nearestApproachingRad() / (0.016 * 60)).toFixed(1);
          gapIndicator.setAttribute("fill", safe ? "#22c55e" : "#ef4444");

          if (outcome === "blocked") {
            ctx.status("Busy ring! Wait for the green gap light before merging.", "warn");
          } else if (egoMode === "inside" || egoMode === "exited") {
            ctx.status("Nice merge! Cruising cleanly around the roundabout!", "good");
          } else {
            ctx.status(safe ? `Green Gap (${gapSec}s)! Tap Merge Now!` : `Yielding at line… car passing (${gapSec}s)`);
          }

          addReadout(ctx, [
            ["Gap Light", safe ? "GREEN (Safe)" : "RED (Yield)"],
            ["Gap Time", `${gapSec} s`],
            ["Car State", egoMode === "waiting" ? "At Yield Line" : egoMode === "exited" ? "Exited!" : "In Ring"],
          ]);
        }

        ctrlRow(ctx, [
          ctx.btn("↪ Merge Now", attemptMerge, { primary: true }),
          ctx.btn("↺ Reset Line", () => {
            egoMode = "waiting";
            egoDist = 166;
            egoAngle = Math.PI * 0.5;
            outcome = "";
            ctx.sfx.pop();
            render();
          }),
        ]);

        render();
      },
    },
  ];

  window.BabySDUnit1Chapters = unit1Chapters;

  // ============================================================
  // 8-UNIT CURRICULUM MANIFEST (66 chapters, lazy-loaded Units 2–8)
  // ============================================================
  const units = [
    {
      id: "u1-perception-play",
      level: "3-6",
      course: "Street Friends & Safety",
      title: "Unit 1 · Seeing, Yielding & Gentle Stops",
      shortTitle: "Unit 1 · Street",
      icon: "🚦",
      script: "units/u1-perception-play.js",
      chapters: unit1Chapters.map((c) => ({
        id: c.id,
        tier: c.tier,
        icon: c.icon,
        title: c.title,
        prompt: c.prompt,
        formula: c.biggerIdea.formula,
      })),
    },
    {
      id: "u2-sensors-safety",
      level: "7-12",
      course: "Sensors, Waypoints & Braking",
      title: "Unit 2 · LiDAR, Stereo, Radar & Gaps",
      shortTitle: "Unit 2 · Sensors",
      icon: "📡",
      script: "units/u2-sensors-safety.js",
      chapters: [
        { id: "lidar-raycast", tier: "7-12", title: "LiDAR Point Cloud", icon: "📡", prompt: "Drag cones, cars, and trees in the arena to see 2D LiDAR rays, hit points, and bounding boxes!", formula: "d = c·Δt / 2" },
        { id: "stereo-depth-parallax", tier: "7-12", title: "Stereo Camera Parallax", icon: "👀", prompt: "Drag the obstacle closer or widen the twin camera eyes to measure depth from parallax disparity!", formula: "Z = (f · B) / disparity" },
        { id: "radar-acc", tier: "7-12", title: "Radar Doppler & ACC", icon: "🚗", prompt: "Drag the lead car's target speed or trigger Sudden Brake to test Adaptive Cruise Control!", formula: "f_D = 2 v_rel f_0 / c" },
        { id: "camera-radar-fusion", tier: "7-12", title: "Camera + Radar Fusion", icon: "🎯", prompt: "Turn on fog or sun glare and drag the fusion slider between Camera and Radar!", formula: "x̂ = w_cam x_cam + w_rad x_rad" },
        { id: "waypoint-dot-steering", tier: "7-12", title: "Waypoint Dot Steering", icon: "📍", prompt: "Drag the glowing breadcrumb dots to bend the test track, then launch the car along your path!", formula: "θ_target = atan2(y_wp − y, x_wp − x)" },
        { id: "following-time-gap", tier: "7-12", title: "Following-Distance Time Gap", icon: "⏱️", prompt: "Drag highway speed up or down to see why a 3-second gap stretches automatically with speed!", formula: "d_gap = v · T_gap   (T_gap = 2–3 s)" },
        { id: "traffic-light-countdown", tier: "7-12", title: "Traffic Light Countdown", icon: "⏳", prompt: "Adjust cruise speed on approach to either catch the green wave or stop smoothly before yellow ends!", formula: "t_arrive = d / v   vs   t_green_end" },
        { id: "winter-ice-braking", tier: "7-12", title: "Winter Ice Braking Stretch", icon: "❄️", prompt: "Switch between Dry Asphalt, Rain, Snow, and Black Ice to watch braking distance stretch!", formula: "d_stop = v² / (2 μ g)" },
      ],
    },
    {
      id: "u3-geometry-planning",
      level: "hs",
      course: "Vision Geometry, Control & Grids",
      title: "Unit 3 · IPM, RANSAC, Pure Pursuit & A*",
      shortTitle: "Unit 3 · Geometry",
      icon: "📐",
      script: "units/u3-geometry-planning.js",
      chapters: [
        { id: "pinhole-ipm-birdseye", tier: "hs", title: "Pinhole & Bird's-Eye IPM", icon: "📷", prompt: "Drag the lane trapezoid corners on the tilted camera view to warp into a flat Bird's-Eye map!", formula: "p_bev = H_IPM · p_img" },
        { id: "ransac-lane-lines", tier: "hs", title: "RANSAC Lane Outlier Filter", icon: "📈", prompt: "Add noisy puddle glints or drag points and step RANSAC to fit the true lane line!", formula: "max_θ Σ 1(|y_i − θ·x_i| < ε)" },
        { id: "pure-pursuit", tier: "hs", title: "Pure Pursuit Steering", icon: "〰️", prompt: "Drag the lookahead target Ld along the track and watch how steering curvature responds!", formula: "κ = 2 sin(α) / L_d" },
        { id: "kinematic-bicycle", tier: "hs", title: "Kinematic Bicycle Model", icon: "🚲", prompt: "Drag steering wheel angle δ and speed v to drive the (x, y, θ) bicycle trajectories!", formula: "ẋ = v cosθ,  ẏ = v sinθ,  θ̇ = (v/L) tanδ" },
        { id: "occupancy-grid-logodds", tier: "hs", title: "Occupancy Grid Log-Odds", icon: "🗺️", prompt: "Sweep the LiDAR robot across the room to paint Bayesian log-odds free and occupied cells!", formula: "l_t = l_{t-1} + l_sensor − l_0" },
        { id: "astar-planner", tier: "hs", title: "Occupancy Grid & A*", icon: "🧭", prompt: "Tap grid cells to place roadblocks and drag the Goal star to watch A* (f = g + h) search!", formula: "f(n) = g(n) + h(n)" },
        { id: "cv-vs-ctrv-prediction", tier: "hs", title: "CV vs CTRV Motion Prediction", icon: "🔮", prompt: "Drag the turning car's yaw rate ω to compare straight CV vs curved CTRV trajectory predictions!", formula: "CTRV: Δθ = ωΔt,  R = v/ω" },
        { id: "ttc-occlusion", tier: "hs", title: "Occlusion & TTC Risk", icon: "🚌", prompt: "A parked bus hides the crosswalk! Toggle Phantom Caution Field to see TTC braking save the pedestrian.", formula: "TTC = d_long / v_rel" },
      ],
    },
    {
      id: "u4-estimation-control",
      level: "ug",
      course: "Estimation, Control & Tracking",
      title: "Unit 4 · Stanley, EKF, Particle Filter & Frenet",
      shortTitle: "Unit 4 · UG Core",
      icon: "🎓",
      script: "units/u4-estimation-control.js",
      chapters: [
        { id: "stanley-controller", tier: "ug", title: "Stanley Cross-Track Control", icon: "🎯", prompt: "Drag the car sideways off the path and tune Stanley gain k to kill cross-track and heading error!", formula: "δ = ψ_e + atan(k · e_ct / (v + k_s))" },
        { id: "kalman-fusion", tier: "ug", title: "EKF GPS + IMU + LiDAR", icon: "🛰️", prompt: "Toggle GPS multipath, IMU drift, and LiDAR fixes to watch EKF shrink the covariance ellipse!", formula: "K = P⁻ H^T (H P⁻ H^T + R)⁻¹" },
        { id: "particle-filter-mcl", tier: "ug", title: "Particle Filter Localization", icon: "✨", prompt: "Watch 300 Monte Carlo particles resample and collapse onto the car's true pose near landmarks!", formula: "w_i ← w_i · p(z_t | x_t^{(i)})" },
        { id: "icp-scan-matching", tier: "ug", title: "ICP 2D Scan Matching", icon: "🔍", prompt: "Drag or rotate the live LiDAR scan, then step Iterative Closest Point SVD alignment!", formula: "min_{R,t} Σ || R p_i + t − q_i ||²" },
        { id: "frenet-quintic-planner", tier: "ug", title: "Frenet (s, d) & Quintic Jerk", icon: "〰️", prompt: "Drag the target lane offset d_f and horizon T to shape a minimum-jerk quintic lane change!", formula: "d(t) = a₀ + a₁t + … + a₅t⁵" },
        { id: "dubins-reeds-shepp", tier: "ug", title: "Dubins & Reeds-Shepp Parking", icon: "🅿️", prompt: "Drag the goal parking spot and compare forward-only Dubins vs reversing Reeds-Shepp arcs!", formula: "min L(γ)  s.t.  |κ(s)| ≤ κ_max" },
        { id: "dynamic-bicycle-slip", tier: "ug", title: "Dynamic Bicycle & Tire Slip", icon: "💨", prompt: "Push cornering speed into icy grip to see lateral slip angle α cause understeer or spinout!", formula: "F_y = −C_α · α  (saturated at μ F_z)" },
        { id: "hungarian-jpda-mot", tier: "ug", title: "Hungarian & JPDA Tracking", icon: "🔗", prompt: "Drag detections near crossing tracks to test optimal bipartite ID matching vs JPDA soft weights!", formula: "min Σ C_{ij} X_{ij}  (Munkres / JPDA)" },
        { id: "optical-flow-ttc", tier: "ug", title: "Optical Flow & Looming TTC", icon: "👁️", prompt: "Drag camera approach speed to watch flow vectors explode radially outward and estimate TTC!", formula: "TTC = r / ṙ  (Focus of Expansion)" },
      ],
    },
    {
      id: "u5-slam-mpc-bev",
      level: "ms",
      course: "SLAM, Optimal Control & BEV",
      title: "Unit 5 · UKF, Graph-SLAM, MPC & BEV",
      shortTitle: "Unit 5 · MS Core",
      icon: "⚙️",
      script: "units/u5-slam-mpc-bev.js",
      chapters: [
        { id: "ukf-sigma-points", tier: "ms", title: "UKF Sigma Points", icon: "🎯", prompt: "Drag range/bearing uncertainty to watch 5 UKF sigma points capture curved banana covariance!", formula: "χ_i = x̂ ± √((n + λ)P)_i" },
        { id: "graph-slam", tier: "ms", title: "Graph-SLAM Loop Closure", icon: "🔄", prompt: "Drive around the city block as odometry drifts, then trigger Loop Closure at Landmark #1!", formula: "min_x Σ ||e_odom||²_Ω + ||e_loop||²_Ω" },
        { id: "hybrid-astar-parking", tier: "ms", title: "Hybrid A* Nonholonomic Plan", icon: "🧩", prompt: "Drag the parked blockers and reverse-park a real turning-radius car using Hybrid A*!", formula: "f(x,y,θ) = g + max(h_holonomic, h_RS)" },
        { id: "mpc-corridor", tier: "ms", title: "MPC Corridor Horizon", icon: "🛤️", prompt: "Drag the lane obstacle and tune horizon N to watch MPC bend smoothly inside corridor walls!", formula: "min_u Σ ||e_k||²_Q + ||u_k||²_R" },
        { id: "cbf-safety-filter", tier: "ms", title: "2D CBF Safety Filter", icon: "🛡️", prompt: "Steer straight at the cone and watch the Control Barrier Function QP bend you safely around!", formula: "h(x) = ||p − p_obs||² − R²,  ḣ + γh ≥ 0" },
        { id: "pomdp-left-turn", tier: "ms", title: "POMDP Left Turn & V2X", icon: "🤔", prompt: "Creep forward or toggle the V2X Beacon to resolve oncoming yield belief b(yield) before turning!", formula: "b'(s') ∝ P(o|s',a) Σ P(s'|s,a) b(s)" },
        { id: "bev-transformer-fusion", tier: "ms", title: "BEV Multi-Camera Transformer", icon: "🦅", prompt: "Toggle Front, Side, and Rear cameras to watch 2D perspective pixels lift into a unified BEV grid!", formula: "Attn(Q_bev, K_cam, V_cam)" },
        { id: "multimodal-forecasting", tier: "ms", title: "Multi-Modal Motion Forecast", icon: "🌿", prompt: "Adjust lane-bias weights to shape a 3-mode Gaussian mixture forecast at an uncertain fork!", formula: "p(Y|X) = Σ_k π_k 𝒩(μ_k, Σ_k)" },
      ],
    },
    {
      id: "u6-safety-verification",
      level: "phd",
      course: "LIO, Reachability & Safety Assurance",
      title: "Unit 6 · LIO, HJ Tubes, RSS & Conformal OOD",
      shortTitle: "Unit 6 · Safety",
      icon: "🛡️",
      script: "units/u6-safety-verification.js",
      chapters: [
        { id: "lio-imu-preintegration", tier: "ms", title: "LIO IMU Preintegration", icon: "🧭", prompt: "Inject wheel slip or vibration and compare LiDAR-only vs tightly coupled LIO SO(3) odometry!", formula: "ΔR_{ij} = Π Exp((ω_k − b_g)Δt)" },
        { id: "ood-planners", tier: "phd", title: "Modular vs. E2E under OOD", icon: "🧠", prompt: "Inject rain glare, upside-down signs, or drag covariate shift to test Modular vs E2E safety!", formula: "π_θ(a | I)  vs  Costmap + Optimizer" },
        { id: "hj-reachability-tubes", tier: "phd", title: "HJ Backward Safety Tubes", icon: "🌀", prompt: "Drag disturbance strength d_max to watch the Hamilton-Jacobi backward avoid tube swell!", formula: "∂_t V + min_u max_d ⟨∇V, f(x,u,d)⟩ = 0" },
        { id: "rss-cbf", tier: "phd", title: "RSS & Control Barrier Filter", icon: "🛡️", prompt: "Trigger a cut-in, drag desired acceleration, and tune CBF gain γ to enforce h(x) ≥ 0!", formula: "h(x) = d − d_min ≥ 0,  ḣ + γh ≥ 0" },
        { id: "pomdp-occluded-pedestrian", tier: "ms", title: "POMDP Occluded Crosswalk", icon: "🚸", prompt: "Drag shadow occlusion depth and probe speed to balance progress vs hidden-runner risk!", formula: "Q*(b,a) = R(b,a) + γ Σ P(o|b,a) V*(b')" },
        { id: "conformal-ood-perception", tier: "phd", title: "Conformal OOD Uncertainty", icon: "📊", prompt: "Dial OOD scene shift and watch conformal prediction boxes inflate to keep 1 − α coverage!", formula: "P(Y ∈ C_α(X)) ≥ 1 − α" },
        { id: "adversarial-patch-robustness", tier: "phd", title: "Adversarial Patch Defense", icon: "🔒", prompt: "Place an adversarial sticker on the Stop sign and activate Randomized Smoothing + LiDAR check!", formula: "g(x) = argmax_c P(f(x + ε) = c)" },
        { id: "v2x-cooperative-merging", tier: "ms", title: "Fleet V2X Cooperative Merge", icon: "📡", prompt: "Turn on V2X coordination so highway cars smoothly open a merge slot instead of braking hard!", formula: "u_i = −k_p (s_i − s_j − d_slot)" },
      ],
    },
    {
      id: "u7-phd-frontiers",
      level: "phd",
      course: "Doctoral Autonomy Research",
      title: "Unit 7 · Games, 3DGS, STL, CVaR & Simplex",
      shortTitle: "Unit 7 · PhD",
      icon: "🔬",
      script: "units/u7-phd-frontiers.js",
      chapters: [
        { id: "stackelberg-nash-games", tier: "phd", title: "Stackelberg & Nash Merge Games", icon: "♟️", prompt: "Drag human aggressiveness β and switch Stackelberg vs Nash to watch mutual merge yielding!", formula: "min_{u_E} J_E(u_E, u_H*(u_E))" },
        { id: "nerf-3dgs-closed-loop", tier: "phd", title: "3D Gaussian Splatting Sim", icon: "✨", prompt: "Drag the virtual ego camera off-lane to see 3D Gaussian splats synthesize crisp novel views!", formula: "C(p) = Σ c_i α_i Π_{j<i}(1 − α_j)" },
        { id: "stl-rulebook-planning", tier: "phd", title: "STL Rulebook Planning", icon: "📜", prompt: "Adjust lane-clearance margin and watch Signal Temporal Logic robustness ρ(φ, x) turn green!", formula: "ρ(□_{[0,T]} φ, x) = min_t ρ(φ, x(t))" },
        { id: "cvar-stochastic-mpc", tier: "phd", title: "CVaR Risk-Sensitive MPC", icon: "📉", prompt: "Drag tail-risk level α from Expected Mean to worst-5% CVaR against erratic cut-ins!", formula: "CVaR_α(L) = E[L | L ≥ VaR_α(L)]" },
        { id: "sim2real-wet-snow", tier: "phd", title: "Sim-to-Real Friction Random", icon: "🌨️", prompt: "Train under narrow dry friction vs wide domain randomization, then test on surprise slush!", formula: "max_θ E_{μ ~ U(0.2,0.9)} [R(π_θ, μ)]" },
        { id: "irl-human-driving", tier: "phd", title: "MaxEnt Inverse RL Driving", icon: "🧬", prompt: "Drag the expert demo path and watch MaxEnt IRL learn speed vs comfort vs clearance weights!", formula: "P(τ) ∝ exp(w^T φ(τ))" },
        { id: "mapfree-topological-memory", tier: "phd", title: "Map-Free Topological Memory", icon: "🕸️", prompt: "Click visual landmarks to discover a map-free topological shortcut without GPS or HD maps!", formula: "G = (V_places, E_traversable)" },
        { id: "simplex-runtime-assurance", tier: "phd", title: "Runtime Safety Simplex", icon: "🛟", prompt: "Inject an AI steering glitch and watch the verified Simplex Monitor switch to the Safe Fallback!", formula: "u = (x_next ∈ Inv) ? u_AI : u_safe" },
      ],
    },
    {
      id: "u8-extra-case-studies",
      level: "phd",
      course: "Extra Material · Case Studies & Challenge Labs",
      title: "Unit 8 · Extra Material: Fog, Racing, Snow & Air",
      shortTitle: "Unit 8 · Extra",
      icon: "🌟",
      isExtra: true,
      script: "units/u8-extra-case-studies.js",
      chapters: [
        { id: "waymo-sf-foggy-bridge", tier: "3-6", isExtra: true, title: "Case Study: SF Foggy Bridge", icon: "🌉", prompt: "Sweep fog across the Golden Gate and switch Camera, LiDAR, and Radar to spot stopped cars!", formula: "Radar penetrates fog droplets (λ ≫ r_fog)" },
        { id: "fsd-cone-slam", tier: "7-12", isExtra: true, title: "Case Study: Formula Cone SLAM", icon: "🏎️", prompt: "Drag track cones to bend the Formula Student course and fit the fast apex racing line!", formula: "Left = Blue, Right = Yellow → Delaunay midpoints" },
        { id: "truck-platooning-draft", tier: "hs", isExtra: true, title: "Case Study: Truck Platoon Draft", icon: "🚛", prompt: "Drag follower truck spacing closer to cut aero drag—without breaking CACC string stability!", formula: "C_d(d) drop ≈ 25–40% · ||G(jω)||_∞ ≤ 1" },
        { id: "challenge-occluded-crosswalk", tier: "ug", isExtra: true, title: "Challenge: 15 m/s Crosswalk", icon: "🏆", prompt: "Thread the occluded crosswalk at 15 m/s with zero RSS/CBF violation—tune caution & braking!", formula: "d_stop(v) ≤ d_visible  ∀ v" },
        { id: "autonomous-snowplow-poles", tier: "ug", isExtra: true, title: "Case Study: GPS-Denied Snowplow", icon: "🚜", prompt: "Whiteout! Match high-reflectivity roadside pole echoes to keep the snowplow centered on the pass!", formula: "min_{Δx,Δy,Δθ} Σ ||T p_pole − m_pole||²" },
        { id: "lunar-rover-delayed-teleop", tier: "ms", isExtra: true, title: "Case Study: Lunar Teleop Delay", icon: "🌕", prompt: "Feel Earth-Moon 2.6 s round-trip lag! Turn on local autonomy to dodge craters in real time.", formula: "Δt_RTT = 2 d_Moon / c ≈ 2.56 s" },
        { id: "indy-autonomous-overtaking", tier: "ms", isExtra: true, title: "Case Study: 170 mph Indy Pass", icon: "🏁", prompt: "Time your slipstream pass on the banked oval while respecting tire friction-circle grip!", formula: "a_x² + a_y² ≤ (μ g)²" },
        { id: "emergency-siren-yield", tier: "hs", isExtra: true, title: "Case Study: Siren DOA Yield", icon: "🚑", prompt: "Listen with twin roof mics + flashing strobe detection to identify ambulance direction and pull right!", formula: "Δt_mic = (d_mic / v_sound) sinθ" },
        { id: "urban-evtol-corridor", tier: "phd", isExtra: true, title: "Frontier: Urban eVTOL 4D Tube", icon: "🚁", prompt: "Deconflict crossing air-taxis in 3D + time (x, y, z, t) by adjusting altitude or departure slot!", formula: "||p_1(t) − p_2(t)||_xyz ≥ d_sep  ∀ t" },
      ],
    },
  ];

  const hadChapterParam = new URLSearchParams(location.search).has("chapter");
  const initialUrl = location.pathname + location.search + location.hash;

  S.create({
    id: "self_driving",
    title: "Autopilot Lab",
    icon: "🛰️",
    subtitle: "66 interactive labs from zebra crosswalks to Hamilton-Jacobi tubes & 3D Gaussian splats.",
    help: "Drag cars, sensors, and handles right on the stage, or jump across all 8 units from Ages 3–6 to PhD!",
    units,
    initialChapters: unit1Chapters,
  });

  if (!hadChapterParam) {
    try {
      history.replaceState(history.state, "", initialUrl);
    } catch {}
  }
})();
