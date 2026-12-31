/* Robotics Lab (12 chapters, 3–6 through PhD) mounted inside Robot Workshop via StemStudio. */
window.RoboticsLab = (() => {
  const S = window.StemStudio;

  function playWin(ctx) {
    if (ctx.sfx?.win) ctx.sfx.win();
    else ctx.sfx?.pop?.();
  }

  function wrapCtx(ctx) {
    const origShape = ctx.shape;
    ctx.shape = (parent, tag, attrs, text) =>
      origShape(
        parent,
        tag,
        tag === "text" ? { fill: "#0f172a", ...(attrs || {}) } : attrs,
        text,
      );
    return ctx;
  }

  function setReadout(ctx, rows) {
    ctx.readout.replaceChildren(
      ...rows.map(([label, val]) =>
        ctx.E("div", { class: "stem-readout-row" }, [
          ctx.E("span", { class: "stem-readout-label", text: label }),
          ctx.E("span", { class: "stem-readout-val", text: val }),
        ]),
      ),
    );
  }

  function clamp(v, lo, hi) {
    return Math.max(lo, Math.min(hi, v));
  }

  function normAngle(a) {
    while (a > Math.PI) a -= Math.PI * 2;
    while (a < -Math.PI) a += Math.PI * 2;
    return a;
  }

  // 1. 3-6: Sense-Think-Act Loop
  function mountSenseThinkAct(ctx) {
    const svg = ctx.svg("Sense Think Act whisker robot arena", "0 0 640 400");
    ctx.stage.append(svg);

    let bot = { x: 180, y: 225, theta: 0 };
    let blocks = [
      { x: 365, y: 215, color: "#ef4444", label: "Box 1" },
      { x: 470, y: 125, color: "#f59e0b", label: "Box 2" },
    ];
    let rule = "right"; // "right" | "left" | "stop"
    let paused = false;
    let phase = "SENSE"; // "SENSE" | "THINK" | "ACT"
    let bumpTimer = 0;

    ctx.shape(svg, "rect", { x: 10, y: 10, width: 620, height: 380, rx: 22, fill: "#f0fdf4", stroke: "#16a34a", "stroke-width": 2 });
    const arenaLayer = ctx.shape(svg, "g", {});
    const cycleLayer = ctx.shape(svg, "g", {});

    // Draggable obstacle handles
    const boxHandles = blocks.map((blk, idx) =>
      ctx.handle(svg, blk.x, blk.y, {
        color: blk.color,
        r: 18,
        label: "🧱",
        pulse: idx === 0,
        onDrag: (x, y) => {
          blk.x = clamp(x, 60, 580);
          blk.y = clamp(y, 95, 345);
          render();
        },
      }),
    );

    function syncHandles() {
      blocks.forEach((blk, idx) => {
        const h = boxHandles[idx];
        h.querySelectorAll("circle").forEach((c) => {
          c.setAttribute("cx", blk.x);
          c.setAttribute("cy", blk.y);
        });
        h.querySelector("text")?.setAttribute("x", blk.x);
        h.querySelector("text")?.setAttribute("y", blk.y + 5);
      });
    }

    function render() {
      syncHandles();
      cycleLayer.replaceChildren();
      const stages = [
        { id: "SENSE", icon: "👁️", title: "1. SENSE", x: 115, desc: bumpTimer > 0 ? "Whisker Hit!" : "Path Clear" },
        { id: "THINK", icon: "🧠", title: "2. THINK", x: 320, desc: bumpTimer > 0 ? `Rule: ${rule}` : "Keep Going" },
        { id: "ACT", icon: "⚙️", title: "3. ACT", x: 525, desc: bumpTimer > 0 && rule === "stop" ? "Motors Off" : bumpTimer > 0 ? "Turn Away" : "Roll Forward" },
      ];
      stages.forEach((st, idx) => {
        const active = phase === st.id;
        ctx.shape(cycleLayer, "rect", {
          x: st.x - 86,
          y: 20,
          width: 172,
          height: 54,
          rx: 14,
          fill: active ? "#fef3c7" : "#ffffff",
          stroke: active ? "#d97706" : "#cbd5e1",
          "stroke-width": active ? 3 : 2,
        });
        ctx.shape(cycleLayer, "text", { x: st.x, y: 42, "text-anchor": "middle", "font-size": 13, "font-weight": 800, text: `${st.icon} ${st.title}` });
        ctx.shape(cycleLayer, "text", { x: st.x, y: 61, "text-anchor": "middle", "font-size": 11.5, "font-weight": 700, fill: "#475569", text: st.desc });
        if (idx < 2) {
          ctx.shape(cycleLayer, "text", { x: st.x + 102, y: 52, "text-anchor": "middle", "font-size": 18, "font-weight": 900, text: "→" });
        }
      });

      arenaLayer.replaceChildren();
      // Robot body & whiskers
      const cos = Math.cos(bot.theta), sin = Math.sin(bot.theta);
      const wx = bot.x + cos * 30, wy = bot.y + sin * 30;
      const hit = bumpTimer > 0;
      ctx.shape(arenaLayer, "line", { x1: bot.x + cos * 16, y1: bot.y + sin * 16, x2: wx + sin * 12, y2: wy - cos * 12, stroke: hit ? "#dc2626" : "#0284c7", "stroke-width": 4, "stroke-linecap": "round" });
      ctx.shape(arenaLayer, "line", { x1: bot.x + cos * 16, y1: bot.y + sin * 16, x2: wx - sin * 12, y2: wy + cos * 12, stroke: hit ? "#dc2626" : "#0284c7", "stroke-width": 4, "stroke-linecap": "round" });
      ctx.shape(arenaLayer, "circle", { cx: bot.x, cy: bot.y, r: 22, fill: hit ? "#fca5a5" : "#fde047", stroke: "#0f172a", "stroke-width": 3 });
      ctx.shape(arenaLayer, "circle", { cx: bot.x + cos * 10, cy: bot.y + sin * 10, r: 5, fill: "#0f172a" });

      setReadout(ctx, [
        ["Cycle Stage", phase],
        ["Whisker Sensor", hit ? "TOUCHED! 🧱" : "Clear"],
        ["Rule", rule === "right" ? "Bounce Right" : rule === "left" ? "Bounce Left" : "Stop & Beep"],
      ]);
    }

    const timer = setInterval(() => {
      if (paused) return;
      const wx = bot.x + Math.cos(bot.theta) * 32;
      const wy = bot.y + Math.sin(bot.theta) * 32;
      const wallHit = wx < 36 || wx > 604 || wy < 96 || wy > 368;
      const boxHit = blocks.some((b) => Math.hypot(wx - b.x, wy - b.y) < 34);

      if (wallHit || boxHit) {
        bumpTimer = 6;
        phase = "THINK";
        if (rule === "right") {
          bot.x -= Math.cos(bot.theta) * 10;
          bot.y -= Math.sin(bot.theta) * 10;
          bot.theta += 0.95;
        } else if (rule === "left") {
          bot.x -= Math.cos(bot.theta) * 10;
          bot.y -= Math.sin(bot.theta) * 10;
          bot.theta -= 0.95;
        }
        ctx.sfx.pop();
      } else {
        if (bumpTimer > 0) {
          bumpTimer--;
          phase = "ACT";
        } else {
          phase = Math.floor(Date.now() / 450) % 2 === 0 ? "SENSE" : "ACT";
        }
        if (!(rule === "stop" && bumpTimer > 0)) {
          bot.x = clamp(bot.x + Math.cos(bot.theta) * 5.2, 42, 598);
          bot.y = clamp(bot.y + Math.sin(bot.theta) * 5.2, 102, 360);
        }
      }
      render();
    }, 60);
    ctx.onCleanup(() => clearInterval(timer));

    ctx.controls.append(
      ctx.chipGroup(
        [
          ["right", "↪ Bounce Right"],
          ["left", "↩ Bounce Left"],
          ["stop", "■ Stop on Bump"],
        ],
        rule,
        (v) => {
          rule = v;
          bumpTimer = 0;
        },
      ),
      ctx.btn("⏯ Pause / Run", () => {
        paused = !paused;
        ctx.sfx.pop();
      }),
      ctx.btn("↺ Center Bot", () => {
        bot = { x: 180, y: 225, theta: 0 };
        bumpTimer = 0;
        ctx.sfx.pop();
        render();
      }),
    );
    render();
  }

  // 2. 3-6: Line Following Robot
  function mountLineFollower(ctx) {
    const svg = ctx.svg("Line following dual IR sensor robot mat", "0 0 640 400");
    ctx.stage.append(svg);

    function makeTrack(kind) {
      const pts = [];
      for (let i = 0; i < 64; i++) {
        const t = (i / 64) * Math.PI * 2;
        if (kind === "oval") {
          pts.push({ x: 320 + Math.cos(t) * 215, y: 205 + Math.sin(t) * 125 });
        } else if (kind === "clover") {
          const r = 135 + 45 * Math.cos(3 * t);
          pts.push({ x: 320 + Math.cos(t) * r * 1.35, y: 205 + Math.sin(t) * r * 0.95 });
        } else {
          pts.push({ x: 320 + Math.sin(t) * 215, y: 205 + Math.sin(2 * t) * 110 });
        }
      }
      return pts;
    }

    let trackKind = "oval";
    let trackPts = makeTrack("oval");
    let customStrokes = [];
    let bot = { x: 320, y: 80, theta: 0 };
    let vL = 1, vR = 1;
    let sensorL = false, sensorR = false;
    let paintMode = false;

    ctx.shape(svg, "rect", { x: 10, y: 10, width: 620, height: 380, rx: 22, fill: "#ffffff", stroke: "#0284c7", "stroke-width": 2.5 });
    const trackLayer = ctx.shape(svg, "g", {});
    const botLayer = ctx.shape(svg, "g", {});

    // Allow painting custom black track segments on the white mat
    let painting = false;
    const paintTarget = ctx.shape(svg, "rect", { x: 14, y: 14, width: 612, height: 372, fill: "transparent" });
    ctx.drag(paintTarget, {
      onStart: (x, y) => {
        if (!paintMode) return;
        painting = true;
        customStrokes.push({ x, y });
        renderTrack();
      },
      onMove: (x, y) => {
        if (!paintMode || !painting) return;
        const last = customStrokes.at(-1);
        if (!last || Math.hypot(x - last.x, y - last.y) > 10) {
          customStrokes.push({ x: clamp(x, 30, 610), y: clamp(y, 30, 370) });
          renderTrack();
        }
      },
      onEnd: () => {
        painting = false;
      },
    });

    function onLine(px, py) {
      const pts = customStrokes.length > 8 ? customStrokes : trackPts;
      for (let i = 0; i < pts.length; i++) {
        if (Math.hypot(px - pts[i].x, py - pts[i].y) < 16) return true;
      }
      return false;
    }

    function renderTrack() {
      trackLayer.replaceChildren();
      if (customStrokes.length > 2) {
        const d = customStrokes.map((p, i) => `${i === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(" ");
        ctx.shape(trackLayer, "path", { d, fill: "none", stroke: "#0f172a", "stroke-width": 22, "stroke-linecap": "round", "stroke-linejoin": "round" });
      } else {
        const d = trackPts.map((p, i) => `${i === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(" ") + " Z";
        ctx.shape(trackLayer, "path", { d, fill: "none", stroke: "#0f172a", "stroke-width": 22, "stroke-linejoin": "round" });
      }
    }

    function renderBot() {
      botLayer.replaceChildren();
      const cos = Math.cos(bot.theta), sin = Math.sin(bot.theta);
      const sLx = bot.x + cos * 20 - sin * 14, sLy = bot.y + sin * 20 + cos * 14;
      const sRx = bot.x + cos * 20 + sin * 14, sRy = bot.y + sin * 20 - cos * 14;

      ctx.shape(botLayer, "circle", { cx: bot.x, cy: bot.y, r: 20, fill: "#38bdf8", stroke: "#0f172a", "stroke-width": 3 });
      ctx.shape(botLayer, "circle", { cx: sLx, cy: sLy, r: 6, fill: sensorL ? "#ef4444" : "#22c55e", stroke: "#ffffff", "stroke-width": 1.5 });
      ctx.shape(botLayer, "circle", { cx: sRx, cy: sRy, r: 6, fill: sensorR ? "#ef4444" : "#22c55e", stroke: "#ffffff", "stroke-width": 1.5 });

      setReadout(ctx, [
        ["Left IR Sensor", sensorL ? "BLACK (Steer Left)" : "WHITE"],
        ["Right IR Sensor", sensorR ? "BLACK (Steer Right)" : "WHITE"],
        ["Wheel Speeds", `L ${vL.toFixed(1)} · R ${vR.toFixed(1)}`],
      ]);
    }

    const timer = setInterval(() => {
      const cos = Math.cos(bot.theta), sin = Math.sin(bot.theta);
      const sLx = bot.x + cos * 20 - sin * 14, sLy = bot.y + sin * 20 + cos * 14;
      const sRx = bot.x + cos * 20 + sin * 14, sRy = bot.y + sin * 20 - cos * 14;
      sensorL = onLine(sLx, sLy);
      sensorR = onLine(sRx, sRy);

      if (sensorL && !sensorR) {
        vL = 0.25;
        vR = 1.25;
        bot.theta += 0.11;
      } else if (sensorR && !sensorL) {
        vL = 1.25;
        vR = 0.25;
        bot.theta -= 0.11;
      } else {
        vL = 1.0;
        vR = 1.0;
      }
      bot.x = clamp(bot.x + Math.cos(bot.theta) * 3.8, 28, 612);
      bot.y = clamp(bot.y + Math.sin(bot.theta) * 3.8, 28, 372);
      renderBot();
    }, 45);
    ctx.onCleanup(() => clearInterval(timer));

    ctx.controls.append(
      ctx.chipGroup(
        [
          ["oval", "⭕ Oval Track"],
          ["clover", "🍀 Clover"],
          ["fig8", "∞ Figure-8"],
        ],
        trackKind,
        (v) => {
          trackKind = v;
          customStrokes = [];
          paintMode = false;
          trackPts = makeTrack(v);
          bot = { x: trackPts[0].x, y: trackPts[0].y, theta: Math.PI / 2 };
          renderTrack();
        },
      ),
      ctx.btn("✏️ Draw Custom Line", () => {
        paintMode = !paintMode;
        if (paintMode) {
          customStrokes = [];
          ctx.status("Drag on the white mat to paint a black track!");
        }
        ctx.sfx.pop();
        renderTrack();
      }),
      ctx.btn("↺ Place Bot on Track", () => {
        const pts = customStrokes.length > 2 ? customStrokes : trackPts;
        bot = { x: pts[0].x, y: pts[0].y, theta: 0 };
        ctx.sfx.pop();
      }),
    );
    renderTrack();
    renderBot();
  }

  // 3. 7-12: Ultrasonic Obstacle Avoidance
  function mountUltrasonicAvoid(ctx) {
    const svg = ctx.svg("Ultrasonic cone obstacle avoidance arena", "0 0 640 400");
    ctx.stage.append(svg);

    let bot = { x: 85, y: 200, theta: 0 };
    const goal = { x: 560, y: 200 };
    const crates = [
      { x: 245, y: 200, r: 28 },
      { x: 375, y: 125, r: 28 },
      { x: 400, y: 275, r: 28 },
    ];
    let won = false;

    ctx.shape(svg, "rect", { x: 10, y: 10, width: 620, height: 380, rx: 22, fill: "#ecfeff", stroke: "#0891b2", "stroke-width": 2 });
    const arenaLayer = ctx.shape(svg, "g", {});

    const crateHandles = crates.map((cr, idx) =>
      ctx.handle(svg, cr.x, cr.y, {
        color: "#b45309",
        r: 22,
        label: "📦",
        pulse: idx === 0,
        onDrag: (x, y) => {
          cr.x = clamp(x, 120, 510);
          cr.y = clamp(y, 50, 350);
          render();
        },
      }),
    );

    function castRay(ang, maxDist = 180) {
      for (let d = 12; d <= maxDist; d += 4) {
        const px = bot.x + Math.cos(ang) * d;
        const py = bot.y + Math.sin(ang) * d;
        if (px < 18 || px > 622 || py < 18 || py > 382) return d;
        for (const cr of crates) {
          if (Math.hypot(px - cr.x, py - cr.y) <= cr.r) return d;
        }
      }
      return maxDist;
    }

    function render() {
      crates.forEach((cr, i) => {
        const h = crateHandles[i];
        h.querySelectorAll("circle").forEach((c) => {
          c.setAttribute("cx", cr.x);
          c.setAttribute("cy", cr.y);
        });
        h.querySelector("text")?.setAttribute("x", cr.x);
        h.querySelector("text")?.setAttribute("y", cr.y + 6);
      });

      const dL = castRay(bot.theta - 0.52);
      const dC = castRay(bot.theta);
      const dR = castRay(bot.theta + 0.52);

      arenaLayer.replaceChildren();
      ctx.shape(arenaLayer, "text", { x: goal.x, y: goal.y + 10, "text-anchor": "middle", "font-size": 34, text: "🏁" });

      [
        [-0.52, dL],
        [0, dC],
        [0.52, dR],
      ].forEach(([off, dist]) => {
        const a = bot.theta + off;
        const ex = bot.x + Math.cos(a) * dist;
        const ey = bot.y + Math.sin(a) * dist;
        ctx.shape(arenaLayer, "line", {
          x1: bot.x,
          y1: bot.y,
          x2: ex,
          y2: ey,
          stroke: dist < 85 ? "#ef4444" : "#0ea5e9",
          "stroke-width": 3,
          "stroke-dasharray": "6 4",
        });
        ctx.shape(arenaLayer, "circle", { cx: ex, cy: ey, r: 5, fill: dist < 85 ? "#ef4444" : "#0284c7" });
      });

      ctx.shape(arenaLayer, "circle", { cx: bot.x, cy: bot.y, r: 20, fill: "#22c55e", stroke: "#0f172a", "stroke-width": 3 });
      ctx.shape(arenaLayer, "circle", { cx: bot.x + Math.cos(bot.theta) * 10, cy: bot.y + Math.sin(bot.theta) * 10, r: 5, fill: "#ffffff" });

      setReadout(ctx, [
        ["Left Echo", `${Math.round(dL)} cm`],
        ["Center Echo", `${Math.round(dC)} cm`],
        ["Right Echo", `${Math.round(dR)} cm`],
        ["Goal Status", won ? "Reached 🏁 ✅" : "Navigating…"],
      ]);
    }

    const timer = setInterval(() => {
      if (won) return;
      const dL = castRay(bot.theta - 0.52);
      const dC = castRay(bot.theta);
      const dR = castRay(bot.theta + 0.52);
      const toGoal = Math.atan2(goal.y - bot.y, goal.x - bot.x);
      let turn = normAngle(toGoal - bot.theta) * 0.08;

      if (dC < 95 || dL < 70 || dR < 70) {
        turn = dL > dR ? -0.14 : 0.14;
      }
      bot.theta += turn;
      bot.x = clamp(bot.x + Math.cos(bot.theta) * 3.6, 30, 610);
      bot.y = clamp(bot.y + Math.sin(bot.theta) * 3.6, 30, 370);
      if (Math.hypot(bot.x - goal.x, bot.y - goal.y) < 30) {
        won = true;
        playWin(ctx);
        ctx.status("Ultrasonic bot avoided all crates and reached the goal!", "good");
      }
      render();
    }, 50);
    ctx.onCleanup(() => clearInterval(timer));

    ctx.controls.append(
      ctx.btn("↺ Restart Run", () => {
        bot = { x: 85, y: 200, theta: 0 };
        won = false;
        ctx.sfx.pop();
        render();
      }, { primary: true }),
    );
    render();
  }

  // 4. 7-12: Differential Drive & Odometry
  function mountDiffDrive(ctx) {
    const svg = ctx.svg("Differential drive ICC and odometry simulator", "0 0 640 400");
    ctx.stage.append(svg);

    let vL = 40;
    let vR = 70;
    let slipOn = false;
    const L = 40; // wheelbase px
    let truePose = { x: 250, y: 230, theta: -0.4 };
    let odomPose = { x: 250, y: 230, theta: -0.4 };
    let trailTrue = [];
    let trailOdom = [];

    ctx.shape(svg, "rect", { x: 10, y: 10, width: 620, height: 380, rx: 22, fill: "#f8fafc", stroke: "#4f46e5", "stroke-width": 2 });
    const simLayer = ctx.shape(svg, "g", {});

    // Two draggable vertical wheel speed sliders inside left edge of SVG
    const yFromSpeed = (v) => 200 - v * 1.3; // -100..100 -> 330..70
    const speedFromY = (y) => Math.round(clamp((200 - y) / 1.3, -100, 100));

    const handleL = ctx.handle(svg, 56, yFromSpeed(vL), {
      color: "#0284c7",
      r: 13,
      label: "L",
      pulse: true,
      onDrag: (_x, y) => {
        vL = speedFromY(y);
        render();
      },
    });
    const handleR = ctx.handle(svg, 110, yFromSpeed(vR), {
      color: "#7c3aed",
      r: 13,
      label: "R",
      onDrag: (_x, y) => {
        vR = speedFromY(y);
        render();
      },
    });

    function syncSliders() {
      [
        [handleL, 56, vL],
        [handleR, 110, vR],
      ].forEach(([h, x, val]) => {
        const y = yFromSpeed(val);
        h.querySelectorAll("circle").forEach((c) => {
          c.setAttribute("cx", x);
          c.setAttribute("cy", y);
        });
        h.querySelector("text")?.setAttribute("x", x);
        h.querySelector("text")?.setAttribute("y", y + 5);
      });
    }

    function render() {
      syncSliders();
      simLayer.replaceChildren();

      // Throttle tracks
      ctx.shape(simLayer, "line", { x1: 56, y1: 68, x2: 56, y2: 332, stroke: "#cbd5e1", "stroke-width": 6, "stroke-linecap": "round" });
      ctx.shape(simLayer, "line", { x1: 110, y1: 68, x2: 110, y2: 332, stroke: "#cbd5e1", "stroke-width": 6, "stroke-linecap": "round" });
      ctx.shape(simLayer, "text", { x: 56, y: 360, "text-anchor": "middle", "font-size": 12, "font-weight": 800, text: `vL:${vL}` });
      ctx.shape(simLayer, "text", { x: 110, y: 360, "text-anchor": "middle", "font-size": 12, "font-weight": 800, text: `vR:${vR}` });

      // Trails
      if (trailTrue.length > 1) {
        ctx.shape(simLayer, "path", {
          d: trailTrue.map((p, i) => `${i === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(" "),
          fill: "none",
          stroke: "#16a34a",
          "stroke-width": 3,
        });
      }
      if (slipOn && trailOdom.length > 1) {
        ctx.shape(simLayer, "path", {
          d: trailOdom.map((p, i) => `${i === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(" "),
          fill: "none",
          stroke: "#ef4444",
          "stroke-width": 2.5,
          "stroke-dasharray": "5 4",
        });
      }

      // ICC visualization
      const diff = vR - vL;
      const sum = vR + vL;
      const R = Math.abs(diff) > 1 ? (L / 2) * (sum / diff) : Infinity;
      if (Number.isFinite(R) && Math.abs(R) < 420) {
        const iccX = truePose.x - Math.sin(truePose.theta) * R;
        const iccY = truePose.y + Math.cos(truePose.theta) * R;
        if (iccX > 140 && iccX < 620 && iccY > 20 && iccY < 380) {
          ctx.shape(simLayer, "line", { x1: truePose.x, y1: truePose.y, x2: iccX, y2: iccY, stroke: "#f59e0b", "stroke-width": 2, "stroke-dasharray": "4 3" });
          ctx.shape(simLayer, "circle", { cx: iccX, cy: iccY, r: 6, fill: "#f59e0b" });
          ctx.shape(simLayer, "text", { x: iccX + 10, y: iccY + 4, "font-size": 12, "font-weight": 800, fill: "#b45309", text: "ICC" });
        }
      }

      if (slipOn) {
        ctx.shape(simLayer, "circle", { cx: odomPose.x, cy: odomPose.y, r: 14, fill: "none", stroke: "#ef4444", "stroke-width": 2.5, "stroke-dasharray": "4 3" });
      }
      ctx.shape(simLayer, "circle", { cx: truePose.x, cy: truePose.y, r: 16, fill: "#4f46e5", stroke: "#ffffff", "stroke-width": 3 });
      ctx.shape(simLayer, "line", {
        x1: truePose.x,
        y1: truePose.y,
        x2: truePose.x + Math.cos(truePose.theta) * 20,
        y2: truePose.y + Math.sin(truePose.theta) * 20,
        stroke: "#fde047",
        "stroke-width": 3.5,
      });

      const omega = (vR - vL) / L;
      setReadout(ctx, [
        ["Wheel Speeds", `vL=${vL}, vR=${vR}`],
        ["Turn Radius R", Number.isFinite(R) ? `${R.toFixed(1)} px` : "∞ (Straight)"],
        ["Angular Rate ω", `${omega.toFixed(2)} rad/s`],
        ["Wheel Slip", slipOn ? "Active (Odom Drift!)" : "Ideal Grip"],
      ]);
    }

    const timer = setInterval(() => {
      const dt = 0.05;
      const vOdom = (vL + vR) * 0.5;
      const wOdom = (vR - vL) / L;
      odomPose.theta += wOdom * dt * 1.4;
      odomPose.x = clamp(odomPose.x + Math.cos(odomPose.theta) * vOdom * dt, 155, 610);
      odomPose.y = clamp(odomPose.y + Math.sin(odomPose.theta) * vOdom * dt, 30, 370);

      const slipFactorL = slipOn ? 0.84 : 1.0;
      const slipFactorR = slipOn ? 1.05 : 1.0;
      const vTrue = (vL * slipFactorL + vR * slipFactorR) * 0.5;
      const wTrue = (vR * slipFactorR - vL * slipFactorL) / L;
      truePose.theta += wTrue * dt * 1.4;
      truePose.x = clamp(truePose.x + Math.cos(truePose.theta) * vTrue * dt, 155, 610);
      truePose.y = clamp(truePose.y + Math.sin(truePose.theta) * vTrue * dt, 30, 370);

      trailTrue.push({ x: truePose.x, y: truePose.y });
      trailOdom.push({ x: odomPose.x, y: odomPose.y });
      if (trailTrue.length > 90) trailTrue.shift();
      if (trailOdom.length > 90) trailOdom.shift();
      render();
    }, 50);
    ctx.onCleanup(() => clearInterval(timer));

    ctx.controls.append(
      ctx.btn("⚙️ Toggle Wheel Slip", () => {
        slipOn = !slipOn;
        ctx.sfx.pop();
        render();
      }),
      ctx.btn("🔄 Spin in Place", () => {
        vL = -50;
        vR = 50;
        ctx.sfx.pop();
        render();
      }),
      ctx.btn("↺ Reset Pose", () => {
        truePose = { x: 320, y: 215, theta: -0.4 };
        odomPose = { x: 320, y: 215, theta: -0.4 };
        trailTrue = [];
        trailOdom = [];
        vL = 40;
        vR = 70;
        ctx.sfx.pop();
        render();
      }),
    );
    render();
  }

  // 5. HS: PID Wall Following & Inverted Pendulum
  function mountPIDRobot(ctx) {
    const svg = ctx.svg("PID wall following and pendulum balance plot", "0 0 640 400");
    ctx.stage.append(svg);

    let mode = "wall"; // "wall" | "pendulum"
    let kp = 0.55, ki = 0.04, kd = 0.35;

    ctx.shape(svg, "rect", { x: 10, y: 10, width: 620, height: 380, rx: 22, fill: "#fefce8", stroke: "#ca8a04", "stroke-width": 2 });
    const simLayer = ctx.shape(svg, "g", {});

    function runSimulation() {
      const pts = [];
      let y = mode === "wall" ? 75 : 18; // initial error
      let vy = 0;
      let integral = 0;
      let prevErr = y;
      let maxOvershoot = 0;
      for (let t = 0; t <= 120; t++) {
        const target = mode === "wall" ? Math.sin(t * 0.14) * 26 : 0;
        const err = target - y;
        integral = clamp(integral + err * 0.15, -60, 60);
        const deriv = (err - prevErr) / 0.15;
        prevErr = err;
        const u = kp * err + ki * integral + kd * deriv;
        if (mode === "wall") {
          vy = vy * 0.85 + u * 0.25;
          y += vy * 0.25;
        } else {
          // Inverted pendulum linearized: theta'' = g/l * theta - u
          vy += (0.28 * y + u * 0.45) * 0.18;
          vy *= 0.96;
          y = clamp(y + vy * 0.25, -45, 45);
        }
        maxOvershoot = Math.max(maxOvershoot, Math.abs(err));
        pts.push({ t, target, y, err });
      }
      return { pts, maxOvershoot, finalErr: Math.abs(pts.at(-1).err) };
    }

    function render() {
      const sim = runSimulation();
      simLayer.replaceChildren();
      ctx.shape(simLayer, "text", {
        x: 320,
        y: 38,
        "text-anchor": "middle",
        "font-size": 16,
        "font-weight": 800,
        text: `${mode === "wall" ? "🧱 Wavy Wall Following" : "⚖️ Inverted Pendulum"} · Kp=${kp.toFixed(2)} Ki=${ki.toFixed(2)} Kd=${kd.toFixed(2)}`,
      });

      // Target vs Actual response plot
      const x0 = 55, y0 = 65, w = 540, h = 230;
      ctx.shape(simLayer, "rect", { x: x0, y: y0, width: w, height: h, rx: 14, fill: "#ffffff", stroke: "#cbd5e1", "stroke-width": 2 });
      const midY = y0 + h / 2;
      ctx.shape(simLayer, "line", { x1: x0, y1: midY, x2: x0 + w, y2: midY, stroke: "#e2e8f0", "stroke-width": 1.5 });

      const targetPath = sim.pts
        .map((p, i) => `${i === 0 ? "M" : "L"} ${(x0 + (i / 120) * w).toFixed(1)} ${(midY - p.target * 1.6).toFixed(1)}`)
        .join(" ");
      const actualPath = sim.pts
        .map((p, i) => `${i === 0 ? "M" : "L"} ${(x0 + (i / 120) * w).toFixed(1)} ${(midY - p.y * 1.6).toFixed(1)}`)
        .join(" ");

      ctx.shape(simLayer, "path", { d: targetPath, fill: "none", stroke: "#94a3b8", "stroke-width": 3, "stroke-dasharray": "6 4" });
      ctx.shape(simLayer, "path", { d: actualPath, fill: "none", stroke: sim.finalErr < 8 ? "#16a34a" : "#dc2626", "stroke-width": 4 });

      // Mini robot / pendulum preview at bottom
      const last = sim.pts.at(-1);
      ctx.shape(simLayer, "rect", { x: 250, y: 318, width: 140, height: 52, rx: 12, fill: "#e0f2fe", stroke: "#0284c7", "stroke-width": 2 });
      if (mode === "pendulum") {
        const ang = clamp(last.y * 0.025, -0.8, 0.8);
        ctx.shape(simLayer, "line", { x1: 320, y1: 356, x2: 320 + Math.sin(ang) * 44, y2: 356 - Math.cos(ang) * 44, stroke: "#dc2626", "stroke-width": 6, "stroke-linecap": "round" });
        ctx.shape(simLayer, "circle", { cx: 320, cy: 356, r: 8, fill: "#0f172a" });
      } else {
        ctx.shape(simLayer, "circle", { cx: 320, cy: 344 + clamp(last.err * 0.25, -14, 14), r: 14, fill: "#0d7a5f" });
        ctx.shape(simLayer, "text", { x: 320, y: 349, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "#ffffff", text: "🤖" });
      }

      setReadout(ctx, [
        ["Gains (P / I / D)", `${kp.toFixed(2)} / ${ki.toFixed(2)} / ${kd.toFixed(2)}`],
        ["Peak Error", `${sim.maxOvershoot.toFixed(1)}`],
        ["Steady Error", `${sim.finalErr.toFixed(1)} ${sim.finalErr < 8 ? "✅" : "⚠️"}`],
      ]);
    }

    ctx.controls.append(
      ctx.chipGroup(
        [
          ["wall", "🧱 Wall Corridor"],
          ["pendulum", "⚖️ Pendulum"],
        ],
        mode,
        (v) => {
          mode = v;
          render();
        },
      ),
      ctx.btn("P-Only (Oscillate)", () => {
        kp = 1.25; ki = 0; kd = 0;
        ctx.sfx.pop();
        render();
      }),
      ctx.btn("PID Tuned ✅", () => {
        kp = 0.65; ki = 0.08; kd = 0.45;
        playWin(ctx);
        render();
      }, { primary: true }),
      ctx.btn("Kp +0.2", () => { kp = clamp(kp + 0.2, 0.1, 1.8); ctx.sfx.pop(); render(); }),
      ctx.btn("Kd +0.15", () => { kd = clamp(kd + 0.15, 0, 1.2); ctx.sfx.pop(); render(); }),
    );
    render();
  }

  // 6. HS: 2-Link Arm Forward Kinematics
  function mountArmFK(ctx) {
    const svg = ctx.svg("2-link robotic arm forward kinematics", "0 0 640 400");
    ctx.stage.append(svg);

    const base = { x: 295, y: 215 };
    const L1 = 98, L2 = 77;
    let th1 = -0.75; // rad
    let th2 = 1.05;
    let trail = [];

    ctx.shape(svg, "rect", { x: 10, y: 10, width: 620, height: 380, rx: 22, fill: "#f5f3ff", stroke: "#7c3aed", "stroke-width": 2 });
    const armLayer = ctx.shape(svg, "g", {});

    function fk() {
      const j1 = { x: base.x + L1 * Math.cos(th1), y: base.y + L1 * Math.sin(th1) };
      const ee = { x: j1.x + L2 * Math.cos(th1 + th2), y: j1.y + L2 * Math.sin(th1 + th2) };
      return { j1, ee };
    }

    const pInit = fk();
    const h1 = ctx.handle(svg, pInit.j1.x, pInit.j1.y, {
      color: "#0284c7",
      r: 13,
      label: "θ₁",
      pulse: true,
      onDrag: (x, y) => {
        th1 = Math.atan2(y - base.y, x - base.x);
        recordTrail();
        render();
      },
    });
    const h2 = ctx.handle(svg, pInit.ee.x, pInit.ee.y, {
      color: "#7c3aed",
      r: 13,
      label: "θ₂",
      onDrag: (x, y) => {
        const { j1 } = fk();
        th2 = normAngle(Math.atan2(y - j1.y, x - j1.x) - th1);
        recordTrail();
        render();
      },
    });

    function recordTrail() {
      const { ee } = fk();
      trail.push(ee);
      if (trail.length > 90) trail.shift();
    }

    function render() {
      const { j1, ee } = fk();
      [
        [h1, j1],
        [h2, ee],
      ].forEach(([h, pt]) => {
        h.querySelectorAll("circle").forEach((c) => {
          c.setAttribute("cx", pt.x);
          c.setAttribute("cy", pt.y);
        });
        h.querySelector("text")?.setAttribute("x", pt.x);
        h.querySelector("text")?.setAttribute("y", pt.y + 5);
      });

      armLayer.replaceChildren();
      // Reachable annulus
      ctx.shape(armLayer, "circle", { cx: base.x, cy: base.y, r: L1 + L2, fill: "rgba(124, 58, 237, 0.08)", stroke: "#c4b5fd", "stroke-width": 2, "stroke-dasharray": "6 4" });
      ctx.shape(armLayer, "circle", { cx: base.x, cy: base.y, r: Math.abs(L1 - L2), fill: "#f5f3ff", stroke: "#c4b5fd", "stroke-width": 1.5, "stroke-dasharray": "4 4" });

      if (trail.length > 1) {
        ctx.shape(armLayer, "path", {
          d: trail.map((p, i) => `${i === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(" "),
          fill: "none",
          stroke: "#f59e0b",
          "stroke-width": 3,
        });
      }

      // Base & links
      ctx.shape(armLayer, "rect", { x: base.x - 24, y: base.y - 8, width: 48, height: 22, rx: 8, fill: "#334155" });
      ctx.shape(armLayer, "line", { x1: base.x, y1: base.y, x2: j1.x, y2: j1.y, stroke: "#0284c7", "stroke-width": 14, "stroke-linecap": "round" });
      ctx.shape(armLayer, "line", { x1: j1.x, y1: j1.y, x2: ee.x, y2: ee.y, stroke: "#7c3aed", "stroke-width": 11, "stroke-linecap": "round" });
      ctx.shape(armLayer, "circle", { cx: base.x, cy: base.y, r: 9, fill: "#0f172a" });

      const xMm = Math.round(ee.x - base.x);
      const yMm = Math.round(base.y - ee.y);
      setReadout(ctx, [
        ["Joint θ₁", `${Math.round((-th1 * 180) / Math.PI)}°`],
        ["Joint θ₂", `${Math.round((-th2 * 180) / Math.PI)}°`],
        ["End-Effector (x, y)", `(${xMm}, ${yMm})`],
        ["Annulus Range", `${Math.abs(L1 - L2)}..${L1 + L2}`],
      ]);
    }

    ctx.controls.append(
      ctx.btn("🧹 Clear Pen Trail", () => {
        trail = [];
        ctx.sfx.pop();
        render();
      }),
      ctx.btn("↺ Home Pose", () => {
        th1 = -0.75;
        th2 = 1.05;
        trail = [];
        ctx.sfx.pop();
        render();
      }),
    );
    render();
  }

  // 7. UG: 2-Link Arm Inverse Kinematics (IK)
  function mountArmIK(ctx) {
    const svg = ctx.svg("2-link robotic arm inverse kinematics", "0 0 640 400");
    ctx.stage.append(svg);

    const base = { x: 295, y: 215 };
    const L1 = 98, L2 = 77;
    let target = { x: 405, y: 155 };
    let elbowSign = -1; // -1 elbow-up, +1 elbow-down

    ctx.shape(svg, "rect", { x: 10, y: 10, width: 620, height: 380, rx: 22, fill: "#eef2ff", stroke: "#4338ca", "stroke-width": 2 });
    const armLayer = ctx.shape(svg, "g", {});

    const starHandle = ctx.handle(svg, target.x, target.y, {
      color: "#eab308",
      r: 14,
      label: "⭐",
      pulse: true,
      onDrag: (x, y) => {
        target = { x: clamp(x, 60, 580), y: clamp(y, 45, 360) };
        render();
      },
    });

    function solveIK() {
      const dx = target.x - base.x;
      const dy = target.y - base.y;
      const rRaw = Math.hypot(dx, dy);
      const reachable = rRaw <= L1 + L2 && rRaw >= Math.abs(L1 - L2);
      const r = clamp(rRaw, Math.abs(L1 - L2) + 0.5, L1 + L2 - 0.5);
      const cos2 = clamp((r * r - L1 * L1 - L2 * L2) / (2 * L1 * L2), -1, 1);
      const th2 = elbowSign * Math.acos(cos2);
      const k1 = L1 + L2 * Math.cos(th2);
      const k2 = L2 * Math.sin(th2);
      const th1 = Math.atan2(dy, dx) - Math.atan2(k2, k1);
      const detJ = Math.abs(L1 * L2 * Math.sin(th2));
      return { th1, th2, reachable, detJ };
    }

    function render() {
      starHandle.querySelectorAll("circle").forEach((c) => {
        c.setAttribute("cx", target.x);
        c.setAttribute("cy", target.y);
      });
      starHandle.querySelector("text")?.setAttribute("x", target.x);
      starHandle.querySelector("text")?.setAttribute("y", target.y + 5);

      const { th1, th2, reachable, detJ } = solveIK();
      const j1 = { x: base.x + L1 * Math.cos(th1), y: base.y + L1 * Math.sin(th1) };
      const ee = { x: j1.x + L2 * Math.cos(th1 + th2), y: j1.y + L2 * Math.sin(th1 + th2) };

      armLayer.replaceChildren();
      ctx.shape(armLayer, "circle", { cx: base.x, cy: base.y, r: L1 + L2, fill: "rgba(67, 56, 202, 0.08)", stroke: "#818cf8", "stroke-width": 2, "stroke-dasharray": "6 4" });
      ctx.shape(armLayer, "circle", { cx: base.x, cy: base.y, r: Math.abs(L1 - L2), fill: "#eef2ff", stroke: "#818cf8", "stroke-width": 1.5, "stroke-dasharray": "4 4" });

      ctx.shape(armLayer, "line", { x1: base.x, y1: base.y, x2: j1.x, y2: j1.y, stroke: "#0284c7", "stroke-width": 14, "stroke-linecap": "round" });
      ctx.shape(armLayer, "line", { x1: j1.x, y1: j1.y, x2: ee.x, y2: ee.y, stroke: "#4f46e5", "stroke-width": 11, "stroke-linecap": "round" });
      ctx.shape(armLayer, "circle", { cx: base.x, cy: base.y, r: 9, fill: "#0f172a" });
      ctx.shape(armLayer, "circle", { cx: j1.x, cy: j1.y, r: 8, fill: "#ffffff", stroke: "#0284c7", "stroke-width": 3 });

      const singular = detJ < 1200;
      ctx.status(
        !reachable
          ? "Out of workspace! Clamped to nearest boundary point."
          : singular
            ? "Near Jacobian singularity (arm nearly straight/folded)!"
            : "Analytical IK converged cleanly.",
        !reachable || singular ? "warn" : "good",
      );

      setReadout(ctx, [
        ["IK Branch", elbowSign < 0 ? "Elbow-Up" : "Elbow-Down"],
        ["Solved (θ₁, θ₂)", `(${Math.round((-th1 * 180) / Math.PI)}°, ${Math.round((-th2 * 180) / Math.PI)}°)`],
        ["|det J|", `${Math.round(detJ)} ${singular ? "⚠️ Singularity" : "✅"}`],
        ["Reachable", reachable ? "Inside Workspace ✅" : "Clamped ⚠️"],
      ]);
    }

    ctx.controls.append(
      ctx.chipGroup(
        [
          ["up", "Elbow-Up"],
          ["down", "Elbow-Down"],
        ],
        "up",
        (v) => {
          elbowSign = v === "up" ? -1 : 1;
          render();
        },
      ),
      ctx.btn("↺ Center Target", () => {
        target = { x: 405, y: 155 };
        ctx.sfx.pop();
        render();
      }),
    );
    render();
  }

  // 8. UG: Bug2 vs. A* Path Planning
  function mountBug2Astar(ctx) {
    const svg = ctx.svg("Bug2 vs A* path planning grid arena", "0 0 640 400");
    ctx.stage.append(svg);

    const cols = 14, rows = 9;
    const cellW = 38, cellH = 38;
    const offX = 54, offY = 30;
    const start = { c: 1, r: 4 };
    const goal = { c: 12, r: 4 };
    let walls = new Set(["5,2", "5,3", "5,4", "5,5", "5,6", "8,1", "8,2", "8,3", "8,6", "8,7"]);
    let planner = "both"; // "bug2" | "astar" | "both"

    ctx.shape(svg, "rect", { x: 10, y: 10, width: 620, height: 380, rx: 22, fill: "#f8fafc", stroke: "#0284c7", "stroke-width": 2 });
    const gridLayer = ctx.shape(svg, "g", {});

    function key(c, r) {
      return `${c},${r}`;
    }

    function solveAstar() {
      const open = [{ c: start.c, r: start.r, g: 0, f: Math.abs(goal.c - start.c) + Math.abs(goal.r - start.r), parent: null }];
      const closed = new Set();
      const visited = new Set();
      while (open.length) {
        open.sort((a, b) => a.f - b.f);
        const cur = open.shift();
        const k = key(cur.c, cur.r);
        if (closed.has(k)) continue;
        closed.add(k);
        visited.add(k);
        if (cur.c === goal.c && cur.r === goal.r) {
          const path = [];
          let p = cur;
          while (p) {
            path.unshift({ c: p.c, r: p.r });
            p = p.parent;
          }
          return { path, explored: visited.size, visited };
        }
        for (const [dc, dr] of [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ]) {
          const nc = cur.c + dc, nr = cur.r + dr;
          const nk = key(nc, nr);
          if (nc < 0 || nc >= cols || nr < 0 || nr >= rows || walls.has(nk) || closed.has(nk)) continue;
          const g = cur.g + 1;
          const h = Math.abs(goal.c - nc) + Math.abs(goal.r - nr);
          open.push({ c: nc, r: nr, g, f: g + h, parent: cur });
        }
      }
      return { path: [], explored: visited.size, visited };
    }

    function solveBug2() {
      // Grid Bug2: march along m-line (row=4), follow boundary clockwise on hit until back on m-line closer to goal
      const path = [{ c: start.c, r: start.r }];
      let c = start.c, r = start.r;
      let mode = "mline";
      let hitDist = Infinity;
      let dir = 0; // 0:E,1:S,2:W,3:N
      const dirs = [
        [1, 0],
        [0, 1],
        [-1, 0],
        [0, -1],
      ];
      const free = (cc, rr) => cc >= 0 && cc < cols && rr >= 0 && rr < rows && !walls.has(key(cc, rr));

      for (let step = 0; step < 120; step++) {
        if (c === goal.c && r === goal.r) break;
        if (mode === "mline") {
          const nc = c + Math.sign(goal.c - c);
          if (free(nc, r)) {
            c = nc;
            path.push({ c, r });
          } else {
            mode = "follow";
            hitDist = Math.abs(goal.c - c) + Math.abs(goal.r - r);
            dir = 1; // turn south to hug wall
          }
        } else {
          // Right-hand/left-hand boundary follow around obstacle
          let moved = false;
          for (const turn of [3, 0, 1, 2]) {
            const nd = (dir + turn) % 4;
            const nc = c + dirs[nd][0], nr = r + dirs[nd][1];
            if (free(nc, nr)) {
              c = nc;
              r = nr;
              dir = nd;
              path.push({ c, r });
              moved = true;
              break;
            }
          }
          if (!moved) break;
          if (r === goal.r && Math.abs(goal.c - c) < hitDist && free(c + Math.sign(goal.c - c), r)) {
            mode = "mline";
          }
        }
      }
      return path;
    }

    function render() {
      const astar = solveAstar();
      const bug2Path = solveBug2();
      gridLayer.replaceChildren();

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const k = key(c, r);
          const isWall = walls.has(k);
          const isStart = c === start.c && r === start.r;
          const isGoal = c === goal.c && r === goal.r;
          const isExplored = (planner === "astar" || planner === "both") && astar.visited.has(k);
          ctx.shape(gridLayer, "rect", {
            x: offX + c * cellW,
            y: offY + r * cellH,
            width: cellW - 2,
            height: cellH - 2,
            rx: 6,
            fill: isWall ? "#334155" : isStart ? "#dcfce7" : isGoal ? "#fef3c7" : isExplored ? "#dbeafe" : "#ffffff",
            stroke: "#cbd5e1",
            "stroke-width": 1,
            style: "cursor:pointer",
            onclick: () => {
              if (isStart || isGoal) return;
              if (walls.has(k)) walls.delete(k);
              else walls.add(k);
              ctx.sfx.pop();
              render();
            },
          });
        }
      }

      // M-line
      ctx.shape(gridLayer, "line", {
        x1: offX + start.c * cellW + cellW / 2,
        y1: offY + start.r * cellH + cellH / 2,
        x2: offX + goal.c * cellW + cellW / 2,
        y2: offY + goal.r * cellH + cellH / 2,
        stroke: "#94a3b8",
        "stroke-width": 2,
        "stroke-dasharray": "5 5",
      });

      if (planner === "bug2" || planner === "both") {
        const d = bug2Path
          .map((p, i) => `${i === 0 ? "M" : "L"} ${offX + p.c * cellW + cellW / 2 - 4} ${offY + p.r * cellH + cellH / 2 - 4}`)
          .join(" ");
        ctx.shape(gridLayer, "path", { d, fill: "none", stroke: "#ea580c", "stroke-width": 4, "stroke-linecap": "round" });
      }
      if (planner === "astar" || planner === "both") {
        const d = astar.path
          .map((p, i) => `${i === 0 ? "M" : "L"} ${offX + p.c * cellW + cellW / 2 + 4} ${offY + p.r * cellH + cellH / 2 + 4}`)
          .join(" ");
        ctx.shape(gridLayer, "path", { d, fill: "none", stroke: "#16a34a", "stroke-width": 4, "stroke-linecap": "round" });
      }

      ctx.shape(gridLayer, "text", { x: offX + start.c * cellW + 18, y: offY + start.r * cellH + 26, "text-anchor": "middle", "font-size": 22, text: "🤖" });
      ctx.shape(gridLayer, "text", { x: offX + goal.c * cellW + 18, y: offY + goal.r * cellH + 26, "text-anchor": "middle", "font-size": 22, text: "🏁" });

      setReadout(ctx, [
        ["A* Optimal Steps", astar.path.length ? `${astar.path.length - 1} steps` : "Blocked!"],
        ["A* Explored Cells", `${astar.explored}`],
        ["Bug2 Steps", `${bug2Path.length - 1} steps`],
      ]);
    }

    ctx.controls.append(
      ctx.chipGroup(
        [
          ["both", "⚡ Compare Both"],
          ["astar", "⭐ A* Only"],
          ["bug2", "🐛 Bug2 Only"],
        ],
        planner,
        (v) => {
          planner = v;
          render();
        },
      ),
      ctx.btn("🧹 Clear Walls", () => {
        walls = new Set();
        ctx.sfx.pop();
        render();
      }),
      ctx.btn("↺ U-Trap Maze", () => {
        walls = new Set(["5,2", "5,3", "5,4", "5,5", "5,6", "8,1", "8,2", "8,3", "8,6", "8,7"]);
        ctx.sfx.pop();
        render();
      }),
    );
    render();
  }

  // 9. MS: Particle Filter Localization
  function mountParticleFilter(ctx) {
    const svg = ctx.svg("Monte Carlo particle filter corridor localization", "0 0 640 400");
    ctx.stage.append(svg);

    const pillars = [
      { x: 135, y: 110 },
      { x: 295, y: 285 },
      { x: 445, y: 115 },
      { x: 545, y: 270 },
    ];
    let trueBot = { x: 100, y: 200 };
    let particles = [];
    let stepCount = 0;

    function initParticles() {
      particles = Array.from({ length: 60 }, () => ({
        x: 45 + Math.random() * 550,
        y: 55 + Math.random() * 290,
        w: 1 / 60,
      }));
      stepCount = 0;
    }
    initParticles();

    ctx.shape(svg, "rect", { x: 10, y: 10, width: 620, height: 380, rx: 22, fill: "#0f172a", stroke: "#38bdf8", "stroke-width": 2 });
    const simLayer = ctx.shape(svg, "g", {});

    function senseDist(px, py) {
      return Math.min(...pillars.map((p) => Math.hypot(px - p.x, py - p.y)));
    }

    function moveAndResample(dx, dy) {
      trueBot.x = clamp(trueBot.x + dx, 45, 595);
      trueBot.y = clamp(trueBot.y + dy, 55, 345);
      stepCount++;

      // Motion update + measurement likelihood
      const zTrue = senseDist(trueBot.x, trueBot.y);
      let sumW = 0;
      particles.forEach((pt) => {
        pt.x = clamp(pt.x + dx + (Math.random() - 0.5) * 18, 40, 600);
        pt.y = clamp(pt.y + dy + (Math.random() - 0.5) * 18, 50, 350);
        const zP = senseDist(pt.x, pt.y);
        const err = zP - zTrue;
        pt.w = Math.exp(-(err * err) / (2 * 26 * 26)) + 0.002;
        sumW += pt.w;
      });
      particles.forEach((pt) => (pt.w /= sumW));

      // Systematic resampling
      const next = [];
      let c = particles[0].w;
      let i = 0;
      const r0 = Math.random() / 60;
      for (let m = 0; m < 60; m++) {
        const u = r0 + m / 60;
        while (u > c && i < 59) {
          i++;
          c += particles[i].w;
        }
        next.push({
          x: clamp(particles[i].x + (Math.random() - 0.5) * 10, 40, 600),
          y: clamp(particles[i].y + (Math.random() - 0.5) * 10, 50, 350),
          w: 1 / 60,
        });
      }
      particles = next;
      ctx.sfx.pop();
      render();
    }

    function render() {
      simLayer.replaceChildren();
      pillars.forEach((p, idx) => {
        ctx.shape(simLayer, "circle", { cx: p.x, cy: p.y, r: 22, fill: "#334155", stroke: "#94a3b8", "stroke-width": 3 });
        ctx.shape(simLayer, "text", { x: p.x, y: p.y + 5, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "#ffffff", text: `P${idx + 1}` });
      });

      particles.forEach((pt) => {
        ctx.shape(simLayer, "circle", { cx: pt.x, cy: pt.y, r: 4.5, fill: "#38bdf8", opacity: 0.78 });
      });

      // Mean belief & true pose
      const meanX = particles.reduce((s, p) => s + p.x, 0) / 60;
      const meanY = particles.reduce((s, p) => s + p.y, 0) / 60;
      const spread = Math.sqrt(particles.reduce((s, p) => s + (p.x - meanX) ** 2 + (p.y - meanY) ** 2, 0) / 60);

      ctx.shape(simLayer, "circle", { cx: trueBot.x, cy: trueBot.y, r: 16, fill: "#22c55e", stroke: "#ffffff", "stroke-width": 3 });
      ctx.shape(simLayer, "text", { x: trueBot.x, y: trueBot.y + 5, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "#0f172a", text: "BOT" });
      ctx.shape(simLayer, "circle", { cx: meanX, cy: meanY, r: 10, fill: "none", stroke: "#facc15", "stroke-width": 2.5 });

      ctx.status(
        spread < 32
          ? `Localized! Particle cloud collapsed within ${Math.round(spread)} px.`
          : "Drive past asymmetric pillars so laser resampling collapses ambiguity.",
        spread < 32 ? "good" : "",
      );

      setReadout(ctx, [
        ["Particles", "60 Monte Carlo"],
        ["Cloud Spread σ", `${Math.round(spread)} px`],
        ["Pose Error", `${Math.round(Math.hypot(meanX - trueBot.x, meanY - trueBot.y))} px`],
        ["Resample Steps", `${stepCount}`],
      ]);
    }

    ctx.controls.append(
      ctx.btn("➡ Drive East (+60)", () => moveAndResample(60, 0), { primary: true }),
      ctx.btn("⬆ North (-45)", () => moveAndResample(0, -45)),
      ctx.btn("⬇ South (+45)", () => moveAndResample(0, 45)),
      ctx.btn("↺ Scatter 60 Particles", () => {
        trueBot = { x: 100, y: 200 };
        initParticles();
        ctx.sfx.pop();
        render();
      }),
    );
    render();
  }

  // 10. MS: Impedance & Force Compliance
  function mountImpedanceControl(ctx) {
    const svg = ctx.svg("Impedance force compliance fragile egg lab", "0 0 640 400");
    ctx.stage.append(svg);

    let K = 0.25; // virtual stiffness
    let B = 0.65; // damping
    let target = { x: 465, y: 200 };
    let ee = { x: 180, y: 200, vx: 0, vy: 0 };
    const eggWallX = 390;
    let cracked = false;
    let contactForce = 0;

    ctx.shape(svg, "rect", { x: 10, y: 10, width: 620, height: 380, rx: 22, fill: "#fff7ed", stroke: "#ea580c", "stroke-width": 2 });
    const simLayer = ctx.shape(svg, "g", {});

    const targetHandle = ctx.handle(svg, target.x, target.y, {
      color: "#eab308",
      r: 14,
      label: "⭐",
      pulse: true,
      onDrag: (x, y) => {
        target = { x: clamp(x, 80, 560), y: clamp(y, 70, 330) };
        render();
      },
    });

    function render() {
      targetHandle.querySelectorAll("circle").forEach((c) => {
        c.setAttribute("cx", target.x);
        c.setAttribute("cy", target.y);
      });
      targetHandle.querySelector("text")?.setAttribute("x", target.x);
      targetHandle.querySelector("text")?.setAttribute("y", target.y + 5);

      simLayer.replaceChildren();
      // Fragile egg barrier
      ctx.shape(simLayer, "rect", { x: eggWallX, y: 60, width: 48, height: 280, rx: 12, fill: cracked ? "#fca5a5" : "#bbf7d0", stroke: cracked ? "#dc2626" : "#16a34a", "stroke-width": 3 });
      ctx.shape(simLayer, "text", { x: eggWallX + 24, y: 212, "text-anchor": "middle", "font-size": 32, text: cracked ? "💥" : "🥚" });

      // Spring line between target and end-effector
      ctx.shape(simLayer, "line", { x1: ee.x, y1: ee.y, x2: target.x, y2: target.y, stroke: "#f97316", "stroke-width": 3, "stroke-dasharray": "5 4" });
      ctx.shape(simLayer, "line", { x1: 60, y1: 200, x2: ee.x, y2: ee.y, stroke: "#334155", "stroke-width": 12, "stroke-linecap": "round" });
      ctx.shape(simLayer, "circle", { cx: ee.x, cy: ee.y, r: 18, fill: "#0284c7", stroke: "#ffffff", "stroke-width": 3 });

      // Force meter bar
      ctx.shape(simLayer, "rect", { x: 45, y: 28, width: 220, height: 22, rx: 11, fill: "#e2e8f0" });
      ctx.shape(simLayer, "rect", { x: 45, y: 28, width: clamp(contactForce * 4.2, 4, 220), height: 22, rx: 11, fill: contactForce > 34 ? "#dc2626" : "#16a34a" });
      ctx.shape(simLayer, "text", { x: 155, y: 44, "text-anchor": "middle", "font-size": 12, "font-weight": 800, text: `Force: ${contactForce.toFixed(1)} N (Limit 34 N)` });

      setReadout(ctx, [
        ["Stiffness K", `${K.toFixed(2)} N/px`],
        ["Damping B", `${B.toFixed(2)} N·s/px`],
        ["Contact Force", `${contactForce.toFixed(1)} N`],
        ["Egg Integrity", cracked ? "Cracked! 💥" : "Intact 🥚 ✅"],
      ]);
    }

    const timer = setInterval(() => {
      const fx = K * (target.x - ee.x) - B * ee.vx;
      const fy = K * (target.y - ee.y) - B * ee.vy;
      ee.vx = (ee.vx + fx * 0.16) * 0.88;
      ee.vy = (ee.vy + fy * 0.16) * 0.88;
      ee.x = clamp(ee.x + ee.vx, 70, 560);
      ee.y = clamp(ee.y + ee.vy, 70, 330);

      if (ee.x > eggWallX - 18) {
        const pen = ee.x - (eggWallX - 18);
        contactForce = Math.max(0, K * Math.max(0, target.x - (eggWallX - 18)) + pen * 0.45);
        ee.x = eggWallX - 18;
        ee.vx = Math.min(0, ee.vx);
        if (contactForce > 34 && !cracked) {
          cracked = true;
          ctx.status("Too stiff! High K crushed the egg. Lower K for safe compliance!", "danger");
        } else if (!cracked && contactForce > 2) {
          ctx.status("Gentle compliant touch! Egg safe.", "good");
        }
      } else {
        contactForce = 0;
      }
      render();
    }, 45);
    ctx.onCleanup(() => clearInterval(timer));

    ctx.controls.append(
      ctx.chipGroup(
        [
          ["soft", "Soft (K=0.25)"],
          ["med", "Medium (K=0.55)"],
          ["rigid", "Rigid (K=1.3)"],
        ],
        "soft",
        (v) => {
          K = v === "soft" ? 0.25 : v === "med" ? 0.55 : 1.3;
          render();
        },
      ),
      ctx.btn("B Damping ±", () => {
        B = B === 0.65 ? 1.1 : B === 1.1 ? 0.2 : 0.65;
        ctx.sfx.pop();
        render();
      }),
      ctx.btn("↺ Fresh Egg", () => {
        cracked = false;
        ee = { x: 180, y: 200, vx: 0, vy: 0 };
        target = { x: 350, y: 200 };
        ctx.sfx.pop();
        render();
      }),
    );
    render();
  }

  // 11. PhD: Model Predictive Control (MPC)
  function mountMPCTrajectory(ctx) {
    const svg = ctx.svg("Model predictive control receding horizon planner", "0 0 640 400");
    ctx.stage.append(svg);

    let horizonN = 12;
    let bot = { x: 80, y: 200, theta: 0, v: 3.4 };
    const goal = { x: 560, y: 200 };
    let obs = { x: 320, y: 195, r: 46 };
    let fanPaths = [];
    let bestPath = [];

    ctx.shape(svg, "rect", { x: 10, y: 10, width: 620, height: 380, rx: 22, fill: "#ecfdf5", stroke: "#059669", "stroke-width": 2 });
    const simLayer = ctx.shape(svg, "g", {});

    const obsHandle = ctx.handle(svg, obs.x, obs.y, {
      color: "#dc2626",
      r: 22,
      label: "🚧",
      pulse: true,
      onDrag: (x, y) => {
        obs.x = clamp(x, 150, 490);
        obs.y = clamp(y, 65, 335);
        render();
      },
    });

    function planMPC() {
      const steerChoices = [-0.26, -0.14, 0, 0.14, 0.26];
      let bestCost = Infinity;
      let bestSteer = 0;
      fanPaths = [];
      bestPath = [];

      for (const s0 of steerChoices) {
        for (const s1 of [-0.15, 0, 0.15]) {
          let x = bot.x, y = bot.y, th = bot.theta;
          let cost = 0;
          const pts = [{ x, y }];
          for (let k = 0; k < horizonN; k++) {
            const delta = k < horizonN / 2 ? s0 : s1;
            th += delta * 0.55;
            x += Math.cos(th) * bot.v * 2.8;
            y += Math.sin(th) * bot.v * 2.8;
            pts.push({ x, y });
            const dObs = Math.hypot(x - obs.x, y - obs.y);
            if (dObs < obs.r + 22) cost += 2500 + (obs.r + 22 - dObs) * 90;
            if (y < 32 || y > 368 || x < 24 || x > 616) cost += 3000;
            cost += 0.35 * Math.hypot(goal.x - x, goal.y - y) + 18 * Math.abs(delta);
          }
          cost += 2.5 * Math.hypot(goal.x - x, goal.y - y);
          fanPaths.push(pts);
          if (cost < bestCost) {
            bestCost = cost;
            bestSteer = s0;
            bestPath = pts;
          }
        }
      }
      return bestSteer;
    }

    function render() {
      obsHandle.querySelectorAll("circle").forEach((c) => {
        c.setAttribute("cx", obs.x);
        c.setAttribute("cy", obs.y);
      });
      obsHandle.querySelector("text")?.setAttribute("x", obs.x);
      obsHandle.querySelector("text")?.setAttribute("y", obs.y + 6);

      simLayer.replaceChildren();
      ctx.shape(simLayer, "circle", { cx: obs.x, cy: obs.y, r: obs.r + 16, fill: "rgba(220, 38, 38, 0.14)", stroke: "#ef4444", "stroke-width": 2, "stroke-dasharray": "5 4" });
      ctx.shape(simLayer, "text", { x: goal.x, y: goal.y + 10, "text-anchor": "middle", "font-size": 34, text: "🏁" });

      fanPaths.forEach((pts) => {
        ctx.shape(simLayer, "path", {
          d: pts.map((p, i) => `${i === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(" "),
          fill: "none",
          stroke: "rgba(2, 132, 199, 0.22)",
          "stroke-width": 1.5,
        });
      });
      if (bestPath.length > 1) {
        ctx.shape(simLayer, "path", {
          d: bestPath.map((p, i) => `${i === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(" "),
          fill: "none",
          stroke: "#16a34a",
          "stroke-width": 4,
        });
      }

      ctx.shape(simLayer, "circle", { cx: bot.x, cy: bot.y, r: 16, fill: "#059669", stroke: "#ffffff", "stroke-width": 3 });

      const dGoal = Math.hypot(goal.x - bot.x, goal.y - bot.y);
      setReadout(ctx, [
        ["Horizon N", `${horizonN} steps`],
        ["Candidates", `${fanPaths.length} rollouts`],
        ["Goal Distance", `${Math.round(dGoal)} px`],
      ]);
    }

    const timer = setInterval(() => {
      if (Math.hypot(goal.x - bot.x, goal.y - bot.y) < 24) {
        bot = { x: 80, y: 200, theta: 0, v: 3.4 };
      }
      const steer = planMPC();
      bot.theta += steer * 0.45;
      bot.x = clamp(bot.x + Math.cos(bot.theta) * bot.v, 30, 610);
      bot.y = clamp(bot.y + Math.sin(bot.theta) * bot.v, 30, 370);
      render();
    }, 60);
    ctx.onCleanup(() => clearInterval(timer));

    ctx.controls.append(
      ctx.chipGroup(
        [
          ["4", "Horizon N=4"],
          ["10", "N=10"],
          ["18", "N=18"],
        ],
        "10",
        (v) => {
          horizonN = Number(v);
          render();
        },
      ),
      ctx.btn("↺ Restart Trajectory", () => {
        bot = { x: 80, y: 200, theta: 0, v: 3.4 };
        ctx.sfx.pop();
        render();
      }),
    );
    render();
  }

  // 12. PhD: Swarm Consensus & RL Policy
  function mountSwarmRL(ctx) {
    const svg = ctx.svg("Multi-agent swarm consensus and RL formation", "0 0 640 400");
    ctx.stage.append(svg);

    let target = { x: 460, y: 195 };
    let cohesion = 0.015;
    let alignment = 0.08;
    let separation = 1.8;
    let collisions = 0;

    let agents = Array.from({ length: 6 }, (_, i) => ({
      x: 95 + (i % 2) * 45,
      y: 110 + Math.floor(i / 2) * 85,
      vx: 1.5,
      vy: 0,
    }));

    ctx.shape(svg, "rect", { x: 10, y: 10, width: 620, height: 380, rx: 22, fill: "#eff6ff", stroke: "#2563eb", "stroke-width": 2 });
    const swarmLayer = ctx.shape(svg, "g", {});

    const beaconHandle = ctx.handle(svg, target.x, target.y, {
      color: "#eab308",
      r: 15,
      label: "⭐",
      pulse: true,
      onDrag: (x, y) => {
        target = { x: clamp(x, 60, 580), y: clamp(y, 50, 350) };
        render();
      },
    });

    function render() {
      beaconHandle.querySelectorAll("circle").forEach((c) => {
        c.setAttribute("cx", target.x);
        c.setAttribute("cy", target.y);
      });
      beaconHandle.querySelector("text")?.setAttribute("x", target.x);
      beaconHandle.querySelector("text")?.setAttribute("y", target.y + 5);

      swarmLayer.replaceChildren();
      // Consensus graph edges
      for (let i = 0; i < agents.length; i++) {
        for (let j = i + 1; j < agents.length; j++) {
          if (Math.hypot(agents[i].x - agents[j].x, agents[i].y - agents[j].y) < 120) {
            ctx.shape(swarmLayer, "line", { x1: agents[i].x, y1: agents[i].y, x2: agents[j].x, y2: agents[j].y, stroke: "#93c5fd", "stroke-width": 1.8 });
          }
        }
      }
      agents.forEach((a, idx) => {
        ctx.shape(swarmLayer, "circle", { cx: a.x, cy: a.y, r: 14, fill: "#2563eb", stroke: "#ffffff", "stroke-width": 2.5 });
        ctx.shape(swarmLayer, "line", { x1: a.x, y1: a.y, x2: a.x + a.vx * 8, y2: a.y + a.vy * 8, stroke: "#fde047", "stroke-width": 2.5 });
        ctx.shape(swarmLayer, "text", { x: a.x, y: a.y + 4, "text-anchor": "middle", "font-size": 11, "font-weight": 800, fill: "#ffffff", text: String(idx + 1) });
      });

      const meanDist =
        agents.reduce((s, a) => s + Math.hypot(a.x - target.x, a.y - target.y), 0) / agents.length;
      setReadout(ctx, [
        ["Swarm Agents", "6 Bots"],
        ["Mean Dist to ⭐", `${Math.round(meanDist)} px`],
        ["Collisions", `${collisions}`],
        ["Policy", separation > 1.2 ? "Safe Formation ✅" : "Tight Cluster ⚠️"],
      ]);
    }

    const timer = setInterval(() => {
      const cx = agents.reduce((s, a) => s + a.x, 0) / agents.length;
      const cy = agents.reduce((s, a) => s + a.y, 0) / agents.length;
      const mvx = agents.reduce((s, a) => s + a.vx, 0) / agents.length;
      const mvy = agents.reduce((s, a) => s + a.vy, 0) / agents.length;

      agents.forEach((a, i) => {
        let fx = (cx - a.x) * cohesion + (mvx - a.vx) * alignment + (target.x - a.x) * 0.012;
        let fy = (cy - a.y) * cohesion + (mvy - a.vy) * alignment + (target.y - a.y) * 0.012;
        agents.forEach((b, j) => {
          if (i === j) return;
          const dx = a.x - b.x, dy = a.y - b.y;
          const d = Math.hypot(dx, dy);
          if (d < 44 && d > 0.1) {
            fx += (dx / d) * separation * (44 - d) * 0.12;
            fy += (dy / d) * separation * (44 - d) * 0.12;
          }
          if (d < 24 && i < j) collisions++;
        });
        a.vx = clamp(a.vx + fx * 0.2, -3.5, 3.5);
        a.vy = clamp(a.vy + fy * 0.2, -3.5, 3.5);
        a.x = clamp(a.x + a.vx, 30, 610);
        a.y = clamp(a.y + a.vy, 30, 370);
      });
      render();
    }, 50);
    ctx.onCleanup(() => clearInterval(timer));

    ctx.controls.append(
      ctx.chipGroup(
        [
          ["balanced", "Safe Swarm"],
          ["tight", "High Cohesion"],
          ["spread", "High Separation"],
        ],
        "balanced",
        (v) => {
          if (v === "balanced") {
            cohesion = 0.015; alignment = 0.08; separation = 1.8;
          } else if (v === "tight") {
            cohesion = 0.045; alignment = 0.12; separation = 0.5;
          } else {
            cohesion = 0.008; alignment = 0.06; separation = 3.2;
          }
          render();
        },
      ),
      ctx.btn("↺ Reset Swarm", () => {
        collisions = 0;
        agents = Array.from({ length: 6 }, (_, i) => ({
          x: 95 + (i % 2) * 45,
          y: 110 + Math.floor(i / 2) * 85,
          vx: 1.5,
          vy: 0,
        }));
        ctx.sfx.pop();
        render();
      }),
    );
    render();
  }

  const chapters = [
    {
      id: "sense-think-act",
      tier: "3-6",
      icon: "🤖",
      title: "Sense-Think-Act",
      prompt: "Drag blocks into the robot's path and watch Sense → Think → Act!",
      speech: {
        en: "First sense with whiskers, then think of a rule, then act with wheels!",
        fr: "D'abord sentir avec les capteurs, puis réfléchir, puis agir avec les roues.",
        zh: "先用触须感知，再思考规则，最后驱动轮子行动。",
        yue: "先用觸鬚感知，再思考規則，最後郁動車轆。",
      },
      biggerIdea: {
        summary:
          "Every robot repeats a feedback loop: sensors measure the world, control logic chooses a rule, and actuators move the body.",
        formula: "Sense (Whisker) → Think (Rule) → Act (Motors)",
        note: "Try switching the Think rule from Bounce Right to Stop on Bump.",
      },
      mount: mountSenseThinkAct,
    },
    {
      id: "line-follower",
      tier: "3-6",
      icon: "➰",
      title: "Line Follower",
      prompt: "Pick a track or paint your own black line for dual IR sensors to follow.",
      speech: {
        en: "Two floor sensors watch the black line and steer left and right wheels.",
        fr: "Deux capteurs suivent la ligne noire et dirigent les roues gauche et droite.",
        zh: "两个地面红外传感器沿着黑线左右转向。",
        yue: "兩個地面紅外感測器沿住黑線左右轉彎。",
      },
      biggerIdea: {
        summary:
          "Dual infrared reflectance sensors detect dark ink vs bright paper. When the left sensor sees black, slowing the left wheel steers the bot back onto the line.",
        formula: "e = IR_left - IR_right  ⇒  Δω = k · e",
        note: "Sharp corners require slower forward speed or wider sensor spacing.",
      },
      mount: mountLineFollower,
    },
    {
      id: "ultrasonic-avoid",
      tier: "7-12",
      icon: "📡",
      title: "Ultrasonic Avoidance",
      prompt: "Drag crates into the arena; 3 sound beams steer the bot to the flag.",
      speech: {
        en: "Sound waves bounce off crates so the robot steers around obstacles.",
        fr: "Les ondes sonores rebondissent sur les caisses pour contourner les obstacles.",
        zh: "超声波碰到箱子反射回来，机器人就能绕开障碍。",
        yue: "超聲波撞到木箱反彈返嚟，機械人就會繞開障礙。",
      },
      biggerIdea: {
        summary:
          "Ultrasonic rangefinders measure time-of-flight (d = c·t/2) across a 3-beam fan, letting the bot choose the clearest steering corridor.",
        formula: "d = (v_sound · t_echo) / 2",
        note: "Narrow cones miss thin legs; multi-beam arrays cover the robot's width.",
      },
      mount: mountUltrasonicAvoid,
    },
    {
      id: "diff-drive",
      tier: "7-12",
      icon: "⚙️",
      title: "Differential Drive",
      prompt: "Drag L and R wheel throttles to explore ICC turning radius and slip.",
      speech: {
        en: "Different left and right wheel speeds steer the robot around a turning center.",
        fr: "Des vitesses différentes à gauche et à droite font tourner le robot.",
        zh: "左右轮速度差让机器人绕着瞬时中心转弯。",
        yue: "左右車轆唔同速度，令機械人圍住轉彎中心轉向。",
      },
      biggerIdea: {
        summary:
          "A differential-drive robot rotates around its Instantaneous Center of Curvature (ICC). Equal opposite speeds spin in place (R = 0).",
        formula: "R = (L/2) · (v_R + v_L) / (v_R - v_L)   |   ω = (v_R - v_L) / L",
        note: "Toggle Wheel Slip to see encoder odometry drift away from the true trajectory.",
      },
      mount: mountDiffDrive,
    },
    {
      id: "pid-robot",
      tier: "hs",
      icon: "⚖️",
      title: "PID Control & Balance",
      prompt: "Tune Kp, Ki, and Kd gains for smooth wall tracking or pendulum balance.",
      speech: {
        en: "Proportional, integral, and derivative gains keep the robot steady.",
        fr: "Les gains proportionnel, intégral et dérivé stabilisent le robot.",
        zh: "比例、积分与微分控制让机器人平稳巡线与保持平衡。",
        yue: "比例、積分同微分控制令機械人平穩跟牆同平衡。",
      },
      biggerIdea: {
        summary:
          "PID combines present error (P), accumulated drift (I), and damping rate-of-change (D). Pure P oscillates; adding D damps overshoot.",
        formula: "u(t) = K_p·e(t) + K_i·∫e(τ)dτ + K_d·de/dt",
        note: "Compare P-Only oscillation against PID Tuned on both wavy corridor and inverted pendulum.",
      },
      mount: mountPIDRobot,
    },
    {
      id: "arm-fk",
      tier: "hs",
      icon: "📐",
      title: "Arm Forward Kinematics",
      prompt: "Drag joint handles θ₁ and θ₂ to trace the reachable workspace ring.",
      speech: {
        en: "Joint angles determine where the robot hand lands in space.",
        fr: "Les angles des articulations fixent la position de la pince dans l'espace.",
        zh: "关节角度决定机械臂末端的空间坐标。",
        yue: "關節角度決定機械臂末端嘅空間位置。",
      },
      biggerIdea: {
        summary:
          "Forward Kinematics maps joint space (θ₁, θ₂) to Cartesian end-effector position (x, y) via trigonometric chaining.",
        formula: "x = L₁cos(θ₁) + L₂cos(θ₁+θ₂)   |   y = L₁sin(θ₁) + L₂sin(θ₁+θ₂)",
        note: "The reachable annulus spans |L₁ - L₂| ≤ r ≤ L₁ + L₂.",
      },
      mount: mountArmFK,
    },
    {
      id: "arm-ik",
      tier: "ug",
      icon: "🎯",
      title: "Arm Inverse Kinematics",
      prompt: "Drag the target star and switch Elbow-Up vs Elbow-Down branches.",
      speech: {
        en: "Inverse kinematics solves the joint angles needed to reach your target star.",
        fr: "La cinématique inverse calcule les angles pour atteindre l'étoile cible.",
        zh: "逆运动学根据目标星位置反解所需的两个关节角。",
        yue: "逆運動學根據目標星位置反算所需嘅關節角度。",
      },
      biggerIdea: {
        summary:
          "Using the Law of Cosines, a 2-link arm admits up to two valid solutions (Elbow-Up / Elbow-Down) inside its annulus, losing rank at boundary singularities (sin θ₂ = 0).",
        formula: "cos(θ₂) = (x² + y² - L₁² - L₂²) / (2L₁L₂)   |   |det J| = L₁L₂|sin θ₂|",
        note: "At full extension, Jacobian determinant drops to zero and radial velocity vanishes.",
      },
      mount: mountArmIK,
    },
    {
      id: "bug2-astar",
      tier: "ug",
      icon: "🐛",
      title: "Bug2 vs. A* Planning",
      prompt: "Tap cells to draw walls and compare Bug2 reactive vs A* optimal paths.",
      speech: {
        en: "Compare Bug2 wall-hugging against A* shortest-path search.",
        fr: "Compare le contournement Bug2 à la recherche optimale A étoile.",
        zh: "对比 Bug2 沿墙绕行与 A星 最优路径规划。",
        yue: "對比 Bug2 貼牆繞行同 A星 最短路徑規劃。",
      },
      biggerIdea: {
        summary:
          "Bug2 uses local sensing to follow an M-line and hug obstacles without a map, whereas A* searches a known grid minimizing f(n) = g(n) + h(n) for shortest paths.",
        formula: "f(n) = g(n) + h(n)   (Admissible heuristic ⇒ Optimal path)",
        note: "Notice how U-shaped traps make Bug2 detour much farther than A*.",
      },
      mount: mountBug2Astar,
    },
    {
      id: "particle-filter",
      tier: "ms",
      icon: "✨",
      title: "Particle Filter SLAM",
      prompt: "Drive past pillars; 60 Monte Carlo particles resample onto true pose.",
      speech: {
        en: "Sixty candidate particles converge onto the true robot pose using landmarks.",
        fr: "Soixante particules convergent vers la vraie position grâce aux repères.",
        zh: "六十个蒙特卡洛粒子借助地标测距收敛到真实位姿。",
        yue: "六十粒蒙特卡洛粒子靠地標測距收斂到真實位置。",
      },
      biggerIdea: {
        summary:
          "Monte Carlo Localization maintains a weighted particle cloud representing belief bel(x_t). Measurement likelihood w_i = p(z_t | x_t^i) + resampling collapses ambiguity.",
        formula: "w_t^(i) ∝ p(z_t | x_t^(i))   |   bel(x_t) ≈ Σ w_t^(i) δ(x - x_t^(i))",
        note: "Drive diagonally past distinct pillars to break symmetry quickly.",
      },
      mount: mountParticleFilter,
    },
    {
      id: "impedance-control",
      tier: "ms",
      icon: "🥚",
      title: "Impedance Compliance",
      prompt: "Drag the target behind the egg and tune virtual stiffness K to avoid crushing.",
      speech: {
        en: "Soft impedance control lets the robot touch an egg gently without breaking it.",
        fr: "Le contrôle d'impédance souple permet de toucher l'œuf sans le casser.",
        zh: "柔顺阻抗控制让机械臂轻触鸡蛋而不压碎。",
        yue: "柔順阻抗控制令機械臂輕觸雞蛋而唔會壓碎。",
      },
      biggerIdea: {
        summary:
          "Rather than rigid position tracking, impedance control shapes dynamic interaction like a programmable spring-damper so contact forces stay bounded.",
        formula: "F_ext = K·(x_d - x) + B·(ẋ_d - ẋ)",
        note: "Lower stiffness K keeps contact force below the 34 N crack threshold even when the target penetrates the wall.",
      },
      mount: mountImpedanceControl,
    },
    {
      id: "mpc-trajectory",
      tier: "phd",
      icon: "🚀",
      title: "MPC Trajectory Control",
      prompt: "Drag the obstacle and tune horizon N to watch receding-horizon optimization.",
      speech: {
        en: "Model predictive control rolls out future paths and executes the safest step.",
        fr: "La commande prédictive simule plusieurs trajectoires et choisit la plus sûre.",
        zh: "模型预测控制滚动优化未来多步轨迹并避开障碍。",
        yue: "模型預測控制滾動優化未來多步軌跡同避開障礙。",
      },
      biggerIdea: {
        summary:
          "Receding-horizon MPC solves a constrained finite-horizon optimal control problem at every step, applying u_0* and re-planning as obstacles move.",
        formula: "min_U Σ_{k=0}^{N-1} (‖x_k - x_goal‖²_Q + ‖u_k‖²_R)   s.t. |δ_k| ≤ δ_max, d_obs ≥ r_safe",
        note: "Short horizons (N=4) react too late; longer horizons (N=18) anticipate smoothly around the obstacle.",
      },
      mount: mountMPCTrajectory,
    },
    {
      id: "swarm-rl",
      tier: "phd",
      icon: "🐝",
      title: "Swarm Consensus & RL",
      prompt: "Drag the target star and tune cohesion, alignment, and separation weights.",
      speech: {
        en: "Six robots coordinate by balancing cohesion, alignment, and collision avoidance.",
        fr: "Six robots se coordonnent par cohésion, alignement et séparation.",
        zh: "六个机器人通过聚合、对齐与避碰权重实现群体协同。",
        yue: "六部機械人透過聚合、對齊同避碰權重實現群體協同。",
      },
      biggerIdea: {
        summary:
          "Decentralized multi-agent consensus combines local attraction, velocity alignment, and repulsive potential fields (or shaped RL rewards) to reach goals collision-free.",
        formula: "u_i = w_coh(x̄ - x_i) + w_align(v̄ - v_i) + w_sep Σ (x_i - x_j)/‖x_i - x_j‖² + w_goal(x* - x_i)",
        note: "High cohesion with low separation triggers collisions; balanced weights converge cleanly.",
      },
      mount: mountSwarmRL,
    },
  ];

  const wrappedChapters = chapters.map((ch) => ({
    ...ch,
    mount: (ctx) => ch.mount(wrapCtx(ctx)),
  }));

  function mount(container) {
    return S.mount(container, {
      id: "robotics",
      title: "Robotics Lab",
      icon: "⚙️",
      chapters: wrappedChapters,
    });
  }

  return { mount, chapters: wrappedChapters };
})();
