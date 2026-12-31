/* Unit 3 (High School): Hydraulics, ICE, Motors & Aero (9 chapters). */
(() => {
  const S = window.StemStudio;
  const K = window.BabyCarsKit;
  const { clamp, lerp, safeDiv, fmt, wrapCtx, moveHandle, setReadout, ctrlRow, pathFromPoints, drawArrow, callout, makeSvgButton } = K;

  // 3.1 (Preserved): Brake Pads & Hydraulic Bleeding (keeps exact test selectors!)
  function mountBrakeBleed(ctx) {
    const svg = ctx.svg("Disc Brake Pad Replacement and Hydraulic Bleed");
    ctx.stage.append(svg);

    let padState = "worn";
    let pistonX = 165;
    let bubbles = 3;
    let bleedStep = 0;
    let bleedMsg = "";

    ctx.shape(svg, "rect", { x: 16, y: 18, width: 320, height: 364, rx: 18, fill: "var(--surface-low)", stroke: "var(--line)" });
    ctx.shape(svg, "rect", { x: 348, y: 18, width: 276, height: 364, rx: 18, fill: "var(--surface-low)", stroke: "var(--line)" });
    ctx.shape(svg, "text", { x: 176, y: 40, "text-anchor": "middle", "font-size": 14, "font-weight": 800 }, "1. Rotor & Caliper Pad");
    ctx.shape(svg, "text", { x: 486, y: 40, "text-anchor": "middle", "font-size": 14, "font-weight": 800 }, "2. Hydraulic Bleed Line");

    ctx.shape(svg, "rect", { x: 242, y: 74, width: 34, height: 246, rx: 6, fill: "#94a3b8", stroke: "#475569", "stroke-width": 2.5 });
    ctx.shape(svg, "text", { x: 259, y: 340, "text-anchor": "middle", "font-size": 11, "font-weight": 800 }, "Rotor");

    ctx.shape(svg, "path", { d: "M 70 116 H 234 V 156 H 134 V 236 H 234 V 276 H 70 Z", fill: "#dc2626", stroke: "#7f1d1d", "stroke-width": 2.5 });
    const pistonRect = ctx.shape(svg, "rect", { x: 165, y: 164, width: 42, height: 64, rx: 6, fill: "#cbd5e1", stroke: "#334155", "stroke-width": 2, style: "cursor:pointer" });
    makeSvgButton(pistonRect, "Push caliper piston back", () => {
      if (padState === "removed") {
        padState = "piston_back";
        ctx.sfx.whoosh();
        render();
      } else if (padState === "worn") {
        ctx.sfx.boing();
        bleedMsg = "Tap the thin worn pad out first!";
        render();
      }
    });

    const padG = ctx.shape(svg, "g", { style: "cursor:pointer" });
    const padRect = ctx.shape(padG, "rect", { x: 214, y: 158, width: 20, height: 76, rx: 4, fill: "#78350f", stroke: "#0f172a", "stroke-width": 2 });
    const padTagBg = ctx.shape(padG, "rect", { x: 184, y: 131, width: 80, height: 22, rx: 6, fill: "#991b1b", stroke: "#ffffff", "stroke-width": 1.2 });
    const padTxt = ctx.shape(padG, "text", { x: 224, y: 146, "text-anchor": "middle", "font-size": 11, "font-weight": 800, fill: "#ffffff" }, "2mm Worn");
    makeSvgButton(padG, "Remove worn brake pad", () => {
      if (padState === "worn") {
        padState = "removed";
        ctx.sfx.pop();
        render();
      }
    });

    const newPadBtn = ctx.shape(svg, "g", { style: "cursor:pointer" });
    ctx.shape(newPadBtn, "rect", { x: 40, y: 300, width: 178, height: 58, rx: 12, fill: "var(--surface)", stroke: "var(--accent)", "stroke-width": 2, "stroke-dasharray": "5 4" });
    ctx.shape(newPadBtn, "rect", { x: 54, y: 314, width: 26, height: 30, rx: 4, fill: "#10b981" });
    ctx.shape(newPadBtn, "text", { x: 148, y: 334, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--car-svg-green)" }, "New 12mm Pad");
    makeSvgButton(newPadBtn, "Install new 12mm brake pad", () => {
      if (padState === "piston_back") {
        padState = "new_pad";
        ctx.sfx.chime();
        render();
      } else {
        ctx.sfx.boing();
        bleedMsg = padState === "worn" ? "Remove the worn pad first!" : "Push the caliper piston back first so the thick pad fits!";
        render();
      }
    });

    ctx.shape(svg, "path", { d: "M 380 120 H 468 V 256", fill: "none", stroke: "#cbd5e1", "stroke-width": 16, "stroke-linecap": "round" });
    ctx.shape(svg, "path", { d: "M 380 120 H 468 V 256", fill: "none", stroke: "#fca5a5", "stroke-width": 10, "stroke-linecap": "round" });
    const bleederValve = ctx.shape(svg, "rect", { x: 422, y: 104, width: 22, height: 32, rx: 5, fill: "#f59e0b", stroke: "var(--ink)", "stroke-width": 2 });
    ctx.shape(svg, "rect", { x: 438, y: 242, width: 64, height: 96, rx: 10, fill: "var(--surface)", stroke: "var(--ink)", "stroke-width": 2 });
    ctx.shape(svg, "rect", { x: 442, y: 286, width: 56, height: 48, rx: 6, fill: "#fca5a5" });
    ctx.shape(svg, "text", { x: 470, y: 356, "text-anchor": "middle", "font-size": 11, "font-weight": 800 }, "Catch Bottle");

    const bubbleDots = [0, 1, 2].map((i) =>
      ctx.shape(svg, "circle", { cx: 396 + i * 24, cy: 120, r: 5, fill: "#fff", stroke: "#0284c7", "stroke-width": 1.5 }),
    );

    const pedalBar = ctx.shape(svg, "rect", { x: 540, y: 110, width: 44, height: 110, rx: 10, fill: "#475569", stroke: "var(--ink)", "stroke-width": 2 });
    const pedalTxt = ctx.shape(svg, "text", { x: 562, y: 242, "text-anchor": "middle", "font-size": 12, "font-weight": 800 }, "Pedal UP");

    function doBleedAction(actionIdx) {
      if (padState !== "new_pad") {
        ctx.sfx.boing();
        bleedMsg = "Install the new brake pad before bleeding!";
        render();
        return;
      }
      if (bubbles <= 0 && bleedStep === 0) return;
      if (actionIdx === bleedStep) {
        bleedMsg = "";
        if (bleedStep === 1) {
          bubbles = Math.max(0, bubbles - 1);
          ctx.sfx.whoosh();
        } else {
          ctx.sfx.pop();
        }
        bleedStep = (bleedStep + 1) % 4;
        if (bubbles === 0 && bleedStep === 0) ctx.sfx.win();
        render();
      } else {
        ctx.sfx.boing();
        if (bleedStep === 2 && actionIdx === 3) {
          bleedMsg = "Close bleeder BEFORE releasing pedal, or air sucks back in!";
        } else {
          bleedMsg = `Next step: ${["1. Pedal Down", "2. Open Bleeder", "3. Close Bleeder", "4. Release Pedal"][bleedStep]}`;
        }
        render();
      }
    }

    function render() {
      pistonX = padState === "piston_back" ? 132 : padState === "new_pad" ? 148 : 165;
      pistonRect.setAttribute("x", pistonX);

      if (padState === "removed" || padState === "piston_back") {
        padRect.setAttribute("opacity", "0.18");
        padTagBg.setAttribute("fill", "#334155");
        padTxt.textContent = "Empty";
      } else if (padState === "new_pad") {
        padRect.setAttribute("opacity", "1");
        padRect.setAttribute("x", "198");
        padRect.setAttribute("width", "38");
        padRect.setAttribute("fill", "#10b981");
        padTagBg.setAttribute("fill", "#047857");
        padTxt.textContent = "12mm New";
      } else {
        padRect.setAttribute("opacity", "1");
        padRect.setAttribute("x", "220");
        padRect.setAttribute("width", "16");
        padRect.setAttribute("fill", "#78350f");
        padTagBg.setAttribute("fill", "#991b1b");
        padTxt.textContent = "2mm Worn";
      }

      bubbleDots.forEach((dot, i) => dot.setAttribute("opacity", i < bubbles ? "1" : "0"));
      const isOpen = bleedStep === 2;
      const isDown = bleedStep === 1 || bleedStep === 2 || bleedStep === 3;
      bleederValve.setAttribute("fill", isOpen ? "#4ade80" : "#f59e0b");
      pedalBar.setAttribute("transform", isDown ? "rotate(22 562 110)" : "");
      pedalTxt.textContent = isDown ? "Pedal DOWN" : "Pedal UP";

      const done = padState === "new_pad" && bubbles === 0 && bleedStep === 0;
      if (done) {
        ctx.status("New 12mm pads seated & 0 air bubbles — pedal is rock-firm!", "good");
      } else if (bleedMsg) {
        ctx.status(bleedMsg, "warn");
      } else {
        ctx.status(`Pad: ${padState} · Air bubbles: ${bubbles}`);
      }

      setReadout(ctx, [
        ["Brake Pad", padState === "new_pad" ? "12 mm (New)" : padState === "worn" ? "2 mm (Worn)" : padState],
        ["Air Bubbles", `${bubbles} remaining`],
        ["Pedal Feel", bubbles === 0 && bleedStep === 0 ? "Firm (100%)" : "Spongy (Air in line)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("1. Pedal Down", () => doBleedAction(0)),
      ctx.btn("2. Open Bleeder", () => doBleedAction(1)),
    ]);
    ctrlRow(ctx, [
      ctx.btn("3. Close Bleeder", () => doBleedAction(2)),
      ctx.btn("4. Release Pedal", () => doBleedAction(3)),
      ctx.btn("↺ Reset", () => {
        padState = "worn";
        bubbles = 3;
        bleedStep = 0;
        bleedMsg = "";
        ctx.sfx.pop();
        render();
      }),
    ]);

    render();
  }

  // 3.2 (Preserved): 4-Stroke ICE & Spark Timing
  function mountFourStrokeIce(ctx) {
    const svg = ctx.svg("Four-Stroke Internal Combustion Engine and Spark Timing");
    ctx.stage.append(svg);

    let theta = 20;
    let sparkAdv = 18;
    let running = false;
    let rafId = null;
    let lastTime = performance.now();

    ctx.shape(svg, "rect", { x: 46, y: 38, width: 230, height: 326, rx: 18, fill: "var(--surface-low)", stroke: "var(--line)" });
    ctx.shape(svg, "rect", { x: 102, y: 84, width: 118, height: 156, fill: "#e2e8f0", stroke: "#334155", "stroke-width": 3 });

    const chamberFill = ctx.shape(svg, "rect", { x: 105, y: 87, width: 112, height: 60, fill: "#38bdf8", opacity: 0.4 });
    const intakeValve = ctx.shape(svg, "line", { x1: 132, y1: 68, x2: 132, y2: 88, stroke: "#0284c7", "stroke-width": 6, "stroke-linecap": "round" });
    const exhaustValve = ctx.shape(svg, "line", { x1: 190, y1: 68, x2: 190, y2: 88, stroke: "#f97316", "stroke-width": 6, "stroke-linecap": "round" });
    ctx.shape(svg, "rect", { x: 155, y: 60, width: 12, height: 26, fill: "#64748b" });
    const sparkStar = ctx.shape(svg, "circle", { cx: 161, cy: 90, r: 10, fill: "#fde047", opacity: 0 });

    ctx.shape(svg, "circle", { cx: 161, cy: 294, r: 50, fill: "#cbd5e1", stroke: "#475569", "stroke-width": 3 });
    const conRod = ctx.shape(svg, "line", { x1: 161, y1: 160, x2: 161, y2: 294, stroke: "#475569", "stroke-width": 7, "stroke-linecap": "round" });
    const pistonRect = ctx.shape(svg, "rect", { x: 107, y: 146, width: 108, height: 34, rx: 4, fill: "#64748b", stroke: "#0f172a", "stroke-width": 2 });

    const crankPin = ctx.handle(svg, 0, 0, {
      color: "var(--accent)",
      r: 13,
      hitR: 26,
      pulse: true,
      attrs: { "aria-label": "Rotate engine crankshaft" },
      onDrag: {
        onMove(x, y) {
          running = false;
          const a = (Math.atan2(x - 161, -(y - 294)) * 180) / Math.PI;
          const norm = (a + 360) % 360;
          const half = theta >= 360 ? 360 : 0;
          if (Math.abs(norm - (theta % 360)) > 200) theta = (theta >= 360 ? 0 : 360) + norm;
          else theta = half + norm;
          render();
        },
      },
    });

    ctx.shape(svg, "rect", { x: 296, y: 38, width: 324, height: 326, rx: 18, fill: "var(--surface-low)", stroke: "var(--line)" });
    ctx.shape(svg, "text", { x: 458, y: 62, "text-anchor": "middle", "font-size": 14, "font-weight": 800 }, "Spark Timing & P-V Loop");

    ctx.shape(svg, "rect", { x: 328, y: 84, width: 260, height: 14, rx: 7, fill: "#cbd5e1" });
    ctx.shape(svg, "rect", { x: 448, y: 84, width: 52, height: 14, rx: 4, fill: "var(--success-soft)" });
    ctx.shape(svg, "rect", { x: 528, y: 84, width: 60, height: 14, rx: 4, fill: "var(--warn-soft)" });
    const sparkLabel = ctx.shape(svg, "text", { x: 458, y: 122, "text-anchor": "middle", "font-size": 13, "font-weight": 800 }, "Spark: 18° BTDC");

    const sparkHandle = ctx.handle(svg, 0, 0, {
      color: "#eab308",
      r: 12,
      hitR: 24,
      attrs: { "aria-label": "Adjust spark advance timing" },
      onDrag: {
        onMove(x) {
          const frac = clamp((x - 328) / 260, 0, 1);
          sparkAdv = Math.round(-10 + frac * 50);
          render();
        },
      },
    });

    ctx.shape(svg, "rect", { x: 332, y: 142, width: 256, height: 174, rx: 10, fill: "var(--surface)", stroke: "var(--line)" });
    const pvCurve = ctx.shape(svg, "path", { fill: "color-mix(in srgb, var(--accent) 18%, transparent)", stroke: "var(--accent)", "stroke-width": 2.5 });
    const pvDot = ctx.shape(svg, "circle", { cx: 400, cy: 200, r: 6, fill: "var(--coral)" });
    const strokeTitle = ctx.shape(svg, "text", { x: 458, y: 342, "text-anchor": "middle", "font-size": 15, "font-weight": 800 }, "1. Intake Stroke");

    function stepAnim(now) {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      if (running) {
        theta = (theta + dt * 220) % 720;
        render();
      }
      rafId = requestAnimationFrame(stepAnim);
    }
    rafId = requestAnimationFrame(stepAnim);
    ctx.onCleanup(() => cancelAnimationFrame(rafId));

    function render() {
      const rad = (theta * Math.PI) / 180;
      const crankX = 161 + Math.sin(rad) * 38;
      const crankY = 294 - Math.cos(rad) * 38;
      crankPin.setAttribute("transform", `translate(${crankX.toFixed(1)},${crankY.toFixed(1)})`);

      const strokeFrac = (1 - Math.cos(rad)) / 2;
      const pistonTop = 94 + strokeFrac * 96;
      pistonRect.setAttribute("y", pistonTop.toFixed(1));
      conRod.setAttribute("y1", (pistonTop + 16).toFixed(1));
      conRod.setAttribute("x2", crankX.toFixed(1));
      conRod.setAttribute("y2", crankY.toFixed(1));

      chamberFill.setAttribute("height", Math.max(8, pistonTop - 86).toFixed(1));
      const strokeIdx = Math.floor(theta / 180);
      const names = ["1. Intake (Air + Fuel)", "2. Compression", "3. Power (Expansion)", "4. Exhaust"];
      strokeTitle.textContent = names[strokeIdx];

      intakeValve.setAttribute("y2", theta < 190 ? "100" : "86");
      exhaustValve.setAttribute("y2", theta > 530 ? "100" : "86");

      const sparkAngle = 360 - sparkAdv;
      sparkStar.setAttribute("opacity", Math.abs(theta - sparkAngle) < 16 ? "1" : "0");

      const knock = sparkAdv > 28;
      const colors = ["#38bdf8", "#fb923c", knock ? "#ef4444" : "#facc15", "#94a3b8"];
      chamberFill.setAttribute("fill", colors[strokeIdx]);

      const sx = 328 + ((sparkAdv + 10) / 50) * 260;
      sparkHandle.setAttribute("transform", `translate(${sx.toFixed(1)},91)`);
      const torqueEff = Math.round(clamp(100 - Math.pow((sparkAdv - 18) * 1.4, 2) * 0.25, 35, 100));
      sparkLabel.textContent = `Spark: ${sparkAdv}° BTDC · ${knock ? "KNOCK!" : torqueEff >= 92 ? "MBT Peak" : "Retarded"}`;

      const pts = [];
      for (let a = 0; a <= 720; a += 18) {
        const v = (1 - Math.cos((a * Math.PI) / 180)) / 2;
        let p = 0.14;
        if (a >= 180 && a < 360) p = 0.14 + Math.pow(1 - v, 1.5) * 0.35;
        else if (a >= 360 && a < 540) p = 0.2 + Math.pow(1 - v, 1.3) * (0.45 + torqueEff * 0.003);
        const px = 352 + v * 214;
        const py = 296 - p * 140;
        pts.push(`${a === 0 ? "M" : "L"} ${px.toFixed(1)} ${py.toFixed(1)}`);
      }
      pvCurve.setAttribute("d", pts.join(" ") + " Z");

      const curV = strokeFrac;
      const curP = strokeIdx === 1 ? 0.14 + Math.pow(1 - curV, 1.5) * 0.35 : strokeIdx === 2 ? 0.2 + Math.pow(1 - curV, 1.3) * 0.72 : 0.14;
      pvDot.setAttribute("cx", (352 + curV * 214).toFixed(1));
      pvDot.setAttribute("cy", (296 - curP * 140).toFixed(1));

      if (knock) ctx.status("Knock detected! Retard spark closer to 15–22° BTDC.", "danger");
      else if (torqueEff >= 92) ctx.status(`${names[strokeIdx]} · Optimal MBT spark timing (${torqueEff}% torque)`, "good");
      else ctx.status(`${names[strokeIdx]} · Crank ${Math.round(theta)}°`);

      setReadout(ctx, [
        ["Crank Angle", `${Math.round(theta)}° / 720°`],
        ["Spark Timing", `${sparkAdv}° BTDC`],
        ["Indicated Torque", `${torqueEff}% ${knock ? "(Knock!)" : ""}`],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("▶ Spin / Pause", () => { running = !running; ctx.sfx.pop(); }, { primary: true }),
      ctx.btn("Step +90°", () => { running = false; theta = (theta + 90) % 720; ctx.sfx.pop(); render(); }),
      ctx.btn("Optimal 18°", () => { sparkAdv = 18; ctx.sfx.chime(); render(); }),
    ]);

    render();
  }

  // 3.3 (Preserved): OBD-II Fault Triage
  function mountObd2Diagnostics(ctx) {
    const svg = ctx.svg("OBD-II Diagnostic Scanner and Engine Fault Repair");
    ctx.stage.append(svg);

    const scenarios = [
      { code: "P0302", name: "Cyl #2 Misfire", trim: "+3% STFT", fault: "plug", hint: "Weak spark arc on Cylinder #2!" },
      { code: "P0171", name: "System Too Lean", trim: "+24% LTFT", fault: "hose", hint: "High +24% fuel trim = cracked vacuum hose!" },
      { code: "P0101", name: "MAF Range/Perf", trim: "+19% LTFT", fault: "maf", hint: "Flatlined airflow sensor = dirty MAF!" },
    ];
    let scenIdx = 0;
    let plugged = false;
    let repaired = false;
    let cleared = false;

    ctx.shape(svg, "rect", { x: 18, y: 18, width: 280, height: 364, rx: 18, fill: "var(--surface-low)", stroke: "var(--line)" });
    ctx.shape(svg, "rect", { x: 36, y: 38, width: 244, height: 156, rx: 14, fill: "#0f172a", stroke: "#475569", "stroke-width": 3 });
    const dtcTxt = ctx.shape(svg, "text", { x: 158, y: 74, "text-anchor": "middle", "font-size": 22, "font-weight": 800, fill: "#fbbf24" }, "NO LINK");
    const subTxt = ctx.shape(svg, "text", { x: 158, y: 98, "text-anchor": "middle", "font-size": 12, "font-weight": 700, fill: "#94a3b8" }, "Plug OBD-II connector");
    const wavePath = ctx.shape(svg, "path", { fill: "none", stroke: "#38bdf8", "stroke-width": 2.5 });

    ctx.shape(svg, "rect", { x: 108, y: 224, width: 100, height: 36, rx: 8, fill: "#334155", stroke: "var(--accent)", "stroke-width": 2, "stroke-dasharray": "5 4" });
    ctx.shape(svg, "text", { x: 158, y: 247, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "#fff" }, "OBD-II Port");

    let plugPos = { x: 158, y: 326 };
    const cable = ctx.shape(svg, "path", { fill: "none", stroke: "#0284c7", "stroke-width": 6, "stroke-linecap": "round" });
    const plugHandle = ctx.handle(svg, 0, 0, {
      color: "#0284c7",
      r: 23,
      hitR: 28,
      label: "OBD",
      pulse: true,
      attrs: { "aria-label": "Drag OBD-II plug into port" },
      onDrag: {
        onMove(x, y) {
          plugPos = { x: clamp(x, 48, 270), y: clamp(y, 210, 354) };
          if (Math.hypot(plugPos.x - 158, plugPos.y - 242) < 34) {
            plugPos = { x: 158, y: 242 };
            if (!plugged) { plugged = true; ctx.sfx.chime(); }
          }
          render();
        },
      },
    });
    plugHandle.querySelector("text")?.setAttribute("font-size", "12");

    ctx.shape(svg, "rect", { x: 314, y: 18, width: 308, height: 364, rx: 18, fill: "var(--surface-low)", stroke: "var(--line)" });
    ctx.shape(svg, "text", { x: 468, y: 42, "text-anchor": "middle", "font-size": 14, "font-weight": 800 }, "Tap Faulty Engine Part to Fix");

    const parts = [
      { id: "plug", label: "Spark Plug #2", y: 74, desc: "Ignition coil & ceramic plug" },
      { id: "hose", label: "Vacuum Hose", y: 170, desc: "Intake manifold air line" },
      { id: "maf", label: "MAF Sensor", y: 266, desc: "Hot-wire airflow meter" },
    ];
    const partNodes = parts.map((pt) => {
      const g = ctx.shape(svg, "g", { style: "cursor:pointer" });
      const box = ctx.shape(g, "rect", { x: 336, y: pt.y, width: 264, height: 78, rx: 14, fill: "var(--surface)", stroke: "var(--line)", "stroke-width": 2.5 });
      ctx.shape(g, "text", { x: 356, y: pt.y + 32, "font-size": 15, "font-weight": 800 }, pt.label);
      ctx.shape(g, "text", { x: 356, y: pt.y + 54, "font-size": 12, fill: "var(--car-svg-muted)" }, pt.desc);
      const badge = ctx.shape(g, "text", { x: 584, y: pt.y + 44, "text-anchor": "end", "font-size": 13, "font-weight": 800 }, "OK");
      makeSvgButton(g, `Inspect or replace ${pt.label}`, () => {
        if (!plugged) {
          ctx.sfx.boing();
          ctx.status("Plug in the OBD-II scanner first so you know which part failed!", "warn");
          return;
        }
        const cur = scenarios[scenIdx];
        if (pt.id === cur.fault) {
          repaired = true;
          ctx.sfx.chime();
          render();
        } else {
          ctx.sfx.boing();
          ctx.status(`${pt.label} is healthy — check the live code: ${cur.hint}`, "warn");
        }
      });
      return { pt, box, badge };
    });

    function render() {
      const cur = scenarios[scenIdx];
      plugHandle.setAttribute("transform", `translate(${plugPos.x.toFixed(1)},${plugPos.y.toFixed(1)})`);
      cable.setAttribute("d", `M 158 194 Q 100 280 ${plugPos.x} ${plugPos.y}`);

      if (!plugged) {
        dtcTxt.textContent = "NO LINK";
        dtcTxt.setAttribute("fill", "#94a3b8");
        subTxt.textContent = "Drag OBD plug into port";
        wavePath.setAttribute("d", "");
      } else if (cleared) {
        dtcTxt.textContent = "0 CODES";
        dtcTxt.setAttribute("fill", "#4ade80");
        subTxt.textContent = "MIL OFF · All Monitors Ready";
        wavePath.setAttribute("d", "M 50 150 Q 90 120 130 150 T 210 150 T 266 150");
      } else {
        dtcTxt.textContent = repaired ? `${cur.code} (Fixed)` : cur.code;
        dtcTxt.setAttribute("fill", repaired ? "#4ade80" : "#fbbf24");
        subTxt.textContent = `${cur.name} · ${repaired ? "0% Trim" : cur.trim}`;
        const pts = [];
        for (let x = 50; x <= 266; x += 8) {
          const t = (x - 50) / 216;
          let y = 148 - Math.sin(t * Math.PI * 6) * 24;
          if (!repaired && cur.fault === "plug" && t > 0.4 && t < 0.6) y = 168;
          if (!repaired && cur.fault === "hose") y -= 14;
          if (!repaired && cur.fault === "maf") y = 166;
          pts.push(`${x === 50 ? "M" : "L"} ${x} ${y.toFixed(1)}`);
        }
        wavePath.setAttribute("d", pts.join(" "));
      }

      partNodes.forEach(({ pt, box, badge }) => {
        const isFault = plugged && pt.id === cur.fault && !repaired;
        const isFixed = plugged && pt.id === cur.fault && repaired;
        box.setAttribute("stroke", isFault ? "var(--coral)" : isFixed ? "var(--success)" : "var(--line)");
        badge.textContent = isFault ? "! Inspect/Fix" : isFixed ? "Replaced" : "OK";
        badge.setAttribute("fill", isFault ? "var(--car-svg-coral)" : isFixed ? "var(--car-svg-green)" : "var(--car-svg-muted)");
      });

      if (cleared) ctx.status(`Fault ${cur.code} repaired and Check Engine light cleared!`, "good");
      else if (repaired) ctx.status("Faulty part replaced! Tap 'Clear DTC' to reset Check Engine light.", "good");
      else if (plugged) ctx.status(`Live DTC ${cur.code}: ${cur.hint}`);
      else ctx.status("Drag the blue OBD-II plug up into the diagnostic port.");

      setReadout(ctx, [
        ["Scanner Link", plugged ? "Connected (CAN)" : "Unplugged"],
        ["Active DTC", !plugged ? "—" : cleared ? "None (Ready)" : `${cur.code} · ${cur.name}`],
        ["Fuel Trim", !plugged ? "—" : repaired ? "+1% Normal" : cur.trim],
      ]);
    }

    const scenGroup = ctx.chipGroup(
      scenarios.map((s, i) => ({ value: i, label: s.code })),
      0,
      (v) => { scenIdx = Number(v); repaired = false; cleared = false; render(); },
    );

    ctrlRow(ctx, [
      scenGroup,
      ctx.btn("🧹 Clear DTC", () => {
        if (!plugged || !repaired) {
          ctx.sfx.boing();
          ctx.status("Repair the root cause before clearing the fault code!", "warn");
          return;
        }
        cleared = true;
        ctx.sfx.win();
        render();
      }, { primary: true }),
    ]);

    render();
  }

  // 3.4 Weight Transfer Braking & Launch
  function mountWeightTransfer(ctx) {
    const svg = ctx.svg("Longitudinal weight transfer under braking and acceleration");
    ctx.stage.append(svg);

    let axG = -0.75; // -1.1 .. +0.9 g (negative = braking)
    let cgHeight = 0.55; // 0.3 .. 0.9 m

    const scene = ctx.shape(svg, "g", { "pointer-events": "none" });
    const ctrlLayer = ctx.shape(svg, "g", {});

    const axHandle = ctx.handle(ctrlLayer, 320 + axG * 180, 336, {
      color: "#be123c",
      r: 13,
      hitR: 26,
      label: "ax",
      pulse: true,
      attrs: { "aria-label": "Drag acceleration or braking g-force" },
      onDrag: {
        onMove(x) {
          axG = clamp((x - 320) / 180, -1.1, 0.9);
          render();
        },
      },
    });

    const cgHandle = ctx.handle(ctrlLayer, 320, 210 - cgHeight * 60, {
      color: "#b45309",
      r: 12,
      hitR: 24,
      label: "CG",
      attrs: { "aria-label": "Drag center of gravity height" },
      onDrag: {
        onMove(_, y) {
          cgHeight = clamp((240 - y) / 100, 0.3, 0.95);
          render();
        },
      },
    });

    function render() {
      scene.replaceChildren();
      const mass = 1600, g = 9.81, L = 2.7;
      const wTotal = mass * g;
      // Braking (axG < 0) shifts load forward
      const dN = -mass * (axG * g) * (cgHeight / L);
      const nf = clamp(wTotal * 0.5 + dN, 0, wTotal);
      const nr = clamp(wTotal * 0.5 - dN, 0, wTotal);
      const pctF = Math.round((nf / wTotal) * 100);
      const pctR = 100 - pctF;

      ctx.shape(scene, "rect", { x: 18, y: 18, width: 604, height: 364, rx: 18, fill: "var(--car-svg-panel)", stroke: "var(--car-svg-panel-stroke)" });
      ctx.shape(scene, "rect", { x: 36, y: 256, width: 568, height: 14, rx: 4, fill: "var(--car-svg-asphalt)" });

      // Car pitched according to axG
      const pitchDeg = clamp(-axG * 4.5, -5, 5);
      const carG = ctx.shape(scene, "g", { transform: `rotate(${pitchDeg.toFixed(1)} 320 220)` });
      ctx.shape(carG, "rect", { x: 180, y: 162, width: 280, height: 64, rx: 14, fill: "#0284c7", stroke: "#ffffff", "stroke-width": 2 });
      ctx.shape(carG, "path", { d: "M 224 162 L 254 122 H 386 L 420 162 Z", fill: "#38bdf8" });
      ctx.shape(scene, "circle", { cx: 230, cy: 236, r: 24, fill: "#0f172a", stroke: "#cbd5e1", "stroke-width": 3 });
      ctx.shape(scene, "circle", { cx: 410, cy: 236, r: 24, fill: "#0f172a", stroke: "#cbd5e1", "stroke-width": 3 });

      // Normal force arrows (front x=410, rear x=230)
      drawArrow(ctx, scene, 410, 260, 410, 260 - (pctF / 100) * 110, "#be123c", { width: 5 });
      drawArrow(ctx, scene, 230, 260, 230, 260 - (pctR / 100) * 110, "#047857", { width: 5 });
      callout(ctx, scene, 470, 92, `Front: ${pctF}%`, { fontSize: 13, stroke: "#be123c" });
      callout(ctx, scene, 170, 92, `Rear: ${pctR}%`, { fontSize: 13, stroke: "#047857" });

      ctx.shape(scene, "rect", { x: 122, y: 330, width: 396, height: 12, rx: 6, fill: "var(--car-svg-panel-stroke)" });
      ctx.shape(scene, "text", { x: 320, y: 366, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800 }, `Accel ax = ${axG > 0 ? "+" : ""}${axG.toFixed(2)} g · CG Height h = ${cgHeight.toFixed(2)} m`);

      moveHandle(axHandle, 320 + axG * 180, 336);
      moveHandle(cgHandle, 320, 240 - cgHeight * 100);
      ctx.status(axG < -0.2 ? `Hard braking nose-dives ${pctF}% load onto front tires!` : axG > 0.2 ? `Launch squats ${pctR}% load onto rear tires!` : "Steady cruise: 50% / 50% static balance.");
      setReadout(ctx, [
        ["Front / Rear Load", `${pctF}% / ${pctR}%`],
        ["Transfer ΔN", `${Math.round(Math.abs(dN))} N`],
        ["CG Height h", `${cgHeight.toFixed(2)} m`],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("🛑 Brake (-0.9g)", () => { axG = -0.9; ctx.sfx.pop(); render(); }, { primary: true }),
      ctx.btn("⚖️ Cruise (0g)", () => { axG = 0; ctx.sfx.pop(); render(); }),
      ctx.btn("🚀 Launch (+0.6g)", () => { axG = 0.6; ctx.sfx.whoosh(); render(); }),
    ]);

    render();
  }

  // 3.5 Tire Slip Angle & Cornering Stiffness
  function mountTireSlipAngle(ctx) {
    const svg = ctx.svg("Tire contact patch twisting at slip angle alpha vs lateral force");
    ctx.stage.append(svg);

    let alphaDeg = 6; // 0..16 deg
    let loadN = 4500;

    const scene = ctx.shape(svg, "g", { "pointer-events": "none" });
    const ctrlLayer = ctx.shape(svg, "g", {});

    const aHandle = ctx.handle(ctrlLayer, 350 + (alphaDeg / 16) * 230, 290, {
      color: "#6d28d9",
      r: 13,
      hitR: 26,
      label: "α",
      pulse: true,
      attrs: { "aria-label": "Drag tire slip angle alpha" },
      onDrag: {
        onMove(x) {
          alphaDeg = clamp(Math.round(((x - 350) / 230) * 16 * 2) / 2, 0, 16);
          render();
        },
      },
    });

    const fyModel = (a) => 0.95 * loadN * Math.sin(1.45 * Math.atan(0.24 * a - 0.5 * (0.24 * a - Math.atan(0.24 * a))));

    function render() {
      scene.replaceChildren();
      ctx.shape(scene, "rect", { x: 18, y: 18, width: 604, height: 364, rx: 18, fill: "var(--car-svg-panel)", stroke: "var(--car-svg-panel-stroke)" });

      // Left: Top-down contact patch distortion
      ctx.shape(scene, "rect", { x: 34, y: 36, width: 264, height: 328, rx: 14, fill: "var(--car-svg-panel-alt)", stroke: "var(--car-svg-panel-stroke)" });
      ctx.shape(scene, "text", { x: 166, y: 60, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800 }, "Contact Patch Twist");

      const cx = 166, cy = 196;
      // Wheel heading upward, velocity tilted by alphaDeg
      ctx.shape(scene, "rect", { x: cx - 28, y: cy - 70, width: 56, height: 140, rx: 12, fill: "#1e293b", stroke: "#cbd5e1", "stroke-width": 2.5 });
      const skew = Math.min(26, alphaDeg * 2.2);
      ctx.shape(scene, "path", {
        d: `M ${cx - 18} ${cy - 54} L ${cx - 18 + skew} ${cy + 54} L ${cx + 18 + skew} ${cy + 54} L ${cx + 18} ${cy - 54} Z`,
        fill: "#f59e0b",
        opacity: 0.72,
      });
      const vRad = (alphaDeg * Math.PI) / 180;
      drawArrow(ctx, scene, cx, cy + 50, cx + Math.sin(vRad) * 90, cy + 50 - Math.cos(vRad) * 90, "#38bdf8", { width: 3.5 });
      ctx.shape(scene, "text", { x: cx, y: 344, "text-anchor": "middle", "font-size": 12, "font-weight": 800 }, `Slip α = ${alphaDeg.toFixed(1)}°`);

      // Right: Fy vs alpha curve
      const map = StemEngines.common.axes(ctx, scene, { x: 344, y: 44, w: 248, h: 252 }, { x: [0, 16], y: [0, 5200] }, { xLabel: "α°", yLabel: "Fy (N)" });
      const pts = [];
      for (let a = 0; a <= 16; a += 0.4) {
        pts.push([map.toSvgX(a), map.toSvgY(fyModel(a))]);
      }
      ctx.shape(scene, "path", { d: pathFromPoints(pts), fill: "none", stroke: "#6d28d9", "stroke-width": 3 });
      const fy = fyModel(alphaDeg);
      const px = map.toSvgX(alphaDeg), py = map.toSvgY(fy);
      ctx.shape(scene, "circle", { cx: px, cy: py, r: 6, fill: "#be123c" });
      callout(ctx, scene, 468, 338, alphaDeg <= 4 ? "Linear Elastic Grip" : alphaDeg <= 9 ? "Peak Tire Grip Zone!" : "Sliding Past Peak!", {
        fontSize: 12.5,
        stroke: alphaDeg <= 9 ? "#047857" : "#be123c",
      });

      moveHandle(aHandle, px, py);
      ctx.status(`Slip angle α = ${alphaDeg.toFixed(1)}° → Lateral cornering force ${Math.round(fy)} N`);
      setReadout(ctx, [
        ["Slip Angle α", `${alphaDeg.toFixed(1)}°`],
        ["Lateral Force Fy", `${Math.round(fy)} N`],
        ["Tire Regime", alphaDeg <= 4 ? "Linear" : alphaDeg <= 9.5 ? "Peak Grip" : "Saturated Slide"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("3° Gentle", () => { alphaDeg = 3; ctx.sfx.pop(); render(); }),
      ctx.btn("8° Peak Grip", () => { alphaDeg = 8; ctx.sfx.chime(); render(); }, { primary: true }),
      ctx.btn("14° Drift", () => { alphaDeg = 14; ctx.sfx.boing(); render(); }),
    ]);

    render();
  }

  // 3.6 Suspension Spring-Damper Ride vs Handling
  function mountSpringDamper(ctx) {
    const svg = ctx.svg("Second-order spring-damper step response across damping ratio zeta");
    ctx.stage.append(svg);

    let zeta = 0.35; // 0.12 .. 1.4

    const scene = ctx.shape(svg, "g", { "pointer-events": "none" });
    const ctrlLayer = ctx.shape(svg, "g", {});

    const zHandle = ctx.handle(ctrlLayer, 140 + ((zeta - 0.12) / 1.28) * 360, 336, {
      color: "#0369a1",
      r: 13,
      hitR: 26,
      label: "ζ",
      pulse: true,
      attrs: { "aria-label": "Drag damping ratio zeta" },
      onDrag: {
        onMove(x) {
          zeta = clamp(0.12 + ((x - 140) / 360) * 1.28, 0.12, 1.4);
          render();
        },
      },
    });

    function stepResponse(t, z) {
      const wn = 8.0;
      if (z < 0.995) {
        const wd = wn * Math.sqrt(1 - z * z);
        return 1 - Math.exp(-z * wn * t) * (Math.cos(wd * t) + (z / Math.sqrt(1 - z * z)) * Math.sin(wd * t));
      } else if (z <= 1.005) {
        return 1 - Math.exp(-wn * t) * (1 + wn * t);
      } else {
        const s = Math.sqrt(z * z - 1);
        const r1 = -wn * (z - s);
        const r2 = -wn * (z + s);
        return 1 - (r2 * Math.exp(r1 * t) - r1 * Math.exp(r2 * t)) / (r2 - r1);
      }
    }

    function render() {
      scene.replaceChildren();
      ctx.shape(scene, "rect", { x: 18, y: 18, width: 604, height: 364, rx: 18, fill: "var(--car-svg-panel)", stroke: "var(--car-svg-panel-stroke)" });

      const map = StemEngines.common.axes(ctx, scene, { x: 64, y: 36, w: 532, h: 256 }, { x: [0, 1.5], y: [0, 1.8] }, { xLabel: "Time (s)", yLabel: "Step z(t)" });
      ctx.shape(scene, "line", { x1: map.toSvgX(0), y1: map.toSvgY(1), x2: map.toSvgX(1.5), y2: map.toSvgY(1), stroke: "#64748b", "stroke-width": 1.6, "stroke-dasharray": "5 4" });

      const pts = [];
      let peak = 0;
      for (let t = 0; t <= 1.5; t += 0.015) {
        const y = stepResponse(t, zeta);
        if (y > peak) peak = y;
        pts.push([map.toSvgX(t), map.toSvgY(y)]);
      }
      ctx.shape(scene, "path", { d: pathFromPoints(pts), fill: "none", stroke: zeta < 0.35 ? "#be123c" : zeta <= 0.85 ? "#047857" : "#0369a1", "stroke-width": 3.5 });
      const overshootPct = Math.max(0, (peak - 1) * 100);
      const regime = zeta < 0.4 ? "Underdamped (Bouncy)" : zeta <= 0.8 ? "Sport/Comfort Sweet Spot" : zeta < 1.05 ? "Critically Damped" : "Overdamped (Harsh)";
      callout(ctx, scene, 450, 74, `${regime} · Overshoot ${overshootPct.toFixed(0)}%`, { fontSize: 12 });

      ctx.shape(scene, "rect", { x: 140, y: 330, width: 360, height: 12, rx: 6, fill: "var(--car-svg-panel-stroke)" });
      ctx.shape(scene, "text", { x: 320, y: 366, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800 }, `Damping Ratio ζ = ${zeta.toFixed(2)}`);

      moveHandle(zHandle, 140 + ((zeta - 0.12) / 1.28) * 360, 336);
      ctx.status(`ζ = ${zeta.toFixed(2)} (${regime}) · Overshoot ${overshootPct.toFixed(0)}%`);
      setReadout(ctx, [
        ["Damping ζ", zeta.toFixed(2)],
        ["Overshoot", `${overshootPct.toFixed(1)}%`],
        ["Character", regime],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("ζ=0.20 Floaty", () => { zeta = 0.2; ctx.sfx.boing(); render(); }),
      ctx.btn("ζ=0.70 Optimal", () => { zeta = 0.7; ctx.sfx.chime(); render(); }, { primary: true }),
      ctx.btn("ζ=1.00 Critical", () => { zeta = 1.0; ctx.sfx.pop(); render(); }),
    ]);

    render();
  }

  // 3.7 Electric Motor Torque vs RPM Curve
  function mountEvMotorTorqueRpm(ctx) {
    const svg = ctx.svg("EV PMSM motor torque and power curve vs RPM");
    ctx.stage.append(svg);

    let rpm = 4500; // 500..15000
    const maxTq = 360;
    const maxKw = 180;
    const baseRpm = (maxKw * 1000 * 60) / (2 * Math.PI * maxTq); // ~4775 RPM

    const scene = ctx.shape(svg, "g", { "pointer-events": "none" });
    const ctrlLayer = ctx.shape(svg, "g", {});

    const rpmHandle = ctx.handle(ctrlLayer, 300, 180, {
      color: "#047857",
      r: 13,
      hitR: 26,
      label: "ω",
      pulse: true,
      attrs: { "aria-label": "Drag motor RPM along torque curve" },
      onDrag: {
        onMove(x) {
          rpm = clamp(Math.round(500 + ((x - 66) / 516) * 14500), 500, 15000);
          render();
        },
      },
    });

    const tqAt = (r) => {
      const w = (r * 2 * Math.PI) / 60;
      return Math.min(maxTq, (maxKw * 1000) / Math.max(1, w));
    };

    function render() {
      scene.replaceChildren();
      ctx.shape(scene, "rect", { x: 18, y: 18, width: 604, height: 364, rx: 18, fill: "var(--car-svg-panel)", stroke: "var(--car-svg-panel-stroke)" });

      const map = StemEngines.common.axes(ctx, scene, { x: 66, y: 36, w: 516, h: 276 }, { x: [0, 15000], y: [0, 400] }, { xLabel: "Motor RPM", yLabel: "Torque (N·m) / kW" });
      const tqPts = [], kwPts = [];
      for (let r = 400; r <= 15000; r += 300) {
        const tq = tqAt(r);
        const kw = (tq * r * 2 * Math.PI) / 60000;
        tqPts.push([map.toSvgX(r), map.toSvgY(tq)]);
        kwPts.push([map.toSvgX(r), map.toSvgY(kw)]);
      }
      ctx.shape(scene, "path", { d: pathFromPoints(tqPts), fill: "none", stroke: "#0369a1", "stroke-width": 3.5 });
      ctx.shape(scene, "path", { d: pathFromPoints(kwPts), fill: "none", stroke: "#be123c", "stroke-width": 3, "stroke-dasharray": "6 4" });

      const bx = map.toSvgX(baseRpm);
      ctx.shape(scene, "line", { x1: bx, y1: 36, x2: bx, y2: 312, stroke: "var(--car-svg-muted)", "stroke-width": 1.5, "stroke-dasharray": "4 4" });
      callout(ctx, scene, bx, 250, `Base ${Math.round(baseRpm)} RPM`, { fontSize: 11 });

      const curTq = tqAt(rpm);
      const curKw = (curTq * rpm * 2 * Math.PI) / 60000;
      const hx = map.toSvgX(rpm), hy = map.toSvgY(curTq);
      ctx.shape(scene, "circle", { cx: hx, cy: map.toSvgY(curKw), r: 5.5, fill: "#be123c" });
      callout(ctx, scene, 320, 348, rpm <= baseRpm ? "Constant-Torque Launch Zone (Max Pull)" : "Field-Weakening Constant-Power Zone (180 kW)", { fontSize: 12 });

      moveHandle(rpmHandle, hx, hy);
      ctx.status(`${rpm} RPM → ${Math.round(curTq)} N·m torque · ${Math.round(curKw)} kW power`);
      setReadout(ctx, [
        ["Motor Speed", `${rpm} RPM`],
        ["Shaft Torque", `${Math.round(curTq)} N·m`],
        ["Mech Power", `${Math.round(curKw)} kW`],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("2000 RPM Launch", () => { rpm = 2000; ctx.sfx.pop(); render(); }),
      ctx.btn("4800 Base", () => { rpm = 4800; ctx.sfx.chime(); render(); }, { primary: true }),
      ctx.btn("12000 Highway", () => { rpm = 12000; ctx.sfx.whoosh(); render(); }),
    ]);

    render();
  }

  // 3.8 Regenerative Braking Efficiency
  function mountRegenEfficiency(ctx) {
    const svg = ctx.svg("Regenerative vs friction brake blending across deceleration and battery SoC");
    ctx.stage.append(svg);

    let decelG = 0.25; // 0.05..0.85 g
    let socPct = 70; // 20..100 %

    const scene = ctx.shape(svg, "g", { "pointer-events": "none" });
    const ctrlLayer = ctx.shape(svg, "g", {});

    const gHandle = ctx.handle(ctrlLayer, 140 + ((decelG - 0.05) / 0.8) * 360, 338, {
      color: "#047857",
      r: 13,
      hitR: 26,
      label: "g",
      pulse: true,
      attrs: { "aria-label": "Drag braking deceleration demand" },
      onDrag: {
        onMove(x) {
          decelG = clamp(0.05 + ((x - 140) / 360) * 0.8, 0.05, 0.85);
          render();
        },
      },
    });

    function render() {
      scene.replaceChildren();
      const maxRegenG = socPct >= 95 ? 0.05 : socPct >= 85 ? 0.16 : 0.3;
      const regenG = Math.min(decelG, maxRegenG);
      const fricG = Math.max(0, decelG - regenG);
      const regenFrac = safeDiv(regenG, decelG, 0);
      const recKw = regenG * 1700 * 9.81 * 20 * 0.82 / 1000; // at 20 m/s

      ctx.shape(scene, "rect", { x: 18, y: 18, width: 604, height: 364, rx: 18, fill: "var(--car-svg-panel)", stroke: "var(--car-svg-panel-stroke)" });
      ctx.shape(scene, "text", { x: 320, y: 46, "text-anchor": "middle", "font-size": 15, "font-weight": 800 }, `Brake Blending @ ${decelG.toFixed(2)} g · Battery SoC ${socPct}%`);

      // Stacked horizontal brake energy bar
      const barW = 520;
      const totW = (decelG / 0.85) * barW;
      const regW = (regenG / 0.85) * barW;
      ctx.shape(scene, "rect", { x: 60, y: 102, width: barW, height: 48, rx: 10, fill: "var(--car-svg-panel-alt)", stroke: "var(--car-svg-panel-stroke)" });
      ctx.shape(scene, "rect", { x: 62, y: 104, width: Math.max(4, regW), height: 44, rx: 8, fill: "#047857" });
      if (totW - regW > 4) {
        ctx.shape(scene, "rect", { x: 62 + regW, y: 104, width: totW - regW, height: 44, rx: 6, fill: "#be123c" });
      }
      ctx.shape(scene, "text", { x: 320, y: 174, "text-anchor": "middle", "font-size": 13, "font-weight": 800 }, `Green = Regen to Battery (${Math.round(regenFrac * 100)}%) · Red = Friction Heat (${Math.round((1 - regenFrac) * 100)}%)`);

      // Energy boxes
      ctx.shape(scene, "rect", { x: 76, y: 204, width: 220, height: 92, rx: 14, fill: "var(--car-mint)", stroke: "#047857", "stroke-width": 2 });
      ctx.shape(scene, "text", { x: 186, y: 242, "text-anchor": "middle", "font-size": 18, "font-weight": 900, fill: "var(--car-mint-ink)" }, `+${recKw.toFixed(1)} kW`);
      ctx.shape(scene, "text", { x: 186, y: 270, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--car-mint-ink)" }, "Recovered into Battery");

      ctx.shape(scene, "rect", { x: 344, y: 204, width: 220, height: 92, rx: 14, fill: "var(--car-coral)", stroke: "#be123c", "stroke-width": 2 });
      ctx.shape(scene, "text", { x: 454, y: 242, "text-anchor": "middle", "font-size": 18, "font-weight": 900, fill: "var(--car-coral-ink)" }, `${(fricG * 1700 * 9.81 * 20 / 1000).toFixed(1)} kW`);
      ctx.shape(scene, "text", { x: 454, y: 270, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--car-coral-ink)" }, "Lost as Rotor Heat");

      ctx.shape(scene, "rect", { x: 140, y: 332, width: 360, height: 12, rx: 6, fill: "var(--car-svg-panel-stroke)" });
      ctx.shape(scene, "text", { x: 320, y: 366, "text-anchor": "middle", "font-size": 12, "font-weight": 800 }, `Braking Demand: ${decelG.toFixed(2)} g`);

      moveHandle(gHandle, 140 + ((decelG - 0.05) / 0.8) * 360, 338);
      ctx.status(socPct >= 95 ? "Battery 95% full — regen derated so pack won't overcharge!" : `${Math.round(regenFrac * 100)}% of braking energy saved via motor generator!`, regenFrac > 0.75 ? "good" : "");
      setReadout(ctx, [
        ["Regen Share", `${Math.round(regenFrac * 100)}%`],
        ["Recovered Power", `+${recKw.toFixed(1)} kW`],
        ["Battery SoC", `${socPct}%`],
      ]);
    }

    const sChips = ctx.chipGroup(
      [
        { value: 50, label: "50% SoC" },
        { value: 85, label: "85% SoC" },
        { value: 98, label: "98% Full" },
      ],
      70,
      (v) => { socPct = Number(v); render(); },
    );
    ctx.controls.append(sChips);

    render();
  }

  // 3.9 Aerodynamic Downforce vs Drag L/D
  function mountAeroDownforce(ctx) {
    const svg = ctx.svg("Rear wing angle of attack trading downforce for drag");
    ctx.stage.append(svg);

    let wingDeg = 12; // 0..28 deg
    let speedKmh = 200;

    const scene = ctx.shape(svg, "g", { "pointer-events": "none" });
    const ctrlLayer = ctx.shape(svg, "g", {});

    const wHandle = ctx.handle(ctrlLayer, 230, 120, {
      color: "#6d28d9",
      r: 13,
      hitR: 26,
      label: "α",
      pulse: true,
      attrs: { "aria-label": "Tilt rear wing angle of attack" },
      onDrag: {
        onMove(_, y) {
          wingDeg = clamp(Math.round((190 - y) / 4), 0, 28);
          render();
        },
      },
    });

    function aeroCoeffs(deg) {
      const stalled = deg > 21;
      const cl = stalled ? 1.85 - (deg - 21) * 0.14 : 0.25 + deg * 0.082;
      const cd = 0.04 + 0.0022 * deg * deg + (stalled ? 0.35 : 0);
      return { cl, cd, stalled };
    }

    function render() {
      scene.replaceChildren();
      const { cl, cd, stalled } = aeroCoeffs(wingDeg);
      const v = speedKmh / 3.6;
      const q = 0.5 * 1.225 * v * v * 1.4;
      const downN = q * cl;
      const dragN = q * cd;
      const ld = safeDiv(cl, cd, 0);

      ctx.shape(scene, "rect", { x: 18, y: 18, width: 604, height: 364, rx: 18, fill: "var(--car-svg-panel)", stroke: "var(--car-svg-panel-stroke)" });

      // Wing foil on left
      ctx.shape(scene, "rect", { x: 34, y: 36, width: 256, height: 328, rx: 14, fill: "var(--car-svg-panel-alt)", stroke: "var(--car-svg-panel-stroke)" });
      ctx.shape(scene, "text", { x: 162, y: 60, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800 }, `Wing AoA = ${wingDeg}°`);

      const wg = ctx.shape(scene, "g", { transform: `translate(162,154) rotate(${(-wingDeg).toFixed(1)})` });
      ctx.shape(wg, "path", { d: "M -65 -8 Q 0 18 65 -4 Q 0 -18 -65 -8 Z", fill: stalled ? "#be123c" : "#0369a1", stroke: "#ffffff", "stroke-width": 2 });
      drawArrow(ctx, scene, 162, 166, 162, 166 + clamp(downN / 55, 16, 110), "#047857", { width: 4.5 });
      drawArrow(ctx, scene, 174, 154, 174 + clamp(dragN / 22, 12, 95), 154, "#be123c", { width: 4 });
      callout(ctx, scene, 162, 336, stalled ? "WING STALLED! L/D Drops" : `L/D Ratio = ${ld.toFixed(2)}`, {
        fontSize: 12.5,
        stroke: stalled ? "#be123c" : "#047857",
      });

      // Right: Cl & Cd curves
      const map = StemEngines.common.axes(ctx, scene, { x: 334, y: 44, w: 264, h: 276 }, { x: [0, 28], y: [0, 2.6] }, { xLabel: "Wing α°", yLabel: "CL / CD" });
      const clPts = [], cdPts = [];
      for (let d = 0; d <= 28; d += 1) {
        const c = aeroCoeffs(d);
        clPts.push([map.toSvgX(d), map.toSvgY(c.cl)]);
        cdPts.push([map.toSvgX(d), map.toSvgY(c.cd)]);
      }
      ctx.shape(scene, "path", { d: pathFromPoints(clPts), fill: "none", stroke: "#047857", "stroke-width": 3 });
      ctx.shape(scene, "path", { d: pathFromPoints(cdPts), fill: "none", stroke: "#be123c", "stroke-width": 3, "stroke-dasharray": "6 4" });
      ctx.shape(scene, "circle", { cx: map.toSvgX(wingDeg), cy: map.toSvgY(cl), r: 6, fill: "#047857" });
      ctx.shape(scene, "circle", { cx: map.toSvgX(wingDeg), cy: map.toSvgY(cd), r: 5.5, fill: "#be123c" });

      moveHandle(wHandle, 224, 190 - wingDeg * 4);
      ctx.status(stalled ? "Stall! Flow separated behind wing — lower α below 21°!" : `${Math.round(downN)} N downforce · ${Math.round(dragN)} N drag · L/D = ${ld.toFixed(2)}`, stalled ? "warn" : "good");
      setReadout(ctx, [
        ["Downforce (200km/h)", `${Math.round(downN)} N`],
        ["Induced Drag", `${Math.round(dragN)} N`],
        ["Aero Efficiency L/D", ld.toFixed(2)],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Monza Low Drag (5°)", () => { wingDeg = 5; ctx.sfx.pop(); render(); }),
      ctx.btn("Balanced (13°)", () => { wingDeg = 13; ctx.sfx.chime(); render(); }, { primary: true }),
      ctx.btn("Max Grip (19°)", () => { wingDeg = 19; ctx.sfx.pop(); render(); }),
    ]);

    render();
  }

  const chapters = [
    {
      id: "brake-bleed",
      tier: "hs",
      icon: "🛑",
      title: "Brake Pads & Bleeding",
      prompt: "Swap the worn brake pad, push the piston back, and bleed air bubbles out!",
      speech: {
        en: "Remove the thin worn brake pad, push the piston back, fit the new pad, and bleed the trapped air bubbles.",
        fr: "Retire la plaquette usée, repousse le piston, pose la nouvelle plaquette et purge les bulles d'air.",
        zh: "拆下磨损的刹车片，推回刹车活塞，装入新刹车片，再按步骤排出油管里的气泡。",
        yue: "拆走磨蝕咗嘅迫力皮，推返個活塞入去，裝新迫力皮，再排走油管入面嘅氣泡。",
      },
      biggerIdea: {
        summary: "Liquids are incompressible (Pascal's Law), whereas trapped air bubbles compress like a sponge—causing a mushy pedal until bled out.",
        formula: "P = F / A   (Hydraulic pressure transmits equally)\nBleed cycle: Down → Open → Close → Release",
        note: "Closing the bleeder valve BEFORE releasing the pedal stops air from sucking back in.",
      },
      mount: (ctx) => mountBrakeBleed(wrapCtx(ctx)),
    },
    {
      id: "four-stroke-ice",
      tier: "hs",
      icon: "🔥",
      title: "4-Stroke ICE & Spark",
      prompt: "Spin the crankshaft through 720° and drag spark advance to hit MBT without knock!",
      speech: {
        en: "Rotate the crankshaft through intake, compression, power, and exhaust, and tune spark timing for peak torque.",
        fr: "Fais tourner le vilebrequin sur les quatre temps et règle l'avance à l'allumage sans cliquetis.",
        zh: "转动曲轴体验进气、压缩、做功和排气四冲程，并调整点火提前角以获得最大扭矩。",
        yue: "轉動曲軸睇吸氣、壓縮、做功同排氣四衝程，仲可以調較點火時間避免爆震。",
      },
      biggerIdea: {
        summary: "A 4-stroke engine completes one power impulse every 720° (2 crankshaft turns). Igniting slightly before Top Dead Center (MBT) lets peak combustion pressure land just after TDC.",
        formula: "θ_crank ∈ [0°, 720°)   ·   1 cycle = 2 crank revs = 1 cam rev\nToo early (>30° BTDC) → Auto-ignition Knock!",
        note: "Direct-injection and knock sensors pull back timing automatically when high-pressure auto-ignition is detected.",
      },
      mount: (ctx) => mountFourStrokeIce(wrapCtx(ctx)),
    },
    {
      id: "obd2-diagnostics",
      tier: "hs",
      icon: "📡",
      title: "OBD-II Fault Triage",
      prompt: "Plug in the OBD-II scanner, read the live code & waveform, and fix the faulty part!",
      speech: {
        en: "Plug in the OBD-II scanner to read the diagnostic trouble code and repair the faulty engine part.",
        fr: "Branche le lecteur OBD-II pour lire le code défaut et réparer la pièce défectueuse.",
        zh: "插上OBD-II诊断仪读取故障码和传感器波形，点击并修复损坏的发动机零件。",
        yue: "插上OBD-II診斷機讀取故障碼同波形，再維修壞咗嘅引擎零件。",
      },
      biggerIdea: {
        summary: "On-Board Diagnostics (OBD-II) monitors combustion misfires, fuel trims (STFT/LTFT), and catalyst oxygen storage to pinpoint faults without guesswork.",
        formula: "P0302 → Cyl #2 Misfire (Ignition/Spark)\nP0171 → Lean Mix (Unmetered Air / MAF)",
        note: "Long-Term Fuel Trim > +15% signals the ECU is adding extra fuel to compensate for a vacuum leak or dirty MAF.",
      },
      mount: (ctx) => mountObd2Diagnostics(wrapCtx(ctx)),
    },
    {
      id: "weight-transfer-braking",
      tier: "hs",
      icon: "⚖️",
      title: "Weight Transfer & Pitch",
      prompt: "Drag braking/launch accel ax and CG height h to watch axle load shift ΔN!",
      speech: {
        en: "Drag acceleration or braking force and center-of-gravity height to watch weight shift between front and rear tires.",
        fr: "Fais varier l'accélération et la hauteur du centre de gravité pour observer le transfert de charge.",
        zh: "拖动加减速度和重心高度，观察前后车轮垂直载荷的动态转移。",
        yue: "拉動加減速度同重心高度，睇吓前後車轆負重嘅轉移。",
      },
      biggerIdea: {
        summary: "Braking pitches load onto the front tires (giving them more grip to stop and turn!), while launching shifts load onto the rear tires.",
        formula: "ΔN = m · a_x · (h_CG / L)",
        note: "Lowering a race car's center of gravity h_CG reduces unwanted pitch and roll weight transfer.",
      },
      mount: (ctx) => mountWeightTransfer(wrapCtx(ctx)),
    },
    {
      id: "tire-slip-angle",
      tier: "hs",
      icon: "🏎️",
      title: "Tire Slip Angle & Grip",
      prompt: "Twist slip angle α and watch contact patch rubber deform before sliding past peak!",
      speech: {
        en: "Increase tire slip angle and watch the tread twist to build cornering force until it peaks.",
        fr: "Augmente l'angle de dérive du pneu pour voir la bande de roulement se déformer et saturer.",
        zh: "增大轮胎侧偏角，观察胎面橡胶扭曲产生侧向力并在达到峰值后下滑。",
        yue: "增大車胎側偏角，睇吓胎面橡膠扭曲產生轉彎力並喺見頂後滑移。",
      },
      biggerIdea: {
        summary: "A rolling rubber tire doesn't point quite where it travels—that small twist angle (slip angle α) stretches tread blocks sideways like tiny springs to push the car into a turn.",
        formula: "F_y ≈ C_α · α  (small α)  →  peaks near α ≈ 7–9°",
        note: "Stepping past peak slip angle actually gives LESS cornering grip and scrubs speed!",
      },
      mount: (ctx) => mountTireSlipAngle(wrapCtx(ctx)),
    },
    {
      id: "suspension-spring-damper",
      tier: "hs",
      icon: "📈",
      title: "Spring-Damper Damping ζ",
      prompt: "Tune damping ratio ζ from 0.15 to 1.4 and compare bounce overshoot over a step bump!",
      speech: {
        en: "Slide damping ratio zeta to see how shock absorbers tame bouncing without making the ride harsh.",
        fr: "Ajuste le taux d'amortissement zêta pour supprimer les rebonds sans durcir excessivement la suspension.",
        zh: "调节阻尼比ζ，观察减振器如何抑制车身过坎后的多余弹跳与超调。",
        yue: "調較阻尼比ζ，睇吓避震器點樣消除車身過壆後嘅多餘彈跳。",
      },
      biggerIdea: {
        summary: "Damping ratio ζ compares shock resistance c against spring bounce 2√(mk). Street cars aim near ζ ≈ 0.3–0.5 for comfort, while sport suspensions tune near ζ ≈ 0.7.",
        formula: "m z̈ + c ż + k z = 0,   ζ = c / (2√(m k))",
        note: "Critical damping (ζ = 1) returns to rest fastest without any overshoot bounce.",
      },
      mount: (ctx) => mountSpringDamper(wrapCtx(ctx)),
    },
    {
      id: "ev-motor-torque-rpm",
      tier: "hs",
      icon: "⚡",
      title: "EV Motor Torque vs RPM",
      prompt: "Scrub motor RPM across constant-torque boost and field-weakening constant power!",
      speech: {
        en: "Drag motor RPM from launch to highway speed to see instant max torque meet the constant-power ceiling.",
        fr: "Explore la courbe couple-régime d'un moteur électrique du décollage à la vitesse d'autoroute.",
        zh: "从低速起步滑动电机转速到高速巡航，观察恒扭矩区与恒功率弱磁区的切换。",
        yue: "由低速起步拉動摩打轉速去高速巡航，睇吓恆扭力區同恆功率區嘅切換。",
      },
      biggerIdea: {
        summary: "Electric motors deliver 100% peak torque from 0 RPM! Above base speed, back-EMF hits battery voltage so field-weakening trades torque inversely with speed at constant power.",
        formula: "τ(ω) = min(τ_max, P_max / ω),   ω_base = P_max / τ_max",
        note: "Because torque is flat from zero RPM, most EVs accelerate smoothly with a single-speed reduction gear.",
      },
      mount: (ctx) => mountEvMotorTorqueRpm(wrapCtx(ctx)),
    },
    {
      id: "regen-braking-efficiency",
      tier: "hs",
      icon: "♻️",
      title: "Regen vs Friction Blending",
      prompt: "Drag braking g-demand and battery SoC to blend regenerative and hydraulic braking!",
      speech: {
        en: "Drag braking strength and battery state of charge to see how an EV blends electric regeneration with disc brakes.",
        fr: "Fais varier la force de freinage et le niveau de batterie pour voir le dosage entre régénération et disques.",
        zh: "调节制动减速度和电池电量，观察电制动回收与机械摩擦刹车的无缝融合。",
        yue: "調較迫力力度同電池電量，睇吓動能回收同傳統煞車碟嘅配合。",
      },
      biggerIdea: {
        summary: "Gentle stops run the drive motor backward as a generator, recharging the battery; emergency stops and 100%-full batteries blend in hydraulic disc brakes seamlessly.",
        formula: "F_total = F_regen(SoC, T) + F_hydraulic",
        note: "In city driving, regenerative braking can recover 20–30% of propulsion energy and make brake pads last over 150,000 km.",
      },
      mount: (ctx) => mountRegenEfficiency(wrapCtx(ctx)),
    },
    {
      id: "aero-downforce-ld",
      tier: "hs",
      icon: "🪽",
      title: "Downforce vs Drag L/D",
      prompt: "Tilt rear wing angle α to trade aerodynamic cornering grip against drag penalty!",
      speech: {
        en: "Tilt the race car's rear wing steeper to gain downforce until airflow stalls past twenty-one degrees.",
        fr: "Incline l'aileron arrière pour gagner de l'appui aérodynamique jusqu'au décrochage.",
        zh: "调整赛车尾翼攻角，在获得下压力的同时避免攻角过大导致气流失速。",
        yue: "調較賽車尾翼角度，喺增加下壓力同時避免角度過大引發氣流失速。",
      },
      biggerIdea: {
        summary: "An inverted airplane wing pushes tires harder into the asphalt without adding heavy mass—allowing cornering speeds above 3g—until excessive angle stalls the wing.",
        formula: "F_down = ½ ρ C_L A v²,   L/D = C_L / C_D",
        note: "High-speed tracks like Monza run slim low-drag wings, while Monaco runs steep high-downforce wings.",
      },
      mount: (ctx) => mountAeroDownforce(wrapCtx(ctx)),
    },
  ];

  S.registerUnit("cars", "u3-automotive-systems", chapters);
})();
