/* CS & Robotics Lab — 68 interactive chapters across 8 units from Ages 3–6 to PhD + Extra Material. */
window.RoboticsLab = (() => {
  const S = window.StemStudio;
  const E = window.StemEngines || {};
  const C = E.common || {};

  function clamp(v, lo, hi) {
    const min = Math.min(lo, hi);
    const max = Math.max(lo, hi);
    if (!Number.isFinite(v)) return min;
    return Math.max(min, Math.min(max, v));
  }

  function lerp(a, b, t) {
    return C.lerp ? C.lerp(a, b, t) : a + (b - a) * t;
  }

  function safeDiv(n, d, fb = 0) {
    return C.safeDiv ? C.safeDiv(n, d, fb) : d === 0 || !Number.isFinite(n / d) ? fb : n / d;
  }

  function fmt(v, digits = 2) {
    return C.fmt ? C.fmt(v, digits) : Number.isFinite(v) ? Number(v).toFixed(digits) : "0";
  }

  function normAngle(a) {
    let ang = Number.isFinite(a) ? a : 0;
    while (ang > Math.PI) ang -= Math.PI * 2;
    while (ang < -Math.PI) ang += Math.PI * 2;
    return ang;
  }

  function playWin(ctx) {
    if (ctx.sfx?.win) ctx.sfx.win();
    else ctx.sfx?.pop?.();
  }

  function isDark() {
    return document.documentElement.dataset.theme === "dark";
  }

  function canvasTheme() {
    const dark = isDark();
    return {
      dark,
      bg: dark ? "#101922" : "#f7fbf9",
      panel: dark ? "#16222d" : "#ffffff",
      grid: dark ? "rgba(148, 163, 184, 0.16)" : "rgba(15, 110, 86, 0.1)",
      ink: dark ? "#f1f5f7" : "#17201e",
      muted: dark ? "#b0c2d3" : "#465450",
      accent: dark ? "#4ad9a4" : "#0f6e56",
      sky: dark ? "#38bdf8" : "#0284c7",
      amber: dark ? "#fbbf24" : "#d97706",
      coral: dark ? "#f87171" : "#dc2626",
      violet: dark ? "#c4b5fd" : "#6d28d9",
      green: dark ? "#4ade80" : "#15803d",
      border: dark ? "#33485c" : "#cbd5e1",
    };
  }

  function wrapCtx(ctx) {
    if (ctx.__robWrapped) return ctx;
    const origShape = ctx.shape;
    ctx.shape = (parent, tag, attrs, text) =>
      origShape(
        parent,
        tag,
        tag === "text" ? { fill: "var(--rob-ink, var(--ink))", ...(attrs || {}) } : attrs,
        text,
      );
    ctx.__robWrapped = true;
    return ctx;
  }

  function moveHandle(g, x, y, color = null, label = null) {
    if (!g) return;
    if (C.updateHandle) {
      C.updateHandle(g, x, y, {
        ...(color ? { color } : {}),
        ...(label !== null && label !== undefined ? { label } : {}),
      });
      return;
    }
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
      t.setAttribute("x", fmt(x, 1));
      t.setAttribute("y", fmt(y + 5, 1));
      if (label !== null && label !== undefined) t.textContent = String(label);
    }
  }

  function setReadout(ctx, rows) {
    if (C.readout) {
      C.readout(ctx, rows);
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
    const row = ctx.E("div", { class: "rob-ctrl-row" }, nodes);
    ctx.controls.append(row);
    return row;
  }

  function callout(ctx, parent, x, y, text, opts = {}) {
    if (C.callout) {
      return C.callout(ctx, parent, x, y, text, {
        bg: opts.bg || "var(--rob-card, var(--surface))",
        stroke: opts.stroke || "var(--rob-line, var(--line))",
        color: opts.color || "var(--rob-ink, var(--ink))",
        ...opts,
      });
    }
    return null;
  }

  function axes(ctx, parent, rect, domain, opts = {}) {
    if (C.axes) return C.axes(ctx, parent, rect, domain, opts);
    return null;
  }

  window.RoboticsKit = {
    clamp,
    lerp,
    safeDiv,
    fmt,
    normAngle,
    playWin,
    isDark,
    canvasTheme,
    wrapCtx,
    moveHandle,
    setReadout,
    ctrlRow,
    callout,
    axes,
  };

  // =========================================================================
  // UNIT 1 (3-6 · Ages 3–6): Sense, Sequence, Loops & Branching (Synchronous)
  // =========================================================================

  // 1.1 (Preserved Ch.0): Sense-Think-Act Loop
  function mountSenseThinkAct(ctx) {
    const svg = ctx.svg("Sense Think Act whisker robot arena", "0 0 640 400");
    ctx.stage.append(svg);

    let bot = { x: 180, y: 225, theta: 0 };
    const blocks = [
      { x: 365, y: 215, color: "#ef4444" },
      { x: 470, y: 125, color: "#f59e0b" },
    ];
    let rule = "right"; // "right" | "left" | "stop"
    let paused = false;
    let phase = "SENSE"; // "SENSE" | "THINK" | "ACT"
    let bumpTimer = 0;

    ctx.shape(svg, "rect", {
      x: 10,
      y: 10,
      width: 620,
      height: 380,
      rx: 22,
      fill: "var(--rob-accent-soft)",
      stroke: "var(--rob-accent)",
      "stroke-width": 2,
    });
    const arenaLayer = ctx.shape(svg, "g", {});
    const cycleLayer = ctx.shape(svg, "g", {});

    const boxHandles = blocks.map((blk, idx) =>
      ctx.handle(svg, blk.x, blk.y, {
        color: blk.color,
        r: 18,
        hitR: 25,
        label: "🧱",
        pulse: idx === 0,
        attrs: { "aria-label": `Drag block ${idx + 1}` },
        onDrag: (x, y) => {
          blk.x = clamp(x, 60, 580);
          blk.y = clamp(y, 95, 345);
          render();
        },
      }),
    );

    function render() {
      blocks.forEach((blk, idx) => moveHandle(boxHandles[idx], blk.x, blk.y));
      cycleLayer.replaceChildren();
      const stages = [
        { id: "SENSE", icon: "👁️", title: "1. SENSE", x: 115, desc: bumpTimer > 0 ? "Whisker Hit!" : "Path Clear" },
        { id: "THINK", icon: "🧠", title: "2. THINK", x: 320, desc: bumpTimer > 0 ? `Rule: ${rule}` : "Keep Going" },
        {
          id: "ACT",
          icon: "⚙️",
          title: "3. ACT",
          x: 525,
          desc: bumpTimer > 0 && rule === "stop" ? "Motors Off" : bumpTimer > 0 ? "Turn Away" : "Roll Forward",
        },
      ];
      stages.forEach((st, idx) => {
        const active = phase === st.id;
        ctx.shape(cycleLayer, "rect", {
          x: st.x - 86,
          y: 20,
          width: 172,
          height: 54,
          rx: 14,
          fill: active ? "var(--rob-amber-soft)" : "var(--rob-card)",
          stroke: active ? "var(--rob-amber)" : "var(--rob-line)",
          "stroke-width": active ? 3 : 2,
        });
        ctx.shape(cycleLayer, "text", {
          x: st.x,
          y: 42,
          "text-anchor": "middle",
          "font-size": 13,
          "font-weight": 800,
          fill: active ? "var(--rob-amber-ink)" : "var(--rob-ink)",
          text: `${st.icon} ${st.title}`,
        });
        ctx.shape(cycleLayer, "text", {
          x: st.x,
          y: 61,
          "text-anchor": "middle",
          "font-size": 11.5,
          "font-weight": 700,
          fill: active ? "var(--rob-amber-ink)" : "var(--rob-muted)",
          text: st.desc,
        });
        if (idx < 2) {
          ctx.shape(cycleLayer, "text", {
            x: st.x + 102,
            y: 52,
            "text-anchor": "middle",
            "font-size": 18,
            "font-weight": 900,
            fill: "var(--rob-ink)",
            text: "→",
          });
        }
      });

      arenaLayer.replaceChildren();
      const cos = Math.cos(bot.theta);
      const sin = Math.sin(bot.theta);
      const wx = bot.x + cos * 30;
      const wy = bot.y + sin * 30;
      const hit = bumpTimer > 0;
      ctx.shape(arenaLayer, "line", {
        x1: bot.x + cos * 16,
        y1: bot.y + sin * 16,
        x2: wx + sin * 12,
        y2: wy - cos * 12,
        stroke: hit ? "var(--rob-coral)" : "var(--rob-sky)",
        "stroke-width": 4,
        "stroke-linecap": "round",
      });
      ctx.shape(arenaLayer, "line", {
        x1: bot.x + cos * 16,
        y1: bot.y + sin * 16,
        x2: wx - sin * 12,
        y2: wy + cos * 12,
        stroke: hit ? "var(--rob-coral)" : "var(--rob-sky)",
        "stroke-width": 4,
        "stroke-linecap": "round",
      });
      ctx.shape(arenaLayer, "circle", {
        cx: bot.x,
        cy: bot.y,
        r: 22,
        fill: hit ? "#fca5a5" : "#fde047",
        stroke: "#0f172a",
        "stroke-width": 3,
      });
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
    );
    ctrlRow(ctx, [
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
    ]);
    render();
  }

  // 1.2: Loop Repeat Dance
  function mountLoopRepeatDance(ctx) {
    const svg = ctx.svg("Repeat loop dance floor", "0 0 640 400");
    ctx.stage.append(svg);

    const MOVES = [
      { id: "hop", icon: "🦘", label: "Hop" },
      { id: "spin", icon: "🌀", label: "Spin" },
      { id: "wave", icon: "👋", label: "Wave" },
      { id: "zoom", icon: "⚡", label: "Zoom" },
    ];
    let routine = [0, 1, 2]; // indices into MOVES
    let repeats = 3;
    let curLoop = 0;
    let curStep = 0;
    let playing = false;
    let botPose = { x: 320, y: 245, rot: 0, jump: 0, scale: 1 };

    ctx.shape(svg, "rect", {
      x: 10,
      y: 10,
      width: 620,
      height: 380,
      rx: 22,
      fill: "var(--rob-violet-soft)",
      stroke: "var(--rob-violet)",
      "stroke-width": 2,
    });
    const layer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});

    const barX0 = 130;
    const barX1 = 510;
    const barY = 356;
    const repFromX = (x) => clamp(Math.round(((x - barX0) / (barX1 - barX0)) * 5) + 1, 1, 6);
    const xFromRep = (r) => barX0 + ((r - 1) / 5) * (barX1 - barX0);

    const repHandle = ctx.handle(handleLayer, xFromRep(repeats), barY, {
      color: "var(--rob-violet)",
      r: 14,
      hitR: 25,
      label: `×${repeats}`,
      pulse: true,
      attrs: { "aria-label": "Drag repeat count" },
      onDrag: (x) => {
        const next = repFromX(x);
        if (next !== repeats) {
          repeats = next;
          ctx.sfx.pop();
          render();
        }
      },
    });

    function render() {
      moveHandle(repHandle, xFromRep(repeats), barY, null, `×${repeats}`);
      layer.replaceChildren();

      // Loop header card + 3 clickable move slots
      ctx.shape(layer, "rect", {
        x: 34,
        y: 24,
        width: 572,
        height: 82,
        rx: 16,
        fill: "var(--rob-card)",
        stroke: "var(--rob-violet)",
        "stroke-width": 2,
      });
      callout(ctx, layer, 108, 65, `🔁 Repeat ×${repeats}`, {
        bg: "var(--rob-amber-soft)",
        stroke: "var(--rob-amber)",
        color: "var(--rob-amber-ink)",
        fontSize: 13,
      });

      routine.forEach((mIdx, slotIdx) => {
        const mv = MOVES[mIdx];
        const sx = 205 + slotIdx * 130;
        const active = playing && curStep === slotIdx;
        const g = ctx.shape(layer, "g", { style: "cursor:pointer" });
        g.addEventListener("click", () => {
          routine[slotIdx] = (routine[slotIdx] + 1) % MOVES.length;
          ctx.sfx.pop();
          render();
        });
        ctx.shape(g, "rect", {
          x: sx,
          y: 34,
          width: 112,
          height: 62,
          rx: 14,
          fill: active ? "var(--rob-accent-soft)" : "var(--rob-panel)",
          stroke: active ? "var(--rob-accent)" : "var(--rob-line)",
          "stroke-width": active ? 3 : 1.8,
        });
        ctx.shape(g, "text", {
          x: sx + 56,
          y: 62,
          "text-anchor": "middle",
          "font-size": 22,
          text: mv.icon,
        });
        ctx.shape(g, "text", {
          x: sx + 56,
          y: 84,
          "text-anchor": "middle",
          "font-size": 12,
          "font-weight": 800,
          fill: "var(--rob-ink)",
          text: `${slotIdx + 1}. ${mv.label}`,
        });
      });

      // Dance floor & robot
      ctx.shape(layer, "ellipse", {
        cx: 320,
        cy: 295,
        rx: 185,
        ry: 34,
        fill: "var(--rob-card)",
        stroke: "var(--rob-line)",
        "stroke-width": 2,
      });
      const rx = botPose.x;
      const ry = botPose.y - botPose.jump;
      const botG = ctx.shape(layer, "g", {
        transform: `translate(${fmt(rx, 1)}, ${fmt(ry, 1)}) rotate(${fmt(botPose.rot, 1)}) scale(${fmt(botPose.scale, 2)})`,
      });
      ctx.shape(botG, "rect", {
        x: -30,
        y: -30,
        width: 60,
        height: 60,
        rx: 16,
        fill: "#38bdf8",
        stroke: "#0f172a",
        "stroke-width": 3,
      });
      ctx.shape(botG, "circle", { cx: -11, cy: -8, r: 5, fill: "#0f172a" });
      ctx.shape(botG, "circle", { cx: 11, cy: -8, r: 5, fill: "#0f172a" });
      ctx.shape(botG, "path", {
        d: "M -12 10 Q 0 20 12 10",
        fill: "none",
        stroke: "#0f172a",
        "stroke-width": 3,
        "stroke-linecap": "round",
      });
      const curMove = MOVES[routine[curStep]];
      if (playing) {
        callout(ctx, layer, rx, ry - 52, `${curMove.icon} ${curMove.label}! (${curLoop}/${repeats})`, {
          bg: "var(--rob-accent-soft)",
          stroke: "var(--rob-accent)",
          color: "var(--rob-accent-ink)",
        });
      }

      // Repeat track slider bar
      ctx.shape(layer, "line", {
        x1: barX0,
        y1: barY,
        x2: barX1,
        y2: barY,
        stroke: "var(--rob-line-strong)",
        "stroke-width": 7,
        "stroke-linecap": "round",
      });
      ctx.shape(layer, "text", {
        x: 68,
        y: barY + 4,
        "text-anchor": "middle",
        "font-size": 12,
        "font-weight": 800,
        fill: "var(--rob-ink)",
        text: "Repeats",
      });

      setReadout(ctx, [
        ["Loop Count", `×${repeats}`],
        ["Moves / Loop", `${routine.length} steps`],
        ["Total Moves", `${repeats * routine.length}`],
        ["Progress", playing ? `Loop ${curLoop}/${repeats}` : "Tap slots to remix"],
      ]);
    }

    const timer = setInterval(() => {
      if (!playing) return;
      const mv = MOVES[routine[curStep]].id;
      if (mv === "hop") botPose = { x: 320, y: 245, rot: 0, jump: 38, scale: 1.06 };
      else if (mv === "spin") botPose = { x: 320, y: 245, rot: 180, jump: 10, scale: 1 };
      else if (mv === "wave") botPose = { x: 300 + (curLoop % 2) * 40, y: 245, rot: -16, jump: 12, scale: 1.04 };
      else botPose = { x: 370, y: 245, rot: 10, jump: 18, scale: 1.12 };
      ctx.sfx.pop();
      render();

      curStep++;
      if (curStep >= routine.length) {
        curStep = 0;
        curLoop++;
        if (curLoop > repeats) {
          playing = false;
          curLoop = 0;
          botPose = { x: 320, y: 245, rot: 0, jump: 0, scale: 1 };
          playWin(ctx);
          ctx.status(`Finished all ${repeats} loops (${repeats * routine.length} total moves)!`, "good");
          render();
        }
      }
    }, 340);
    ctx.onCleanup(() => clearInterval(timer));

    ctx.controls.append(
      ctx.btn("▶ Dance!", () => {
        playing = true;
        curLoop = 1;
        curStep = 0;
        ctx.sfx.pop();
        render();
      }, { primary: true }),
      ctx.btn("■ Stop", () => {
        playing = false;
        curLoop = 0;
        curStep = 0;
        botPose = { x: 320, y: 245, rot: 0, jump: 0, scale: 1 };
        render();
      }),
      ctx.btn("🎲 Shuffle Moves", () => {
        routine = routine.map(() => Math.floor(Math.random() * MOVES.length));
        ctx.sfx.pop();
        render();
      }),
    );
    render();
  }

  // 1.3: If / Else Puddle Jump
  function mountIfElsePuddleJump(ctx) {
    const svg = ctx.svg("If Else puddle jump robot sidewalk", "0 0 640 400");
    ctx.stage.append(svg);

    let puddles = [235, 420];
    let ifAction = "jump"; // "jump" | "bridge" | "stop"
    let botX = 72;
    let botY = 265;
    let branchState = "idle"; // "if" | "else" | "idle"
    let running = false;
    let jumps = 0;

    ctx.shape(svg, "rect", {
      x: 10,
      y: 10,
      width: 620,
      height: 380,
      rx: 22,
      fill: "var(--rob-sky-soft)",
      stroke: "var(--rob-sky)",
      "stroke-width": 2,
    });
    const layer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});

    const puddleHandles = puddles.map((px, idx) =>
      ctx.handle(handleLayer, px, 290, {
        color: "#0284c7",
        r: 18,
        hitR: 25,
        label: "💧",
        pulse: idx === 0,
        attrs: { "aria-label": `Drag puddle ${idx + 1}` },
        onDrag: (x) => {
          puddles[idx] = clamp(x, 140, 520);
          render();
        },
      }),
    );

    function nearPuddle(x) {
      return puddles.some((p) => Math.abs(x - p) < 38);
    }

    function render() {
      puddles.forEach((px, idx) => moveHandle(puddleHandles[idx], px, 290));
      layer.replaceChildren();

      // Flowchart IF / ELSE diamond & cards at top
      const isIf = branchState === "if";
      const isElse = branchState === "else";
      ctx.shape(layer, "rect", {
        x: 34,
        y: 26,
        width: 175,
        height: 70,
        rx: 14,
        fill: "var(--rob-card)",
        stroke: "var(--rob-sky)",
        "stroke-width": 2,
      });
      ctx.shape(layer, "text", { x: 121, y: 54, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--rob-ink)", text: "◇ IF Puddle Ahead?" });
      ctx.shape(layer, "text", {
        x: 121,
        y: 76,
        "text-anchor": "middle",
        "font-size": 12,
        "font-weight": 800,
        fill: isIf ? "var(--rob-amber-ink)" : "var(--rob-muted)",
        text: isIf ? "YES → Take IF branch" : isElse ? "NO → Take ELSE branch" : "Ready",
      });

      ctx.shape(layer, "rect", {
        x: 234,
        y: 26,
        width: 180,
        height: 70,
        rx: 14,
        fill: isIf ? "var(--rob-amber-soft)" : "var(--rob-card)",
        stroke: isIf ? "var(--rob-amber)" : "var(--rob-line)",
        "stroke-width": isIf ? 3 : 1.8,
      });
      ctx.shape(layer, "text", { x: 324, y: 52, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: isIf ? "var(--rob-amber-ink)" : "var(--rob-ink)", text: "IF TRUE" });
      ctx.shape(layer, "text", {
        x: 324,
        y: 75,
        "text-anchor": "middle",
        "font-size": 12,
        "font-weight": 700,
        fill: isIf ? "var(--rob-amber-ink)" : "var(--rob-muted)",
        text: ifAction === "jump" ? "🦘 Jump Over!" : ifAction === "bridge" ? "🪵 Lay Plank" : "🛑 Wait Here",
      });

      ctx.shape(layer, "rect", {
        x: 432,
        y: 26,
        width: 174,
        height: 70,
        rx: 14,
        fill: isElse ? "var(--rob-green-soft)" : "var(--rob-card)",
        stroke: isElse ? "var(--rob-green)" : "var(--rob-line)",
        "stroke-width": isElse ? 3 : 1.8,
      });
      ctx.shape(layer, "text", { x: 519, y: 52, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: isElse ? "var(--rob-green-ink)" : "var(--rob-ink)", text: "ELSE" });
      ctx.shape(layer, "text", {
        x: 519,
        y: 75,
        "text-anchor": "middle",
        "font-size": 12,
        "font-weight": 700,
        fill: isElse ? "var(--rob-green-ink)" : "var(--rob-muted)",
        text: "🐾 Roll Forward",
      });

      // Sidewalk path
      ctx.shape(layer, "rect", { x: 28, y: 274, width: 584, height: 42, rx: 14, fill: "var(--rob-panel)", stroke: "var(--rob-line)", "stroke-width": 2 });
      puddles.forEach((px) => {
        ctx.shape(layer, "ellipse", { cx: px, cy: 294, rx: 32, ry: 12, fill: "#38bdf8", opacity: 0.72, stroke: "#0284c7", "stroke-width": 2 });
        if (ifAction === "bridge" && Math.abs(botX - px) < 55) {
          ctx.shape(layer, "rect", { x: px - 34, y: 274, width: 68, height: 10, rx: 4, fill: "#b45309" });
        }
      });

      // Goal flag & robot
      ctx.shape(layer, "text", { x: 580, y: 266, "text-anchor": "middle", "font-size": 32, text: "🏁" });
      ctx.shape(layer, "circle", { cx: botX, cy: botY, r: 22, fill: "#fde047", stroke: "#0f172a", "stroke-width": 3 });
      ctx.shape(layer, "text", { x: botX, y: botY + 7, "text-anchor": "middle", "font-size": 20, text: "🤖" });

      setReadout(ctx, [
        ["Active Branch", isIf ? "IF (Puddle!)" : isElse ? "ELSE (Dry Path)" : "Ready"],
        ["IF Rule", ifAction === "jump" ? "Jump High" : ifAction === "bridge" ? "Drop Plank" : "Stop"],
        ["Puddles Cleared", String(jumps)],
      ]);
    }

    const timer = setInterval(() => {
      if (!running) return;
      const hit = nearPuddle(botX + 18);
      if (hit) {
        branchState = "if";
        if (ifAction === "stop") {
          botY = 265;
          running = false;
          ctx.status("Stopped safely before the puddle!", "warn");
          render();
          return;
        }
        if (ifAction === "jump") {
          botY = 205;
          if (Math.abs(botX - puddles[0]) < 12 || Math.abs(botX - puddles[1]) < 12) {
            jumps++;
            ctx.sfx.pop();
          }
        } else {
          botY = 262;
        }
        botX += 7;
      } else {
        branchState = "else";
        botY = 265;
        botX += 6.5;
      }
      if (botX >= 565) {
        botX = 565;
        botY = 265;
        running = false;
        playWin(ctx);
        ctx.status("Dry boots! Your If/Else rule navigated every puddle.", "good");
      }
      render();
    }, 55);
    ctx.onCleanup(() => clearInterval(timer));

    ctx.controls.append(
      ctx.chipGroup(
        [
          ["jump", "🦘 IF → Jump"],
          ["bridge", "🪵 IF → Plank"],
          ["stop", "🛑 IF → Stop"],
        ],
        ifAction,
        (v) => {
          ifAction = v;
          render();
        },
      ),
    );
    ctrlRow(ctx, [
      ctx.btn("▶ Walk!", () => {
        if (botX >= 560) {
          botX = 72;
          jumps = 0;
        }
        running = true;
        ctx.sfx.pop();
      }, { primary: true }),
      ctx.btn("↺ Reset Bot", () => {
        running = false;
        botX = 72;
        botY = 265;
        jumps = 0;
        branchState = "idle";
        render();
      }),
    ]);
    render();
  }

  // 1.4: Sequence Debug Order
  function mountSequenceDebugOrder(ctx) {
    const svg = ctx.svg("Sequence order debugger rocket launch", "0 0 640 400");
    ctx.stage.append(svg);

    const TARGET = [
      { id: 0, icon: "🪖", label: "1. Helmet On" },
      { id: 1, icon: "🚪", label: "2. Board Ship" },
      { id: 2, icon: "⏳", label: "3. 3-2-1 Go" },
      { id: 3, icon: "🚀", label: "4. Blast Off!" },
    ];
    let cards = [2, 0, 3, 1];
    let selected = -1;
    let activeStep = -1;
    let running = false;

    ctx.shape(svg, "rect", {
      x: 10,
      y: 10,
      width: 620,
      height: 380,
      rx: 22,
      fill: "var(--rob-amber-soft)",
      stroke: "var(--rob-amber)",
      "stroke-width": 2,
    });
    const layer = ctx.shape(svg, "g", {});

    function isSolved() {
      return cards.every((c, i) => c === i);
    }

    function render() {
      layer.replaceChildren();
      cards.forEach((cid, idx) => {
        const item = TARGET[cid];
        const x = 36 + idx * 146;
        const isSel = selected === idx;
        const isAct = activeStep === idx;
        const rightSpot = cid === idx;
        const g = ctx.shape(layer, "g", { style: "cursor:pointer" });
        g.addEventListener("click", () => {
          if (running) return;
          if (selected === -1) {
            selected = idx;
          } else {
            [cards[selected], cards[idx]] = [cards[idx], cards[selected]];
            selected = -1;
          }
          ctx.sfx.pop();
          render();
        });
        ctx.shape(g, "rect", {
          x,
          y: 34,
          width: 132,
          height: 112,
          rx: 16,
          fill: isSel ? "var(--rob-sky-soft)" : isAct ? "var(--rob-accent-soft)" : "var(--rob-card)",
          stroke: isSel ? "var(--rob-sky)" : rightSpot ? "var(--rob-green)" : "var(--rob-line)",
          "stroke-width": isSel || isAct ? 3.5 : 2,
        });
        ctx.shape(g, "text", { x: x + 66, y: 84, "text-anchor": "middle", "font-size": 34, text: item.icon });
        ctx.shape(g, "text", {
          x: x + 66,
          y: 118,
          "text-anchor": "middle",
          "font-size": 12.5,
          "font-weight": 800,
          fill: "var(--rob-ink)",
          text: item.label,
        });
        ctx.shape(g, "text", {
          x: x + 66,
          y: 136,
          "text-anchor": "middle",
          "font-size": 11,
          "font-weight": 700,
          fill: rightSpot ? "var(--rob-green)" : "var(--rob-coral)",
          text: rightSpot ? "In Order ✓" : "Tap to Swap",
        });
      });

      // Launchpad scene
      ctx.shape(layer, "rect", { x: 46, y: 176, width: 548, height: 186, rx: 18, fill: "var(--rob-card)", stroke: "var(--rob-line)", "stroke-width": 2 });
      const rocketLift = activeStep >= 3 && isSolved() ? 72 : 0;
      const helmetOn = activeStep >= 0 && cards[0] === 0;
      const boarded = activeStep >= 1 && cards[1] === 1;
      ctx.shape(layer, "text", {
        x: boarded ? 320 : 175,
        y: 306 - rocketLift,
        "text-anchor": "middle",
        "font-size": 38,
        text: helmetOn ? "🧑‍🚀" : "🤖",
      });
      ctx.shape(layer, "text", {
        x: 320,
        y: 312 - rocketLift,
        "text-anchor": "middle",
        "font-size": 52,
        text: "🚀",
      });
      if (rocketLift > 0) {
        callout(ctx, layer, 320, 208, "🌟 Liftoff! Sequence Correct!", {
          bg: "var(--rob-green-soft)",
          stroke: "var(--rob-green)",
          color: "var(--rob-green-ink)",
        });
      }

      const correctCount = cards.filter((c, i) => c === i).length;
      setReadout(ctx, [
        ["Cards in Order", `${correctCount} / 4`],
        ["Selected Card", selected >= 0 ? `Slot ${selected + 1}` : "None"],
        ["Launch Status", isSolved() ? "Ready for Liftoff! ✅" : "Swap 2 cards to fix bugs"],
      ]);
    }

    const timer = setInterval(() => {
      if (!running) return;
      activeStep++;
      ctx.sfx.pop();
      if (activeStep >= 4) {
        running = false;
        activeStep = 3;
        if (isSolved()) {
          playWin(ctx);
          ctx.status("Blast off! Every step ran in the right sequence.", "good");
        } else {
          ctx.status("Oops! Buggy order—swap two cards so steps 1→2→3→4 match.", "warn");
        }
      }
      render();
    }, 520);
    ctx.onCleanup(() => clearInterval(timer));

    ctx.controls.append(
      ctx.btn("▶ Test Sequence", () => {
        activeStep = -1;
        running = true;
        ctx.sfx.pop();
        render();
      }, { primary: true }),
      ctx.btn("🔀 Scramble", () => {
        running = false;
        activeStep = -1;
        selected = -1;
        cards = [2, 0, 3, 1];
        ctx.sfx.pop();
        render();
      }),
    );
    render();
  }

  // 1.5: Turtle Square Loops
  function mountTurtleSquareLoops(ctx) {
    const svg = ctx.svg("Turtle polygon loop drawer", "0 0 640 400");
    ctx.stage.append(svg);

    let sides = 4;
    let radius = 105;
    let starMode = false;
    const center = { x: 320, y: 205 };

    ctx.shape(svg, "rect", {
      x: 10,
      y: 10,
      width: 620,
      height: 380,
      rx: 22,
      fill: "var(--rob-green-soft)",
      stroke: "var(--rob-green)",
      "stroke-width": 2,
    });
    const layer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});

    const sizeHandle = ctx.handle(handleLayer, center.x + radius, center.y, {
      color: "var(--rob-accent)",
      r: 13,
      hitR: 25,
      label: "🐢",
      pulse: true,
      attrs: { "aria-label": "Drag turtle polygon radius" },
      onDrag: (x, y) => {
        radius = clamp(Math.hypot(x - center.x, y - center.y), 48, 150);
        render();
      },
    });

    function render() {
      moveHandle(sizeHandle, center.x + radius, center.y);
      layer.replaceChildren();

      const pts = [];
      const count = starMode ? 5 : sides;
      const stepIdx = starMode ? 2 : 1;
      for (let i = 0; i <= count; i++) {
        const idx = (i * stepIdx) % count;
        const a = -Math.PI / 2 + (idx / count) * Math.PI * 2;
        pts.push({
          x: center.x + Math.cos(a) * radius,
          y: center.y + Math.sin(a) * radius,
        });
      }
      const d = pts.map((p, i) => `${i === 0 ? "M" : "L"} ${fmt(p.x, 1)} ${fmt(p.y, 1)}`).join(" ");
      ctx.shape(layer, "path", {
        d,
        fill: "var(--rob-accent)",
        "fill-opacity": 0.14,
        stroke: "var(--rob-accent)",
        "stroke-width": 4.5,
        "stroke-linejoin": "round",
      });
      pts.slice(0, -1).forEach((p, i) => {
        const ang = Math.atan2(p.y - center.y, p.x - center.x);
        const nearHandle = Math.hypot(p.x - (center.x + radius), p.y - center.y) < 28;
        const lx = clamp(p.x + Math.cos(ang) * 20, 26, 614);
        const ly = clamp(nearHandle ? p.y - 28 : p.y + Math.sin(ang) * 20, 26, 374);
        ctx.shape(layer, "circle", { cx: fmt(p.x, 1), cy: fmt(p.y, 1), r: 6, fill: "var(--rob-amber)" });
        callout(ctx, layer, lx, ly, `#${i + 1}`, { fontSize: 10.5, padX: 5, padY: 2 });
      });

      const turnDeg = starMode ? 144 : Math.round(360 / sides);
      callout(ctx, layer, 128, 36, `REPEAT ${count}: Forward + Turn ${turnDeg}°`, {
        bg: "var(--rob-card)",
        stroke: "var(--rob-green)",
        color: "var(--rob-ink)",
      });

      setReadout(ctx, [
        ["Loop Repeats", `${count} sides`],
        ["Turn Angle", `${turnDeg}°`],
        ["Total Turn", `${count * turnDeg}°`],
        ["Side Scale", `${Math.round(radius)} px`],
      ]);
    }

    ctx.controls.append(
      ctx.chipGroup(
        [
          ["3", "△ 3"],
          ["4", "□ 4"],
          ["5", "⬠ 5"],
          ["6", "⬡ 6"],
          ["star", "★ Star"],
        ],
        "4",
        (v) => {
          if (v === "star") {
            starMode = true;
            sides = 5;
          } else {
            starMode = false;
            sides = Number(v);
          }
          ctx.sfx.pop();
          render();
        },
      ),
    );
    render();
  }

  // 1.6: Toy Sorter Buckets
  function mountToySorterBuckets(ctx) {
    const svg = ctx.svg("Toy sorter rule conveyor", "0 0 640 400");
    ctx.stage.append(svg);

    const TOYS = [
      { icon: "⭐", shape: "star", color: "gold", label: "Gold Star" },
      { icon: "🔵", shape: "circle", color: "blue", label: "Blue Ball" },
      { icon: "🟥", shape: "square", color: "red", label: "Red Block" },
      { icon: "🔷", shape: "diamond", color: "blue", label: "Blue Gem" },
      { icon: "🟡", shape: "circle", color: "gold", label: "Gold Sun" },
      { icon: "🌟", shape: "star", color: "gold", label: "Bright Star" },
    ];
    let rule = "star"; // "star" | "blue" | "circle"
    let beltX = 95;
    let toyIdx = 0;
    let binA = 0;
    let binB = 0;
    let running = true;

    ctx.shape(svg, "rect", {
      x: 10,
      y: 10,
      width: 620,
      height: 380,
      rx: 22,
      fill: "var(--rob-panel)",
      stroke: "var(--rob-amber)",
      "stroke-width": 2,
    });
    const layer = ctx.shape(svg, "g", {});

    function matches(t) {
      if (rule === "star") return t.shape === "star";
      if (rule === "blue") return t.color === "blue";
      return t.shape === "circle";
    }

    function render() {
      layer.replaceChildren();
      const toy = TOYS[toyIdx];
      const isMatch = matches(toy);

      // Conveyor belt
      ctx.shape(layer, "rect", { x: 40, y: 154, width: 320, height: 34, rx: 14, fill: "var(--rob-card)", stroke: "var(--rob-line-strong)", "stroke-width": 2.5 });
      ctx.shape(layer, "rect", { x: 345, y: 74, width: 120, height: 74, rx: 14, fill: "var(--rob-amber-soft)", stroke: "var(--rob-amber)", "stroke-width": 2.5 });
      ctx.shape(layer, "text", { x: 405, y: 104, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--rob-amber-ink)", text: "IF Rule:" });
      ctx.shape(layer, "text", {
        x: 405,
        y: 128,
        "text-anchor": "middle",
        "font-size": 13,
        "font-weight": 900,
        fill: "var(--rob-amber-ink)",
        text: rule === "star" ? "Is Star?" : rule === "blue" ? "Is Blue?" : "Is Circle?",
      });

      // Diverter gate arms
      ctx.shape(layer, "line", {
        x1: 356,
        y1: 170,
        x2: 455,
        y2: isMatch ? 124 : 234,
        stroke: isMatch ? "var(--rob-green)" : "var(--rob-sky)",
        "stroke-width": 7,
        "stroke-linecap": "round",
      });

      // Bins
      ctx.shape(layer, "rect", { x: 468, y: 72, width: 136, height: 96, rx: 16, fill: "var(--rob-green-soft)", stroke: "var(--rob-green)", "stroke-width": 2.5 });
      ctx.shape(layer, "text", { x: 536, y: 108, "text-anchor": "middle", "font-size": 13, "font-weight": 900, fill: "var(--rob-green-ink)", text: "✓ Match Bin" });
      ctx.shape(layer, "text", { x: 536, y: 142, "text-anchor": "middle", "font-size": 24, "font-weight": 900, fill: "var(--rob-green-ink)", text: String(binA) });

      ctx.shape(layer, "rect", { x: 468, y: 214, width: 136, height: 96, rx: 16, fill: "var(--rob-sky-soft)", stroke: "var(--rob-sky)", "stroke-width": 2.5 });
      ctx.shape(layer, "text", { x: 536, y: 250, "text-anchor": "middle", "font-size": 13, "font-weight": 900, fill: "var(--rob-sky-ink)", text: "Other Toys" });
      ctx.shape(layer, "text", { x: 536, y: 284, "text-anchor": "middle", "font-size": 24, "font-weight": 900, fill: "var(--rob-sky-ink)", text: String(binB) });

      // Moving toy (clickable to toggle pause/sort faster)
      let ty = 148;
      if (beltX > 350) {
        const t = clamp((beltX - 350) / 145, 0, 1);
        ty = lerp(148, isMatch ? 124 : 254, t);
      }
      const toyG = ctx.shape(layer, "g", { style: "cursor:pointer" });
      toyG.addEventListener("click", () => {
        toyIdx = (toyIdx + 1) % TOYS.length;
        beltX = 95;
        ctx.sfx.pop();
        render();
      });
      ctx.shape(toyG, "circle", { cx: beltX, cy: ty, r: 24, fill: "var(--rob-card)", stroke: "var(--rob-ink)", "stroke-width": 2 });
      ctx.shape(toyG, "text", { x: beltX, y: ty + 11, "text-anchor": "middle", "font-size": 28, text: toy.icon });

      setReadout(ctx, [
        ["Current Toy", toy.label],
        ["Match Bin", String(binA)],
        ["Other Bin", String(binB)],
      ]);
    }

    const timer = setInterval(() => {
      if (!running) return;
      beltX += 8;
      if (beltX >= 490) {
        if (matches(TOYS[toyIdx])) binA++;
        else binB++;
        ctx.sfx.pop();
        beltX = 85;
        toyIdx = (toyIdx + 1) % TOYS.length;
      }
      render();
    }, 65);
    ctx.onCleanup(() => clearInterval(timer));

    ctx.controls.append(
      ctx.chipGroup(
        [
          ["star", "⭐ Stars"],
          ["blue", "🔵 Blue"],
          ["circle", "⚪ Circles"],
        ],
        rule,
        (v) => {
          rule = v;
          binA = 0;
          binB = 0;
          ctx.sfx.pop();
          render();
        },
      ),
      ctx.btn("⏯ Pause / Go", () => {
        running = !running;
        ctx.sfx.pop();
      }),
    );
    render();
  }

  // 1.7: Obstacle Whisker Bump
  function mountObstacleWhiskerBump(ctx) {
    const svg = ctx.svg("Whisker bump maze to cookie jar", "0 0 640 400");
    ctx.stage.append(svg);

    let bot = { x: 85, y: 200, theta: 0 };
    const goal = { x: 555, y: 200 };
    const cushions = [
      { x: 240, y: 200 },
      { x: 375, y: 120 },
      { x: 395, y: 280 },
    ];
    let won = false;
    let bumps = 0;

    ctx.shape(svg, "rect", {
      x: 10,
      y: 10,
      width: 620,
      height: 380,
      rx: 22,
      fill: "var(--rob-card-alt)",
      stroke: "var(--rob-coral)",
      "stroke-width": 2,
    });
    const layer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});

    const handles = cushions.map((c, idx) =>
      ctx.handle(handleLayer, c.x, c.y, {
        color: "#e11d48",
        r: 20,
        hitR: 25,
        label: "🛋️",
        pulse: idx === 0,
        attrs: { "aria-label": `Drag cushion ${idx + 1}` },
        onDrag: (x, y) => {
          c.x = clamp(x, 120, 510);
          c.y = clamp(y, 52, 348);
          render();
        },
      }),
    );

    function render() {
      cushions.forEach((c, i) => moveHandle(handles[i], c.x, c.y));
      layer.replaceChildren();
      ctx.shape(layer, "text", { x: goal.x, y: goal.y + 12, "text-anchor": "middle", "font-size": 36, text: "🍪" });

      const c = Math.cos(bot.theta);
      const s = Math.sin(bot.theta);
      ctx.shape(layer, "line", { x1: bot.x, y1: bot.y, x2: bot.x + c * 30 - s * 14, y2: bot.y + s * 30 + c * 14, stroke: "var(--rob-sky)", "stroke-width": 4, "stroke-linecap": "round" });
      ctx.shape(layer, "line", { x1: bot.x, y1: bot.y, x2: bot.x + c * 30 + s * 14, y2: bot.y + s * 30 - c * 14, stroke: "var(--rob-sky)", "stroke-width": 4, "stroke-linecap": "round" });
      ctx.shape(layer, "circle", { cx: bot.x, cy: bot.y, r: 20, fill: "#fde047", stroke: "#0f172a", "stroke-width": 3 });
      ctx.shape(layer, "circle", { cx: bot.x + c * 9, cy: bot.y + s * 9, r: 5, fill: "#0f172a" });

      setReadout(ctx, [
        ["Cookie Goal", won ? "Found! 🍪 ✅" : `${Math.round(Math.hypot(goal.x - bot.x, goal.y - bot.y))} px`],
        ["Whisker Bumps", String(bumps)],
      ]);
    }

    const timer = setInterval(() => {
      if (won) return;
      const wx = bot.x + Math.cos(bot.theta) * 32;
      const wy = bot.y + Math.sin(bot.theta) * 32;
      const hitWall = wx < 32 || wx > 608 || wy < 32 || wy > 368;
      const hitCushion = cushions.some((c) => Math.hypot(wx - c.x, wy - c.y) < 38);
      if (hitWall || hitCushion) {
        bumps++;
        bot.x -= Math.cos(bot.theta) * 8;
        bot.y -= Math.sin(bot.theta) * 8;
        bot.theta += 0.85;
        ctx.sfx.pop();
      } else {
        const toGoal = Math.atan2(goal.y - bot.y, goal.x - bot.x);
        bot.theta += normAngle(toGoal - bot.theta) * 0.06;
        bot.x = clamp(bot.x + Math.cos(bot.theta) * 4.2, 32, 608);
        bot.y = clamp(bot.y + Math.sin(bot.theta) * 4.2, 32, 368);
      }
      if (Math.hypot(bot.x - goal.x, bot.y - goal.y) < 34) {
        won = true;
        playWin(ctx);
        ctx.status("Yum! Whiskers steered the bot straight to the cookies!", "good");
      }
      render();
    }, 55);
    ctx.onCleanup(() => clearInterval(timer));

    ctx.controls.append(
      ctx.btn("↺ Restart Maze", () => {
        bot = { x: 85, y: 200, theta: 0 };
        won = false;
        bumps = 0;
        ctx.sfx.pop();
        render();
      }, { primary: true }),
    );
    render();
  }

  // 1.8: Beacon Glow Home
  function mountBeaconGlowHome(ctx) {
    const svg = ctx.svg("Firefly light seeking beacon robot", "0 0 640 400");
    ctx.stage.append(svg);

    let beacon = { x: 485, y: 125 };
    let bot = { x: 120, y: 290, theta: -0.4 };
    let mode = "seek"; // "seek" | "shy"
    let trail = [];

    ctx.shape(svg, "rect", {
      x: 10,
      y: 10,
      width: 620,
      height: 380,
      rx: 22,
      fill: "#0f172a",
      stroke: "#fbbf24",
      "stroke-width": 2,
    });
    const layer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});

    const starHandle = ctx.handle(handleLayer, beacon.x, beacon.y, {
      color: "#eab308",
      r: 18,
      hitR: 25,
      label: "🌟",
      pulse: true,
      attrs: { "aria-label": "Drag glowing beacon" },
      onDrag: (x, y) => {
        beacon.x = clamp(x, 110, 530);
        beacon.y = clamp(y, 110, 290);
        render();
      },
    });

    function lightAt(px, py) {
      const d = Math.hypot(beacon.x - px, beacon.y - py);
      return 10000 / (d * d + 900);
    }

    function render() {
      moveHandle(starHandle, beacon.x, beacon.y);
      layer.replaceChildren();
      [90, 58, 34].forEach((r, i) => {
        ctx.shape(layer, "circle", { cx: beacon.x, cy: beacon.y, r, fill: "#fde047", opacity: 0.08 + i * 0.06 });
      });
      if (trail.length > 1) {
        ctx.shape(layer, "path", {
          d: trail.map((p, i) => `${i === 0 ? "M" : "L"} ${fmt(p.x, 1)} ${fmt(p.y, 1)}`).join(" "),
          fill: "none",
          stroke: "#38bdf8",
          "stroke-width": 2.5,
          opacity: 0.7,
        });
      }

      const c = Math.cos(bot.theta);
      const s = Math.sin(bot.theta);
      const eLx = bot.x + c * 16 - s * 14;
      const eLy = bot.y + s * 16 + c * 14;
      const eRx = bot.x + c * 16 + s * 14;
      const eRy = bot.y + s * 16 - c * 14;
      const iL = lightAt(eLx, eLy);
      const iR = lightAt(eRx, eRy);

      ctx.shape(layer, "circle", { cx: bot.x, cy: bot.y, r: 20, fill: "#38bdf8", stroke: "#ffffff", "stroke-width": 3 });
      ctx.shape(layer, "circle", { cx: eLx, cy: eLy, r: 6, fill: "#fde047" });
      ctx.shape(layer, "circle", { cx: eRx, cy: eRy, r: 6, fill: "#fde047" });

      setReadout(ctx, [
        ["Left Eye Light", `${fmt(iL, 2)}`],
        ["Right Eye Light", `${fmt(iR, 2)}`],
        ["Behavior", mode === "seek" ? "Seek Star 🌟" : "Shy (Avoid Light)"],
      ]);
    }

    const timer = setInterval(() => {
      const c = Math.cos(bot.theta);
      const s = Math.sin(bot.theta);
      const eLx = bot.x + c * 16 - s * 14;
      const eLy = bot.y + s * 16 + c * 14;
      const eRx = bot.x + c * 16 + s * 14;
      const eRy = bot.y + s * 16 - c * 14;
      const iL = lightAt(eLx, eLy);
      const iR = lightAt(eRx, eRy);
      const diff = (iL - iR) * (mode === "seek" ? 1 : -1);
      bot.theta += clamp(diff * 0.22, -0.18, 0.18);
      if (Math.hypot(beacon.x - bot.x, beacon.y - bot.y) > 42 || mode === "shy") {
        bot.x = clamp(bot.x + Math.cos(bot.theta) * 3.8, 35, 605);
        bot.y = clamp(bot.y + Math.sin(bot.theta) * 3.8, 35, 365);
        trail.push({ x: bot.x, y: bot.y });
        if (trail.length > 70) trail.shift();
      }
      render();
    }, 55);
    ctx.onCleanup(() => clearInterval(timer));

    ctx.controls.append(
      ctx.chipGroup(
        [
          ["seek", "🌟 Seek Light"],
          ["shy", "🌒 Light Shy"],
        ],
        mode,
        (v) => {
          mode = v;
          ctx.sfx.pop();
          render();
        },
      ),
      ctx.btn("↺ Reset Bot", () => {
        bot = { x: 120, y: 290, theta: -0.4 };
        trail = [];
        ctx.sfx.pop();
        render();
      }),
    );
    render();
  }

  const unit1Chapters = [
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
        summary: "Every robot repeats a feedback loop: sensors measure the world, control logic chooses a rule, and actuators move the body.",
        formula: "Sense (Whisker) → Think (Rule) → Act (Motors)",
        note: "Try switching the Think rule from Bounce Right to Stop on Bump.",
      },
      mount: mountSenseThinkAct,
    },
    {
      id: "loop-repeat-dance",
      tier: "3-6",
      icon: "💃",
      title: "Repeat Dance Loops",
      prompt: "Tap move cards to remix a routine and drag the loop dial to repeat it!",
      speech: {
        en: "A repeat loop runs the same dance steps over and over without rewriting them!",
        fr: "Une boucle répète les mêmes pas de danse sans les réécrire!",
        zh: "重复循环让机器人一遍又一遍跳出相同的舞步，不用重写指令！",
        yue: "重複循環令機械人重複跳同一組舞步，唔使寫咁多次！",
      },
      biggerIdea: {
        summary: "Loops pack repeating actions into one short instruction! Instead of writing 18 moves, you write 3 moves inside Repeat ×6.",
        formula: "Total Actions = Repeats × Steps per Loop",
        note: "Loops are the secret behind animations, games, and assembly-line robots.",
      },
      mount: mountLoopRepeatDance,
    },
    {
      id: "if-else-puddle-jump",
      tier: "3-6",
      icon: "🦘",
      title: "If / Else Puddle Jump",
      prompt: "Drag puddles onto the sidewalk and pick what the robot does IF a puddle appears!",
      speech: {
        en: "If there is a puddle ahead, jump over it; else keep rolling!",
        fr: "S'il y a une flaque devant, saute par-dessus; sinon avance!",
        zh: "如果前面有水坑就跳过去，否则继续往前滚！",
        yue: "如果前面有水氹就跳過去，否則繼續向前行！",
      },
      biggerIdea: {
        summary: "An If/Else branch lets a robot make smart choices in the moment based on what its sensors see right now.",
        formula: "IF condition THEN action_A ELSE action_B",
        note: "Watch the diamond flowchart highlight IF or ELSE as the robot approaches each puddle.",
      },
      mount: mountIfElsePuddleJump,
    },
    {
      id: "sequence-debug-order",
      tier: "3-6",
      icon: "🚀",
      title: "Sequence Bug Fixer",
      prompt: "Tap two step cards to swap them into the right order before rocket liftoff!",
      speech: {
        en: "Computers follow instructions in order! Put the four launch steps in sequence.",
        fr: "Les ordinateurs suivent l'ordre exact des étapes! Remets la fusée en ordre.",
        zh: "电脑会严格按顺序执行步骤，快来把发射步骤排对吧！",
        yue: "電腦會跟次序做步驟，快啲幫火箭排返啱次序啦！",
      },
      biggerIdea: {
        summary: "Order matters in code! Trying to blast off before putting on a space helmet is a sequence bug—debugging means fixing the order.",
        formula: "Sequence: Step 1 → Step 2 → Step 3 → Step 4",
        note: "Even one swapped pair changes what the program does.",
      },
      mount: mountSequenceDebugOrder,
    },
    {
      id: "turtle-square-loops",
      tier: "3-6",
      icon: "🐢",
      title: "Turtle Polygon Loops",
      prompt: "Pick a shape or drag the turtle handle to trace glowing polygons with loops!",
      speech: {
        en: "Step forward and turn the same corner angle inside a loop to draw shapes!",
        fr: "Avance et tourne du même angle dans une boucle pour dessiner des polygones!",
        zh: "让小海龟在循环里前进并转弯相同角度，画出正多边形和五角星！",
        yue: "叫小海龜喺循環入面行前再轉同一角度，畫出多邊形同星星！",
      },
      biggerIdea: {
        summary: "To close any regular polygon, the turtle's turns must add up to one full 360° circle!",
        formula: "Turn Angle = 360° / sides",
        note: "Try ★ Star: turning 144° five times wraps around twice (720°)!",
      },
      mount: mountTurtleSquareLoops,
    },
    {
      id: "toy-sorter-buckets",
      tier: "3-6",
      icon: "📦",
      title: "Toy Sorter Rules",
      prompt: "Pick a sorting rule so the conveyor gate sends matching toys into the green bin!",
      speech: {
        en: "Pick a rule for the gate so matching stars, blue toys, or circles go into the green bin.",
        fr: "Choisis une règle pour trier les étoiles, les jouets bleus ou les ronds!",
        zh: "选择一个分类规则，让传送带把符合条件的玩具送进绿色箱子！",
        yue: "揀一條分類規則，俾輸送帶將符合條件嘅玩具送入綠色箱！",
      },
      biggerIdea: {
        summary: "Every sorting machine asks a True/False question about each item—that True/False check is called a Boolean predicate.",
        formula: "Filter(item) ∈ {True, False}",
        note: "Tap a toy on the belt to skip ahead and test the next shape!",
      },
      mount: mountToySorterBuckets,
    },
    {
      id: "obstacle-whisker-bump",
      tier: "3-6",
      icon: "🍪",
      title: "Whisker Bump Maze",
      prompt: "Drag cushions around the room and watch bump whiskers guide the bot to the cookies!",
      speech: {
        en: "Drag cushions to build a maze and watch bump whiskers guide the robot to the cookies.",
        fr: "Déplace les coussins pour créer un labyrinthe jusqu'aux biscuits!",
        zh: "拖动抱枕搭出迷宫，看看触须怎么帮小机器人找到曲奇饼！",
        yue: "拖動咕𠱸擺出迷宮，睇下觸鬚點樣幫機械人搵到曲奇餅！",
      },
      biggerIdea: {
        summary: "Even simple touch whiskers let a floor robot explore an unknown room by backing up and turning whenever it feels a bump.",
        formula: "OnBump: back_up(); turn(Δθ); resume_toward(goal)",
        note: "This reactive pattern is how real robotic vacuums escape chair legs.",
      },
      mount: mountObstacleWhiskerBump,
    },
    {
      id: "beacon-glow-home",
      tier: "3-6",
      icon: "🌟",
      title: "Beacon Glow Home",
      prompt: "Drag the glowing star around the night garden to steer the two-eyed firefly bot!",
      speech: {
        en: "Drag the glowing star so the robot's two light-sensor eyes steer toward the brightness!",
        fr: "Déplace l'étoile lumineuse pour guider les deux capteurs de lumière du robot!",
        zh: "拖动发光的星星，看看小机器人的两只光感眼睛怎么追光回家！",
        yue: "拖動發光嘅星星，睇下機械人兩隻感光眼點樣追住光返屋企！",
      },
      biggerIdea: {
        summary: "Braitenberg light-seeking vehicles compare left and right brightness: when the left eye sees brighter glow, steering left aims straight at the star!",
        formula: "Δθ ∝ I_left − I_right   (Braitenberg Vehicle)",
        note: "Switch to Light Shy to flip the sign and watch it scurry into shadows!",
      },
      mount: mountBeaconGlowHome,
    },
  ];

  window.RoboticsUnit1Chapters = unit1Chapters.map((c) => ({
    ...c,
    mount: (ctx) => c.mount(wrapCtx(ctx)),
  }));

  // =========================================================================
  // 8-UNIT MANIFEST (68 Chapters across 3-6, 7-12, HS, UG, MS, PhD + Extra)
  // =========================================================================
  const units = [
    {
      id: "u1-early-coding-bots",
      level: "3-6",
      course: "Early Coding & Playful Bots",
      title: "Unit 1 · Sense, Sequence & Loops",
      shortTitle: "Unit 1 · Early Bots",
      icon: "🤖",
      script: "units/u1-early-coding-bots.js",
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
      id: "u2-cs-foundations-motion",
      level: "7-12",
      course: "Core Coding & Robot Motion",
      title: "Unit 2 · Data, Sorting & Wheel Motion",
      shortTitle: "Unit 2 · Coding & Motion",
      icon: "⚙️",
      script: "units/u2-cs-foundations-motion.js",
      chapters: [
        { id: "variables-state-boxes", tier: "7-12", title: "Variables & State Boxes", icon: "📦", prompt: "Assign numbers into memory boxes and trace x = x + step line by line!", formula: "x ← x + Δ" },
        { id: "binary-ascii-bits", tier: "7-12", title: "Binary & ASCII Bit Grid", icon: "💡", prompt: "Flip 8 glowing bits on and off to encode numbers and secret ASCII letters!", formula: "Σ b_k · 2^k  (0 ≤ N ≤ 255)" },
        { id: "recursion-fractal-tree", tier: "7-12", title: "Recursion Fractal Tree", icon: "🌳", prompt: "Drag the branch tip angle and step depth to see a function call itself!", formula: "T(d) → branch + 2·T(d−1)" },
        { id: "stack-queue-conveyor", tier: "7-12", title: "Stack vs Queue Conveyor", icon: "📚", prompt: "Push and Pop crates onto a LIFO Stack or FIFO Queue belt and trace order!", formula: "LIFO (Stack) vs FIFO (Queue)" },
        { id: "sort-bubble-insertion", tier: "7-12", title: "Bubble & Insertion Sort", icon: "📶", prompt: "Step, play, or shuffle bars to compare Bubble Sort vs Insertion Sort!", formula: "O(n²) swaps & shifts" },
        { id: "binary-search-split", tier: "7-12", title: "Binary Search Halving", icon: "🔍", prompt: "Tap a target number and watch binary search slice the array in half!", formula: "Steps ≤ ⌈log₂ N⌉" },
        { id: "line-follower", tier: "7-12", title: "Line-Follower PID Wobble", icon: "➰", prompt: "Pick a track or paint your own black line and tune sensor steering gain!", formula: "e = IR_L − IR_R  ⇒  Δω = k·e" },
        { id: "diff-drive", tier: "7-12", title: "Differential Drive & Arcs", icon: "⚙️", prompt: "Drag L and R wheel throttles to explore ICC turning radius and wheel slip!", formula: "R = (L/2)(v_R+v_L)/(v_R−v_L)" },
        { id: "arm-reach-2d", tier: "7-12", title: "2-Link Arm Reach", icon: "🦾", prompt: "Drag link lengths L₁ and L₂ and spin the gripper to map its reachable donut!", formula: "|L₁ − L₂| ≤ r ≤ L₁ + L₂" },
      ],
    },
    {
      id: "u3-algorithms-kinematics",
      level: "hs",
      course: "Algorithms & Kinematics",
      title: "Unit 3 · Search, DP, Servo & Arms",
      shortTitle: "Unit 3 · Algos & Arms",
      icon: "📐",
      script: "units/u3-algorithms-kinematics.js",
      chapters: [
        { id: "quicksort-heapsort-merge", tier: "hs", title: "Quicksort, Heapsort & Merge", icon: "⚡", prompt: "Switch between Quicksort, Heapsort, and Mergesort to compare O(n log n) traces!", formula: "T(n) = 2T(n/2) + O(n) = O(n log n)" },
        { id: "bfs-dfs-maze", tier: "hs", title: "BFS vs DFS Graph Explorer", icon: "🕸️", prompt: "Drag graph nodes and step BFS queue waves vs DFS deep dives!", formula: "O(|V| + |E|)" },
        {
          id: "bug2-astar",
          tier: "hs",
          title: "Dijkstra, A* & Bug2",
          icon: "🐛",
          prompt: "Tap cells to draw walls and compare Bug2 reactive vs A* & Dijkstra paths.",
          formula: "f(n) = g(n) + h(n)",
          speech: {
            en: "Compare Bug2 wall-hugging against A* shortest-path search.",
            fr: "Compare le contournement Bug2 à la recherche optimale A étoile.",
            zh: "对比 Bug2 沿墙绕行与 A星 最优路径规划。",
            yue: "對比 Bug2 貼牆繞行同 A星 最短路徑規劃。",
          },
        },
        { id: "hash-table-probing", tier: "hs", title: "Hash Table Chaining vs Probe", icon: "🗄️", prompt: "Insert keys and switch Chaining vs Linear Probing to inspect load-factor collisions!", formula: "h(k) = k mod m" },
        { id: "fsa-regex-machine", tier: "hs", title: "Finite Automata & Regex", icon: "🎰", prompt: "Tap input symbols a/b or test strings through a live DFA state diagram!", formula: "δ : Q × Σ → Q" },
        { id: "dp-grid-paths", tier: "hs", title: "Dynamic Programming Grid", icon: "🧮", prompt: "Tap cells to block paths and watch Pascal DP table sums update live!", formula: "dp[r][c] = dp[r−1][c] + dp[r][c−1]" },
        { id: "pid-robot", tier: "hs", title: "Servo PD/PID Spring-Damper", icon: "⚖️", prompt: "Tune Kp, Ki, and Kd gains for smooth wall tracking or pendulum balance.", formula: "u = Kp·e + Ki·∫e + Kd·ė" },
        { id: "arm-fk", tier: "hs", title: "Arm Forward Kinematics", icon: "📐", prompt: "Drag joint handles θ₁ and θ₂ to trace the reachable workspace ring.", formula: "x = L₁c₁ + L₂c₁₂" },
        { id: "arm-ik", tier: "hs", title: "Arm Inverse Kinematics", icon: "🎯", prompt: "Drag the target star and switch Elbow-Up vs Elbow-Down branches.", formula: "cos θ₂ = (r² − L₁² − L₂²)/(2L₁L₂)" },
      ],
    },
    {
      id: "u4-systems-estimation",
      level: "ug",
      course: "Systems, Graphs & Estimation",
      title: "Unit 4 · Trees, OS, Grids & EKF",
      shortTitle: "Unit 4 · Systems & EKF",
      icon: "🎓",
      script: "units/u4-systems-estimation.js",
      chapters: [
        { id: "avl-tree-rotations", tier: "ug", title: "AVL Tree Rotations", icon: "🌲", prompt: "Step insertions to trigger LL, RR, LR, and RL self-balancing rotations!", formula: "|h(L) − h(R)| ≤ 1" },
        { id: "kruskal-mst-unionfind", tier: "ug", title: "Kruskal MST & Union-Find", icon: "🌉", prompt: "Drag vertices and step Kruskal's algorithm with Disjoint-Set cycle detection!", formula: "O(E log E) · α(V)" },
        { id: "bellman-ford-neg", tier: "ug", title: "Bellman-Ford Negative Edges", icon: "📉", prompt: "Step V−1 relaxation passes across directed edges and toggle a negative cycle!", formula: "d[v] ← min(d[v], d[u] + w)" },
        { id: "lexer-ast-parser", tier: "ug", title: "Lexer & AST Parser", icon: "🧬", prompt: "Switch expressions to watch tokens parse into a live Abstract Syntax Tree!", formula: "Expr → Term ((+|−) Term)*" },
        { id: "os-cpu-scheduling", tier: "ug", title: "OS CPU Scheduling Gantt", icon: "⏱️", prompt: "Compare Round-Robin quantum slices against Priority & SJF scheduling!", formula: "Avg Wait = Σ(start − arrival)/N" },
        { id: "mutex-race-deadlock", tier: "ug", title: "Mutex Race & Deadlock", icon: "🔒", prompt: "Step thread interleavings to catch a data race or trigger AB-BA deadlock!", formula: "Lock(A)→Lock(B) ∥ Lock(B)→Lock(A)" },
        { id: "odom-drift-calibration", tier: "ug", title: "Odometry Drift & Wheel Bias", icon: "🧭", prompt: "Drag wheel diameter bias and noise to watch dead-reckoning drift diverge!", formula: "Δθ = (Δs_R − Δs_L) / b" },
        { id: "occupancy-grid-bayes", tier: "ug", title: "Occupancy-Grid Bayes Map", icon: "🗺️", prompt: "Drag the LiDAR robot around obstacles to update log-odds grid probabilities!", formula: "l_t = l_{t−1} + log(p/(1−p))" },
        { id: "ekf-covariance-ellipse", tier: "ug", title: "EKF Covariance Ellipse", icon: "🎯", prompt: "Predict motion growth vs beacon measurement updates on the 2σ ellipse!", formula: "K = P⁻Hᵀ(HP⁻Hᵀ + R)⁻¹" },
      ],
    },
    {
      id: "u5-distributed-control",
      level: "ms",
      course: "Graduate Algorithms & Control",
      title: "Unit 5 · NP, Raft, RRT*, MPC & LQR",
      shortTitle: "Unit 5 · Grad Control",
      icon: "🚀",
      script: "units/u5-distributed-control.js",
      chapters: [
        { id: "np-3sat-vertex-cover", tier: "ms", title: "NP Reduction: 3-SAT → VC", icon: "🧩", prompt: "Flip literal assignments and verify how 3-SAT maps to a Vertex Cover gadget!", formula: "3-SAT ≤_p Vertex Cover" },
        { id: "raft-leader-log", tier: "ms", title: "Raft Leader & Log Quorum", icon: "🗳️", prompt: "Kill a leader or send client writes to watch randomized election & commit!", formula: "Quorum = ⌊N/2⌋ + 1" },
        { id: "vector-clocks-causal", tier: "ms", title: "Vector Clocks & Causality", icon: "🕰️", prompt: "Tap events across 3 nodes to detect happens-before vs concurrent writes!", formula: "V(a) < V(b) ⟺ a → b" },
        { id: "particle-filter", tier: "ms", title: "Particle Filter Localization", icon: "✨", prompt: "Drive past pillars; 250 Monte Carlo particles on canvas collapse onto true pose!", formula: "w_t^(i) ∝ p(z_t | x_t^(i))" },
        { id: "rrt-star-planner", tier: "ms", title: "RRT* Sampling Motion Plan", icon: "🌿", prompt: "Drag obstacles and watch RRT* grow and rewire toward asymptotic shortest paths!", formula: "min cost(x_near) + d(x_near, x_new)" },
        { id: "mpc-trajectory", tier: "ms", title: "MPC Trajectory Control", icon: "🚀", prompt: "Drag the obstacle and tune horizon N to watch receding-horizon optimization!", formula: "min_U Σ (‖x_k − x*‖²_Q + ‖u_k‖²_R)" },
        { id: "lqr-riccati-poles", tier: "ms", title: "LQR Riccati Feedback Poles", icon: "🎚️", prompt: "Drag Q/R weights in the s-plane to place closed-loop poles and damp step response!", formula: "K = R⁻¹BᵀP,  AᵀP + PA − PBR⁻¹BᵀP + Q = 0" },
        { id: "jacobian-manipulability", tier: "ms", title: "Jacobian Manipulability", icon: "🥚", prompt: "Drag the 2-link arm toward boundaries to watch its velocity ellipsoid flatten!", formula: "μ = √det(JJᵀ) = L₁L₂|sin θ₂|" },
      ],
    },
    {
      id: "u6-compilers-autonomy",
      level: "phd",
      course: "Compilers, Concurrency & SLAM",
      title: "Unit 6 · Types, SSA, SLAM & Swarms",
      shortTitle: "Unit 6 · Compilers & SLAM",
      icon: "🧠",
      script: "units/u6-compilers-autonomy.js",
      chapters: [
        { id: "hindley-milner-types", tier: "ms", title: "Hindley-Milner Inference", icon: "🔠", prompt: "Pick lambda expressions and step unification to infer polymorphic types!", formula: "Γ ⊢ e : τ  (Robinson Unify)" },
        { id: "compiler-ssa-coloring", tier: "ms", title: "Compiler SSA & Graph Color", icon: "🎨", prompt: "Step liveness intervals and Chaitin k-coloring to pack registers with 0 spills!", formula: "χ(G_interference) ≤ k_regs" },
        { id: "gc-mark-sweep-gen", tier: "ms", title: "GC Mark-Sweep vs Gen", icon: "🧹", prompt: "Allocate objects, drop references, and run Mark-Sweep vs Generational minor GC!", formula: "Reachable(Roots) ⊆ Heap" },
        { id: "lockfree-cas-aba", tier: "phd", title: "Lock-Free CAS & ABA Bug", icon: "💍", prompt: "Step CAS threads to trigger an ABA pointer reuse bug—then fix with version tags!", formula: "CAS(ptr, ⟨old, v⟩, ⟨new, v+1⟩)" },
        { id: "pose-graph-slam", tier: "phd", title: "Pose-Graph SLAM Optimization", icon: "📍", prompt: "Drag a loop-closure node and run Gauss-Newton iterations to snap drift back!", formula: "min_x Σ e_ij(x)ᵀ Ω_ij e_ij(x)" },
        { id: "vio-imu-preint", tier: "phd", title: "VIO IMU Preintegration", icon: "📡", prompt: "Toggle IMU gyro bias and camera keyframes to watch drift fuse cleanly!", formula: "ΔR_ij, Δv_ij, Δp_ij on SE(3)" },
        { id: "impedance-control", tier: "ms", title: "Impedance & CBF Safety", icon: "🛡️", prompt: "Drag target past the egg or obstacle and tune stiffness K & CBF safety barrier!", formula: "F = K(x_d − x) − Bẋ   |   ḣ(x) ≥ −αh(x)" },
        { id: "swarm-rl", tier: "phd", title: "Swarm Consensus & RL", icon: "🐝", prompt: "Drag the target star and tune cohesion, alignment, and separation weights.", formula: "u_i = w_c(x̄−x_i) + w_a(v̄−v_i) + w_s Σ r_ij/‖r_ij‖²" },
      ],
    },
    {
      id: "u7-verification-wholebody",
      level: "phd",
      course: "Formal Verification & Frontier Control",
      title: "Unit 7 · Formal Proofs, HJB & ZMP",
      shortTitle: "Unit 7 · PhD Frontiers",
      icon: "🔬",
      script: "units/u7-verification-wholebody.js",
      chapters: [
        { id: "separation-logic-heap", tier: "phd", title: "Separation Logic Heap", icon: "🔗", prompt: "Split separating conjunction P * Q across heap cells and spot dangling aliases!", formula: "{x ↦ a * y ↦ b} [x]:=c {x ↦ c * y ↦ b}" },
        { id: "pbft-byzantine-quorum", tier: "phd", title: "Byzantine PBFT 3f+1 Quorum", icon: "🏛️", prompt: "Flip nodes traitor/honest to verify why 3f+1 nodes survive f Byzantine faults!", formula: "N ≥ 3f + 1,  Quorum = 2f + 1" },
        { id: "smt-dpll-cdcl", tier: "phd", title: "CDCL SAT Clause Learning", icon: "🧠", prompt: "Step implication graphs, hit a conflict, and learn a conflict clause to jump back!", formula: "(x₁ ∨ x₂) ∧ (¬x₁ ∨ x₃) ⇒ learned" },
        { id: "stochastic-hjb-control", tier: "phd", title: "Stochastic HJB Control", icon: "🌊", prompt: "Drag volatility σ and inspect optimal value V(x) & control u*(x) on the grid!", formula: "0 = min_u { L + V_x f + ½σ² V_xx }" },
        { id: "sim2real-domain-rand", tier: "phd", title: "Sim2Real Domain Rand", icon: "🎛️", prompt: "Widen friction/mass randomization on canvas to train a policy that survives real!", formula: "max_π 𝔼_{ξ∼𝒟_rand}[R(π, ξ)]" },
        { id: "diff-physics-adjoint", tier: "phd", title: "Diff Physics & Adjoints", icon: "🏀", prompt: "Drag target hoop and run adjoint gradient steps so a bounced ball hits the rim!", formula: "∂L/∂v₀ = (∂x_T/∂v₀)ᵀ ∂L/∂x_T" },
        { id: "whole-body-zmp-balance", tier: "phd", title: "Humanoid ZMP Balance", icon: "🤸", prompt: "Push the humanoid CoM handle and keep the Zero-Moment Point inside the foot!", formula: "x_ZMP = x_c − (z_c / g) ẍ_c" },
        { id: "crdt-mapreduce-merge", tier: "phd", title: "CRDT Lattice Convergence", icon: "🔀", prompt: "Send concurrent edits across partitions and merge via join-semilattice ⊔!", formula: "a ⊔ (b ⊔ c) = (a ⊔ b) ⊔ c" },
      ],
    },
    {
      id: "u8-frontiers-challenges",
      level: "phd",
      course: "Extra Material · Case Studies & Labs",
      title: "Unit 8 · Extra Material: Rovers, Git & Quantum",
      shortTitle: "Unit 8 · Extra Labs",
      icon: "🌟",
      isExtra: true,
      script: "units/u8-frontiers-challenges.js",
      chapters: [
        { id: "ultrasonic-avoid", tier: "3-6", isExtra: true, title: "Mars Rover Hazard Sonar", icon: "📡", prompt: "Drag Mars boulders into the arena; 3 sonar beams steer the rover to base!", formula: "d = (v_sound · t_echo) / 2" },
        { id: "warehouse-fleet-routing", tier: "7-12", isExtra: true, title: "Warehouse Fleet Routing", icon: "📦", prompt: "Tap aisle blocks and watch 4 warehouse bots reserve collision-free time slots!", formula: "MAPF: (x, y, t) reservation" },
        { id: "git-dag-rebase", tier: "hs", isExtra: true, title: "Git DAG Merge vs Rebase", icon: "🌿", prompt: "Commit on main/feature, then toggle 3-Way Merge vs Rebase to see DAG history!", formula: "C' = apply(C − LCA, main)" },
        { id: "compiler-dce-fold", tier: "ug", isExtra: true, title: "Compiler Constant Fold & DCE", icon: "✂️", prompt: "Toggle Constant Folding and Dead-Code Elimination passes to shrink the IR!", formula: "x=2+3 ⇒ x=5; dead branch pruned" },
        { id: "pid-vs-lqr-mpc-lab", tier: "ug", isExtra: true, title: "Challenge: Beat PID Overshoot", icon: "🏆", prompt: "Compare PID vs LQR vs MPC head-to-head on a sudden lane step challenge!", formula: "Settling t_s & Overshoot M_p" },
        { id: "raft-split-brain", tier: "ms", isExtra: true, title: "Self-Healing Raft Partition", icon: "⚡", prompt: "Cut the network into 2 vs 3 nodes and verify minority writes never commit!", formula: "Only ≥ ⌊N/2⌋ + 1 advances commitIndex" },
        { id: "bgp-prefix-trie", tier: "ms", isExtra: true, title: "DNS / BGP Longest-Prefix Trie", icon: "🌐", prompt: "Tap an IP packet bitstring to trace longest-prefix match down the radix trie!", formula: "argmax_{|p|} p ⊑ addr" },
        { id: "surgical-rcm-kinematics", tier: "phd", isExtra: true, title: "Surgical Robot RCM Constraint", icon: "🩺", prompt: "Drag the internal tip target while the trocar sleeve stays locked at the incision!", formula: "p_tip = p_RCM + d · û(q₁, q₂)" },
        { id: "quantum-swap-routing", tier: "phd", isExtra: true, title: "Quantum Circuit SWAP Routing", icon: "⚛️", prompt: "Tap coupling edges to insert SWAPs until logical CNOTs sit on adjacent qubits!", formula: "SWAP(q_a, q_b) = CNOT·CNOT·CNOT" },
      ],
    },
  ];

  function mount(container) {
    return S.mount(container, {
      id: "robotics",
      title: "CS & Robotics Lab",
      icon: "⚙️",
      units,
      initialChapters: window.RoboticsUnit1Chapters,
    });
  }

  return { mount, chapters: window.RoboticsUnit1Chapters, units };
})();
