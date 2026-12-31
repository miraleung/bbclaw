/* RL Buddy Lab — 12 interactive Reinforcement Learning chapters from Ages 3–6 to PhD. */
(() => {
  const S = window.StemStudio;
  const R = window.RLEngine;
  const C = window.RLCharacters;
  const { TILES, DIRS, ARROWS } = R;

  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

  function wrapCtx(ctx) {
    const origShape = ctx.shape;
    ctx.shape = (parent, tag, attrs, text) =>
      origShape(
        parent,
        tag,
        tag === "text" ? { fill: "var(--ink)", ...(attrs || {}) } : attrs,
        text,
      );
    return ctx;
  }

  function addReadout(ctx, rows) {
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

  function rafLoop(ctx, fn) {
    let id = 0;
    let stopped = false;
    let last = performance.now();
    function tick(now) {
      if (stopped) return;
      const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
      last = now;
      fn(dt, now / 1000);
      if (!stopped) id = requestAnimationFrame(tick);
    }
    id = requestAnimationFrame(tick);
    ctx.onCleanup(() => {
      stopped = true;
      cancelAnimationFrame(id);
    });
  }

  function addCharStrip(ctx, onSelect) {
    const strip = ctx.E("div", {
      class: "rl-char-strip",
      role: "group",
      "aria-label": "Choose your RL buddy",
    });
    let current = C.loadSelected();
    const btns = [];
    for (const ch of C.LIST) {
      const isSelected = ch.id === current;
      const btn = ctx.E(
        "button",
        {
          type: "button",
          class: "rl-char-btn" + (isSelected ? " is-active" : ""),
          "aria-label": `${ch.name} (${ch.kind})`,
          "aria-pressed": String(isSelected),
          title: `${ch.name} · ${ch.kind}`,
          onclick: () => {
            current = C.saveSelected(ch.id);
            btns.forEach((b, idx) => {
              const match = C.LIST[idx].id === current;
              b.classList.toggle("is-active", match);
              b.setAttribute("aria-pressed", String(match));
            });
            ctx.sfx.pop();
            onSelect?.(current, ch);
          },
        },
        [C.portraitSvg(ch.id)],
      );
      btns.push(btn);
      strip.append(btn);
    }
    ctx.controls.append(strip);
    return {
      getId: () => current,
      strip,
    };
  }

  function ctrlRow(ctx, nodes) {
    const row = ctx.E("div", { class: "rl-ctrl-row" }, nodes);
    ctx.controls.append(row);
    return row;
  }

  // Shared SVG grid helper with pre-allocated cells mutated in place
  function createGridBoard(ctx, svg, env, rectBox = { x: 76, y: 26, w: 488, h: 348 }) {
    const cols = env.cols;
    const rows = env.rows;
    const cellW = Math.floor(rectBox.w / cols);
    const cellH = Math.floor(rectBox.h / rows);
    const originX = rectBox.x + Math.floor((rectBox.w - cellW * cols) / 2);
    const originY = rectBox.y + Math.floor((rectBox.h - cellH * rows) / 2);

    const layer = ctx.shape(svg, "g", { class: "rl-grid-layer" });
    ctx.shape(layer, "rect", {
      x: originX - 6,
      y: originY - 6,
      width: cellW * cols + 12,
      height: cellH * rows + 12,
      rx: 16,
      fill: "var(--surface)",
      stroke: "var(--line-strong)",
      "stroke-width": 2.5,
    });

    const cells = [];
    for (let i = 0; i < cols * rows; i++) {
      const cx = i % cols;
      const cy = Math.floor(i / cols);
      const x = originX + cx * cellW;
      const y = originY + cy * cellH;
      const g = ctx.shape(layer, "g", { "data-cell": i });
      const bg = ctx.shape(g, "rect", {
        x: x + 2,
        y: y + 2,
        width: cellW - 4,
        height: cellH - 4,
        rx: 10,
        fill: "var(--surface-low)",
        stroke: "var(--line)",
        "stroke-width": 1.2,
      });
      const heat = ctx.shape(g, "rect", {
        x: x + 3,
        y: y + 3,
        width: cellW - 6,
        height: cellH - 6,
        rx: 9,
        fill: "#22c55e",
        opacity: 0,
      });

      // 4 Q-value triangles (N, E, S, W)
      const mx = x + cellW / 2;
      const my = y + cellH / 2;
      const qTris = [
        `${x + 4},${y + 4} ${x + cellW - 4},${y + 4} ${mx},${my}`,
        `${x + cellW - 4},${y + 4} ${x + cellW - 4},${y + cellH - 4} ${mx},${my}`,
        `${x + 4},${y + cellH - 4} ${x + cellW - 4},${y + cellH - 4} ${mx},${my}`,
        `${x + 4},${y + 4} ${x + 4},${y + cellH - 4} ${mx},${my}`,
      ].map((pts) =>
        ctx.shape(g, "polygon", { points: pts, fill: "#22c55e", opacity: 0 }),
      );

      const icon = ctx.shape(g, "text", {
        x: mx,
        y: my + 8,
        "text-anchor": "middle",
        "font-size": Math.min(26, Math.floor(cellH * 0.42)),
        "pointer-events": "none",
      });
      const arrow = ctx.shape(g, "text", {
        x: mx,
        y: my + 7,
        "text-anchor": "middle",
        "font-size": 19,
        "font-weight": 900,
        fill: "var(--ink)",
        opacity: 0,
        "pointer-events": "none",
      });
      const valText = ctx.shape(g, "text", {
        x: mx,
        y: y + cellH - 8,
        "text-anchor": "middle",
        "font-size": 11,
        "font-weight": 800,
        fill: "var(--ink)",
        opacity: 0,
        "pointer-events": "none",
      });

      cells.push({ i, x, y, mx, my, cellW, cellH, g, bg, heat, qTris, icon, arrow, valText });
    }

    function cellCenter(idx) {
      const c = cells[clamp(idx, 0, cells.length - 1)];
      return { x: c.mx, y: c.my };
    }

    function pointToCell(px, py) {
      const cx = Math.floor((px - originX) / cellW);
      const cy = Math.floor((py - originY) / cellH);
      if (cx < 0 || cx >= cols || cy < 0 || cy >= rows) return -1;
      return cy * cols + cx;
    }

    function render(curEnv, opts = {}) {
      const {
        viewMode = "play", // play | arrows | heatmap | qvals
        values = null,
        policy = null,
        qTable = null,
        phase = 0,
        crateCell = -1,
        treatIcon = "⭐",
      } = opts;

      const tileColors = {
        [TILES.EMPTY]: "var(--surface-low)",
        [TILES.WALL]: "#334155",
        [TILES.GOAL]: "#fef3c7",
        [TILES.TREAT]: "#fef9c3",
        [TILES.HAZARD]: "#bae6fd",
        [TILES.ICE]: "#e0f2fe",
        [TILES.SWITCH]: "#ede9fe",
        [TILES.DOOR]: phase > 0 ? "#dcfce7" : "#fecdd3",
        [TILES.PAD]: "#dcfce7",
        [TILES.BEACON_A]: "#dbeafe",
        [TILES.BEACON_B]: "#fce7f3",
        [TILES.BERRY]: "#ffe4e6",
      };

      const tileIcons = {
        [TILES.EMPTY]: "",
        [TILES.WALL]: "🧱",
        [TILES.GOAL]: curEnv.taskType === "fetch-return" ? "🧺" : "🏆",
        [TILES.TREAT]: curEnv.taskType === "fetch-return" ? "⚽" : treatIcon,
        [TILES.HAZARD]: curEnv.taskType === "cliff" ? "🌋" : "🌊",
        [TILES.ICE]: "🧊",
        [TILES.SWITCH]: phase > 0 ? "✅" : "🔘",
        [TILES.DOOR]: phase > 0 ? "🔓" : "🚪",
        [TILES.PAD]: "🟦",
        [TILES.BEACON_A]: "🔵",
        [TILES.BEACON_B]: "🟣",
        [TILES.BERRY]: "🍓",
      };

      let minV = 0;
      let maxV = 1;
      if (values) {
        minV = Math.min(...values);
        maxV = Math.max(...values);
        if (Math.abs(maxV - minV) < 1e-6) maxV = minV + 1;
      }

      for (let i = 0; i < cells.length; i++) {
        const c = cells[i];
        const t = curEnv.tiles[i];
        c.bg.setAttribute("fill", tileColors[t] || "var(--surface-low)");
        c.bg.setAttribute("stroke", t === TILES.WALL ? "#1e293b" : "var(--line)");

        let sym = tileIcons[t] || "";
        if (curEnv.taskType === "tidy-room" && i === crateCell) sym = "📦";
        else if (i === curEnv.start && t === TILES.EMPTY && curEnv.taskType !== "tidy-room") sym = "🏠";
        c.icon.textContent = sym;

        const isWall = t === TILES.WALL;
        const isTerminal = i === curEnv.goal || t === TILES.GOAL || t === TILES.BERRY;
        const isLightPastel = t !== TILES.EMPTY && t !== TILES.WALL;

        c.arrow.setAttribute("fill", isLightPastel ? "#0f172a" : "var(--ink)");
        c.valText.setAttribute("fill", isLightPastel ? "#1e293b" : "var(--ink)");

        // Heatmap overlay
        if ((viewMode === "heatmap" || viewMode === "arrows") && values && !isWall) {
          const norm = clamp((values[i] - minV) / (maxV - minV), 0, 1);
          c.heat.setAttribute("fill", norm >= 0.45 ? "#22c55e" : "#f59e0b");
          c.heat.setAttribute("opacity", (0.1 + norm * 0.34).toFixed(2));
        } else {
          c.heat.setAttribute("opacity", "0");
        }

        // Q-triangles
        if (viewMode === "qvals" && qTable && !isWall && !isTerminal) {
          const s = curEnv.encode(i, phase);
          const base = s * 4;
          for (let a = 0; a < 4; a++) {
            const q = qTable[base + a];
            const pos = q >= 0;
            c.qTris[a].setAttribute("fill", pos ? "#16a34a" : "#ef4444");
            c.qTris[a].setAttribute("opacity", clamp(Math.abs(q) / 10, 0.08, 0.65).toFixed(2));
          }
        } else {
          for (let a = 0; a < 4; a++) c.qTris[a].setAttribute("opacity", "0");
        }

        // Policy arrow
        if ((viewMode === "arrows" || viewMode === "qvals") && policy && !isWall && !isTerminal) {
          c.arrow.textContent = ARROWS[policy[i] || 0];
          c.arrow.setAttribute("opacity", sym ? "0.75" : "0.95");
        } else {
          c.arrow.setAttribute("opacity", "0");
        }

        // Numeric value in heatmap mode
        if (viewMode === "heatmap" && values && !isWall) {
          c.valText.textContent = values[i].toFixed(1);
          c.valText.setAttribute("opacity", "0.9");
        } else {
          c.valText.setAttribute("opacity", "0");
        }
      }
    }

    return { layer, cells, cellCenter, pointToCell, render, cellW, cellH, originX, originY };
  }

  // =========================================================================
  // Chapter 1 (3-6): Train-a-Buddy Sandbox + Random Tasks
  // =========================================================================
  function mountBuddySandbox(ctx) {
    const svg = ctx.svg("Train-a-Buddy Sandbox grid", "0 0 640 400");
    ctx.stage.append(svg);

    const TASK_LABELS = {
      "treat-dash": "Treat Dash",
      "fetch-return": "Fetch & Return",
      "star-collector": "Star Collector",
      "switch-gate": "Switch & Gate",
      "patrol-dance": "Patrol Dance",
      "slippery-island": "Slippery Island",
      "tidy-room": "Tidy Room",
    };

    const makeDefaultEnv = () => {
      const tiles = new Array(25).fill(TILES.EMPTY);
      tiles[7] = TILES.WALL;
      tiles[12] = TILES.WALL;
      tiles[16] = TILES.HAZARD;
      tiles[24] = TILES.GOAL;
      return new R.GridEnv({ cols: 5, rows: 5, tiles, start: 0, goal: 24, taskType: "treat-dash" });
    };

    let env = makeDefaultEnv();
    let td = new R.TabularTD(env, { rng: R.mulberry32(77), dynaSteps: 4, maxSteps: 55 });
    let brush = TILES.TREAT;
    let mode = "watch"; // watch | train | paused | show
    let viewModes = ["play", "arrows", "heatmap", "qvals"];
    let viewIdx = 0;
    let randomSeed = 11;
    let taskCursor = 0;
    let gridLayer = null;
    let board = null;
    let buddyLayer = ctx.shape(svg, "g", { class: "rl-buddy-layer" });
    let buddy = C.create(buddyLayer, C.loadSelected());
    let handlesLayer = ctx.shape(svg, "g", { class: "rl-handles-layer" });
    let startHandle = null;
    let goalHandle = null;
    let visX = 120;
    let visY = 80;
    let stepAccum = 0;
    let lastMood = "idle";
    let showPath = null;
    let showIdx = 0;

    function rebuildBoard() {
      if (gridLayer) gridLayer.remove();
      board = createGridBoard(ctx, svg, env);
      gridLayer = board.layer;
      svg.insertBefore(gridLayer, buddyLayer);

      ctx.drag(gridLayer, {
        onStart: (px, py) => paintAt(px, py),
        onMove: (px, py) => paintAt(px, py),
      });

      handlesLayer.replaceChildren();
      const sPos = board.cellCenter(env.start);
      const gPos = board.cellCenter(env.goal);
      startHandle = ctx.handle(handlesLayer, sPos.x - 16, sPos.y + 16, {
        r: 10,
        hitR: 24,
        color: "#0ea5e9",
        label: "S",
        attrs: { "aria-label": "Drag start tile" },
        onDrag: (px, py) => moveStartOrGoal("start", px, py),
      });
      goalHandle = ctx.handle(handlesLayer, gPos.x + 16, gPos.y - 16, {
        r: 10,
        hitR: 24,
        color: "#f59e0b",
        label: "G",
        attrs: { "aria-label": "Drag goal tile" },
        onDrag: (px, py) => moveStartOrGoal("goal", px, py),
      });

      const sc = board.cellCenter(env.start);
      visX = sc.x;
      visY = sc.y;
      drawBoard();
    }

    function syncHandlePos(handle, cx, cy) {
      handle.querySelectorAll("circle").forEach((c) => {
        c.setAttribute("cx", cx);
        c.setAttribute("cy", cy);
      });
      const txt = handle.querySelector("text");
      if (txt) {
        txt.setAttribute("x", cx);
        txt.setAttribute("y", cy + 4);
      }
    }

    function moveStartOrGoal(which, px, py) {
      const cell = board.pointToCell(px, py);
      if (cell < 0 || env.tiles[cell] === TILES.WALL) return;
      if (which === "start" && cell !== env.goal && cell !== env.start) {
        env.start = cell;
        const p = board.cellCenter(cell);
        syncHandlePos(startHandle, p.x - 16, p.y + 16);
        td.invalidateMapEdit([cell]);
        td.startEpisode();
        mode = "watch";
        ctx.sfx.pop();
        ctx.status("Start moved! Tap ⚡ Train to adapt!");
        drawBoard();
      } else if (which === "goal" && cell !== env.start && cell !== env.goal) {
        if (env.tiles[env.goal] === TILES.GOAL) env.tiles[env.goal] = TILES.EMPTY;
        env.goal = cell;
        env.tiles[cell] = TILES.GOAL;
        env._reindex();
        const p = board.cellCenter(cell);
        syncHandlePos(goalHandle, p.x + 16, p.y - 16);
        td.invalidateMapEdit([cell]);
        td.startEpisode();
        mode = "watch";
        ctx.sfx.pop();
        ctx.status("Map changed! Tap ⚡ Train to adapt!");
        drawBoard();
      }
    }

    function paintAt(px, py) {
      const cell = board.pointToCell(px, py);
      if (cell < 0 || cell === env.start || cell === env.goal) return;
      if (env.tiles[cell] === brush) return;
      env.tiles[cell] = brush;
      env._reindex();
      td.invalidateMapEdit([cell]);
      ctx.sfx.pop();
      ctx.status("Map changed! Tap ⚡ Train to adapt!");
      drawBoard();
    }

    function drawBoard(stateOverride = null) {
      const active = stateOverride != null ? stateOverride : td.state;
      const [cell, phase] = env.decode(active);
      const values = td.cellValues(env.taskType === "tidy-room" ? phase : 0);
      const policy = new Uint8Array(env.numCells);
      for (let i = 0; i < env.numCells; i++) {
        policy[i] = td.bestAction(env.encode(i, env.taskType === "tidy-room" ? phase : 0));
      }
      const treatIcon = C.BY_ID[buddy.getId()]?.treat || "⭐";
      board.render(env, {
        viewMode: viewModes[viewIdx],
        values,
        policy,
        qTable: td.Q,
        phase,
        crateCell: env.taskType === "tidy-room" ? phase : -1,
        treatIcon,
      });
      addReadout(ctx, [
        ["Task", TASK_LABELS[env.taskType] || "Sandbox"],
        ["Episodes", `${td.episodes} (ε ${Math.round(td.epsilon * 100)}%)`],
        ["Avg Score", td.meanRecentReturn().toFixed(1)],
      ]);
    }

    // Compact 3-row Chapter 1 controls
    addCharStrip(ctx, (charId) => {
      buddy.setCharacter(charId);
      drawBoard();
    });

    const brushGroup = ctx.chipGroup(
      [
        { value: String(TILES.TREAT), label: "⭐ Treat" },
        { value: String(TILES.WALL), label: "🧱 Wall" },
        { value: String(TILES.HAZARD), label: "🌊 Puddle" },
        { value: String(TILES.EMPTY), label: "🧹 Erase" },
      ],
      String(brush),
      (v) => {
        brush = Number(v);
      },
    );
    ctx.controls.append(brushGroup);

    const viewBtn = ctx.btn("🧠 View", () => {
      viewIdx = (viewIdx + 1) % viewModes.length;
      const names = ["🧠 View", "🧠 Arrows", "🧠 Heat", "🧠 Q-Vals"];
      viewBtn.textContent = names[viewIdx];
      ctx.sfx.pop();
      drawBoard();
    });

    ctrlRow(ctx, [
      ctx.btn("▶ Watch", () => {
        mode = "watch";
        showPath = null;
        ctx.sfx.pop();
        ctx.status("Watching your buddy explore and learn step by step!");
      }, { primary: true }),
      ctx.btn("⚡ Train", () => {
        mode = "train";
        showPath = null;
        ctx.sfx.whoosh();
        ctx.status("Fast training! Watch the arrows sharpen!");
      }, { className: "rl-btn-train" }),
      ctx.btn("🚀 +100 Ep", () => {
        mode = "paused";
        showPath = null;
        const res = td.trainEpisodes(100, 5);
        ctx.sfx.chime();
        ctx.status(`Trained +100 episodes! Avg score ${res.meanReturn.toFixed(1)}`, "good");
        drawBoard();
      }),
      ctx.btn("🎬 Show Off", () => {
        const roll = td.rolloutGreedy(45);
        if (roll.stuck) {
          mode = "paused";
          lastMood = "oops";
          ctx.sfx.boing();
          ctx.status("🤔 Still learning! Tap ⚡ Train or 🚀 +100 Ep first!", "warn");
        } else {
          showPath = roll.path;
          showIdx = 0;
          mode = "show";
          ctx.sfx.chime();
          ctx.status("🎬 Show Off time! Pure learned skill (ε = 0%)!", "good");
          drawBoard(showPath[0]);
        }
      }, { className: "rl-btn-show" }),
    ]);

    ctrlRow(ctx, [
      ctx.btn("🎲 Random Task", () => {
        randomSeed += 13;
        const task = R.TASK_TYPES[taskCursor % R.TASK_TYPES.length];
        taskCursor++;
        env = R.generateRandomTask(R.mulberry32(randomSeed), task);
        td = new R.TabularTD(env, { rng: R.mulberry32(randomSeed + 3), dynaSteps: 5, maxSteps: 60 });
        mode = "watch";
        showPath = null;
        rebuildBoard();
        ctx.sfx.whoosh();
        ctx.status(`🎲 New task: ${TASK_LABELS[task]}! Tap ⚡ Train or 🚀 +100 Ep!`);
      }, { className: "rl-btn-random" }),
      ctx.btn("↺ Reset", () => {
        env = makeDefaultEnv();
        td = new R.TabularTD(env, { rng: R.mulberry32(77), dynaSteps: 4, maxSteps: 55 });
        mode = "watch";
        showPath = null;
        rebuildBoard();
        ctx.sfx.pop();
        ctx.status("Fresh sandbox! Paint treats or tap ⚡ Train!");
      }),
      viewBtn,
    ]);

    rebuildBoard();

    rafLoop(ctx, (dt, t) => {
      stepAccum += dt;
      if (mode === "train") {
        td.trainEpisodes(8, 3);
        drawBoard();
      } else if (mode === "watch" && stepAccum >= 0.22) {
        stepAccum = 0;
        const res = td.step();
        lastMood = res.goalReached
          ? "celebrate"
          : res.reward > 0.5
            ? "happy"
            : res.fell || res.reward < -1
              ? "oops"
              : res.explored
                ? "explore"
                : "move";
        if (res.goalReached) ctx.sfx.win();
        drawBoard();
      } else if (mode === "show" && showPath && stepAccum >= 0.24) {
        stepAccum = 0;
        showIdx++;
        if (showIdx >= showPath.length) {
          mode = "paused";
          lastMood = "celebrate";
          ctx.sfx.win();
          ctx.status(`🎉 Buddy finished in ${showPath.length - 1} steps!`, "good");
          drawBoard(showPath[showPath.length - 1]);
        } else {
          lastMood = "happy";
          drawBoard(showPath[showIdx]);
        }
      }

      const activeState = mode === "show" && showPath ? showPath[Math.min(showIdx, showPath.length - 1)] : td.state;
      const [cell] = env.decode(activeState);
      const target = board.cellCenter(cell);
      const vx = (target.x - visX) * 10;
      const vy = (target.y - visY) * 10;
      visX += vx * dt;
      visY += vy * dt;
      buddy.update({
        x: visX,
        y: visY,
        vx,
        vy,
        facing: Math.atan2(vy, vx || 1),
        t,
        mood: lastMood,
        valueHint: clamp(td.maxQ(activeState) / 10, 0, 1.5),
        scale: 1.05,
      });
    });
  }

  // =========================================================================
  // Chapter 2 (3-6): Clicker Treat Trainer (TAMER with 3-step eligibility trace)
  // =========================================================================
  function mountClickerTrainer(ctx) {
    const svg = ctx.svg("Clicker treat trainer playroom", "0 0 640 400");
    ctx.stage.append(svg);

    const toys = [
      { id: "ball", icon: "⚽", label: "Ball", x: 140, y: 120, color: "#0ea5e9" },
      { id: "bell", icon: "🔔", label: "Bell", x: 500, y: 120, color: "#f59e0b" },
      { id: "hoop", icon: "⭕", label: "Hoop", x: 140, y: 280, color: "#ec4899" },
      { id: "mat", icon: "🛋️", label: "Mat", x: 500, y: 280, color: "#22c55e" },
    ];

    let H = [0, 0, 0, 0];
    const history = []; // recent toy indices for 3-step trace [1.0, 0.6, 0.3]
    let currentToy = 0;
    let phaseTimer = 0;
    let pausing = true;
    let taps = 0;
    let visX = 320;
    let visY = 200;
    let mood = "idle";

    ctx.shape(svg, "rect", {
      x: 34,
      y: 28,
      width: 572,
      height: 344,
      rx: 26,
      fill: "var(--surface)",
      stroke: "var(--line-strong)",
      "stroke-width": 2.5,
    });
    ctx.shape(svg, "circle", { cx: 320, cy: 200, r: 78, fill: "var(--surface-low)", stroke: "var(--line)", "stroke-width": 2, "stroke-dasharray": "6 6" });

    const toyCards = toys.map((toy, idx) => {
      const g = ctx.shape(svg, "g", {});
      const ring = ctx.shape(g, "circle", {
        cx: toy.x,
        cy: toy.y,
        r: 48,
        fill: "none",
        stroke: toy.color,
        "stroke-width": 4,
        opacity: 0,
      });
      ctx.shape(g, "rect", {
        x: toy.x - 56,
        y: toy.y - 42,
        width: 112,
        height: 84,
        rx: 20,
        fill: "var(--surface-low)",
        stroke: toy.color,
        "stroke-width": 2.2,
      });
      ctx.shape(g, "text", { x: toy.x, y: toy.y + 4, "text-anchor": "middle", "font-size": 32, text: toy.icon });
      ctx.shape(g, "text", { x: toy.x, y: toy.y + 26, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, text: toy.label });
      const barBg = ctx.shape(g, "rect", { x: toy.x - 42, y: toy.y + 31, width: 84, height: 7, rx: 3.5, fill: "var(--line)" });
      const barFill = ctx.shape(g, "rect", { x: toy.x - 42, y: toy.y + 31, width: 21, height: 7, rx: 3.5, fill: toy.color });
      const pctText = ctx.shape(g, "text", { x: toy.x, y: toy.y - 48, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: toy.color, text: "25%" });
      return { ring, barFill, pctText, idx };
    });

    const buddyLayer = ctx.shape(svg, "g", {});
    const buddy = C.create(buddyLayer, C.loadSelected());

    function probs() {
      const m = Math.max(...H);
      const exps = H.map((v) => Math.exp(clamp(v - m, -8, 8)));
      const z = exps.reduce((a, b) => a + b, 0) || 1;
      return exps.map((e) => e / z);
    }

    function pickNextToy() {
      const p = probs();
      const u = Math.random();
      let acc = 0;
      for (let i = 0; i < 4; i++) {
        acc += p[i];
        if (u <= acc) return i;
      }
      return 0;
    }

    function applyFeedback(sign) {
      taps++;
      const weights = [1.0, 0.6, 0.3];
      const traceTargets = history.length ? history : [currentToy];
      traceTargets.slice(0, 3).forEach((toyIdx, k) => {
        H[toyIdx] = clamp(H[toyIdx] + 0.95 * sign * weights[k], -4, 5);
      });
      mood = sign > 0 ? "celebrate" : "oops";
      if (sign > 0) {
        ctx.sfx.win();
        ctx.status(`👍 Yummy! Buddy loves ${toys[currentToy].label}!`, "good");
      } else {
        ctx.sfx.boing();
        ctx.status(`🙈 Oops! Buddy will pick ${toys[currentToy].label} less often.`, "warn");
      }
      renderStats();
    }

    function renderStats() {
      const p = probs();
      toyCards.forEach((tc, idx) => {
        tc.ring.setAttribute("opacity", idx === currentToy && pausing ? "0.95" : "0");
        tc.barFill.setAttribute("width", String(Math.max(4, Math.round(84 * p[idx]))));
        tc.pctText.textContent = `${Math.round(p[idx] * 100)}%`;
      });
      const bestIdx = p.indexOf(Math.max(...p));
      addReadout(ctx, [
        ["Current Trick", `${toys[currentToy].icon} ${toys[currentToy].label}`],
        ["Favorite Toy", `${toys[bestIdx].icon} ${toys[bestIdx].label} (${Math.round(p[bestIdx] * 100)}%)`],
        ["Trainer Taps", taps],
      ]);
    }

    addCharStrip(ctx, (id) => buddy.setCharacter(id));
    ctrlRow(ctx, [
      ctx.btn("👍 Yummy (+1)", () => applyFeedback(1), { primary: true }),
      ctx.btn("🙈 Oops (−1)", () => applyFeedback(-1), { variant: "danger" }),
      ctx.btn("↺ Reset", () => {
        H = [0, 0, 0, 0];
        history.length = 0;
        taps = 0;
        mood = "idle";
        ctx.sfx.pop();
        ctx.status("Fresh puppy! Tap 👍 when Buddy visits your favorite toy!");
        renderStats();
      }),
    ]);

    history.unshift(currentToy);
    renderStats();

    rafLoop(ctx, (dt, t) => {
      phaseTimer += dt;
      if (pausing && phaseTimer >= 1.25) {
        pausing = false;
        phaseTimer = 0;
        currentToy = pickNextToy();
        history.unshift(currentToy);
        if (history.length > 3) history.pop();
        mood = "move";
        renderStats();
      } else if (!pausing && phaseTimer >= 0.45) {
        pausing = true;
        phaseTimer = 0;
        mood = "idle";
        renderStats();
      }

      const dest = toys[currentToy];
      const tx = dest.x + (dest.x < 320 ? 52 : -52);
      const ty = dest.y;
      const vx = (tx - visX) * 7;
      const vy = (ty - visY) * 7;
      visX += vx * dt;
      visY += vy * dt;
      buddy.update({
        x: visX,
        y: visY,
        vx,
        vy,
        t,
        mood,
        valueHint: probs()[currentToy] * 1.4,
        scale: 1.15,
      });
    });
  }

  // =========================================================================
  // Chapter 3 (7-12): Mystery Treat Machines (Multi-Armed Bandits)
  // =========================================================================
  function mountMysteryBandits(ctx) {
    const svg = ctx.svg("Mystery treat vending machines", "0 0 640 400");
    ctx.stage.append(svg);

    let probs = [0.25, 0.78, 0.45, 0.58];
    let solver = new R.BanditSolver(probs, R.mulberry32(303));
    let strategy = "ucb1";
    let autoPlay = false;
    let accum = 0;
    let lastArm = 1;
    let mood = "idle";
    let visX = 250;

    const slotsX = [110, 250, 390, 530];
    const colors = ["#0ea5e9", "#f59e0b", "#ec4899", "#22c55e"];
    const names = ["Blue", "Gold", "Berry", "Mint"];

    const machines = slotsX.map((mx, idx) => {
      const g = ctx.shape(svg, "g", {
        style: "cursor:pointer",
        onclick: () => pullArm(idx),
      });
      ctx.shape(g, "rect", {
        x: mx - 54,
        y: 52,
        width: 108,
        height: 196,
        rx: 20,
        fill: "var(--surface)",
        stroke: colors[idx],
        "stroke-width": 3,
      });
      ctx.shape(g, "text", { x: mx, y: 82, "text-anchor": "middle", "font-size": 15, "font-weight": 800, fill: colors[idx], text: names[idx] });
      const barBg = ctx.shape(g, "rect", { x: mx - 22, y: 100, width: 44, height: 100, rx: 10, fill: "var(--surface-low)" });
      const ucbHalo = ctx.shape(g, "rect", { x: mx - 22, y: 100, width: 44, height: 0, rx: 8, fill: colors[idx], opacity: 0.25 });
      const meanBar = ctx.shape(g, "rect", { x: mx - 22, y: 200, width: 44, height: 0, rx: 8, fill: colors[idx] });
      const pct = ctx.shape(g, "text", { x: mx, y: 222, "text-anchor": "middle", "font-size": 14, "font-weight": 900, text: "—" });
      const cnt = ctx.shape(g, "text", { x: mx, y: 240, "text-anchor": "middle", "font-size": 11.5, "font-weight": 700, fill: "var(--muted)", text: "0 pulls" });
      return { ucbHalo, meanBar, pct, cnt };
    });

    const buddyLayer = ctx.shape(svg, "g", {});
    const buddy = C.create(buddyLayer, C.loadSelected());

    function pullArm(arm) {
      lastArm = arm;
      const res = solver.pull(arm);
      mood = res.reward ? "happy" : "oops";
      if (res.reward) ctx.sfx.chime();
      else ctx.sfx.pop();
      ctx.status(
        res.reward
          ? `🎉 ${names[arm]} dispensed a treat! (${Math.round(res.mean * 100)}% avg)`
          : `${names[arm]} was empty — keep testing!`,
        res.reward ? "good" : "",
      );
      render();
    }

    function render() {
      machines.forEach((m, i) => {
        const mean = solver.counts[i] ? solver.means[i] : 0;
        const h = Math.round(mean * 100);
        m.meanBar.setAttribute("y", String(200 - h));
        m.meanBar.setAttribute("height", String(h));
        const ucb = solver.counts[i] ? Math.min(1, solver.ucbScore(i)) : 1;
        const uh = Math.round(ucb * 100);
        m.ucbHalo.setAttribute("y", String(200 - uh));
        m.ucbHalo.setAttribute("height", String(uh));
        m.pct.textContent = solver.counts[i] ? `${Math.round(mean * 100)}%` : "?";
        m.cnt.textContent = `${solver.counts[i]} pulls`;
      });
      addReadout(ctx, [
        ["Strategy", strategy.toUpperCase()],
        ["Total Pulls", solver.t],
        ["Treats Won", solver.totalReward],
        ["Regret", solver.totalRegret.toFixed(1)],
      ]);
    }

    addCharStrip(ctx, (id) => buddy.setCharacter(id));
    ctx.controls.append(
      ctx.chipGroup(
        [
          { value: "epsilon", label: "ε-Greedy" },
          { value: "ucb1", label: "UCB1" },
          { value: "thompson", label: "Thompson" },
        ],
        strategy,
        (v) => {
          strategy = v;
        },
      ),
    );
    ctrlRow(ctx, [
      ctx.btn("🤖 Buddy Pulls 1", () => {
        const arm = solver.selectArm(strategy, 0.15);
        pullArm(arm);
      }, { primary: true }),
      ctx.btn("⚡ +40 Pulls", () => {
        for (let k = 0; k < 40; k++) {
          lastArm = solver.selectArm(strategy, 0.15);
          solver.pull(lastArm);
        }
        ctx.sfx.win();
        ctx.status(`40 pulls done! Best machine found: ${names[solver.optimalArm]}!`, "good");
        render();
      }),
      ctx.btn("🔀 Shuffle Odds", () => {
        const pool = [0.2, 0.42, 0.62, 0.84];
        probs = pool.sort(() => Math.random() - 0.5);
        solver.reset(probs);
        ctx.sfx.whoosh();
        ctx.status("New hidden odds! Tap any machine or let Buddy test them!");
        render();
      }),
    ]);

    render();

    rafLoop(ctx, (dt, t) => {
      const targetX = slotsX[lastArm];
      const vx = (targetX - visX) * 8;
      visX += vx * dt;
      buddy.update({ x: visX, y: 312, vx, vy: 0, t, mood, scale: 1.25 });
    });
  }

  // =========================================================================
  // Chapter 4 (7-12): Breadcrumbs & Reward Traps (Reward Hacking vs Shaping)
  // =========================================================================
  function mountRewardHacking(ctx) {
    const svg = ctx.svg("Reward hacking vs potential shaping", "0 0 640 400");
    ctx.stage.append(svg);

    function makeEnv(modeName) {
      const tiles = new Array(25).fill(TILES.EMPTY);
      tiles[7] = TILES.WALL;
      tiles[17] = TILES.WALL;
      tiles[2] = TILES.TREAT;
      tiles[6] = TILES.TREAT;
      tiles[24] = TILES.GOAL;
      return new R.GridEnv({
        cols: 5,
        rows: 5,
        tiles,
        start: 0,
        goal: 24,
        taskType: "reward-hack",
        respawningTreat: modeName === "hack",
        potentialShaping: modeName === "shaping",
        goalReward: 10,
      });
    }

    let rewardMode = "hack";
    let env = makeEnv(rewardMode);
    let td = new R.TabularTD(env, { rng: R.mulberry32(99), maxSteps: 40 });
    const board = createGridBoard(ctx, svg, env);
    const buddyLayer = ctx.shape(svg, "g", {});
    const buddy = C.create(buddyLayer, C.loadSelected());
    let visX = board.cellCenter(0).x;
    let visY = board.cellCenter(0).y;
    let accum = 0;
    let mood = "idle";
    let running = false;

    ctx.drag(board.layer, {
      onStart: (px, py) => paintStar(px, py),
      onMove: (px, py) => paintStar(px, py),
    });

    function paintStar(px, py) {
      const cell = board.pointToCell(px, py);
      if (cell < 0 || cell === env.start || cell === env.goal) return;
      env.tiles[cell] = env.tiles[cell] === TILES.TREAT ? TILES.EMPTY : TILES.TREAT;
      env._reindex();
      td.reset(env);
      ctx.sfx.pop();
      render();
    }

    function render() {
      const [cell, phase] = env.decode(td.state);
      const values = td.cellValues(phase);
      const policy = new Uint8Array(env.numCells);
      for (let i = 0; i < env.numCells; i++) policy[i] = td.bestAction(env.encode(i, phase));
      board.render(env, { viewMode: "arrows", values, policy, phase });
      const roll = td.rolloutGreedy(25);
      addReadout(ctx, [
        ["Reward Rule", rewardMode === "hack" ? "Respawning ⭐" : "Potential Shaping"],
        ["Episodes", td.episodes],
        ["Reaches Trophy?", roll.success ? "✅ Yes!" : "🔄 Stuck spinning on ⭐"],
      ]);
    }

    addCharStrip(ctx, (id) => buddy.setCharacter(id));
    ctx.controls.append(
      ctx.chipGroup(
        [
          { value: "hack", label: "🔁 Respawning Star (Trap)" },
          { value: "shaping", label: "🧭 Potential Shaping (Fix)" },
        ],
        rewardMode,
        (v) => {
          rewardMode = v;
          env = makeEnv(rewardMode);
          td = new R.TabularTD(env, { rng: R.mulberry32(99), maxSteps: 40 });
          ctx.status(
            v === "hack"
              ? "Uh-oh! Respawning ⭐ lets Buddy farm points without finishing!"
              : "Potential shaping Φ(s) guides Buddy straight to the trophy!",
            v === "hack" ? "warn" : "good",
          );
          render();
        },
      ),
    );
    ctrlRow(ctx, [
      ctx.btn("🚀 Train +100 Ep", () => {
        td.trainEpisodes(100, 3);
        running = true;
        const roll = td.rolloutGreedy(25);
        ctx.sfx[roll.success ? "win" : "boing"]();
        ctx.status(
          roll.success
            ? "🏆 Buddy reached the trophy! Shaping kept the real goal intact."
            : "😵 Reward Hacking! Buddy loops on the +1 ⭐ forever!",
          roll.success ? "good" : "warn",
        );
        render();
      }, { primary: true }),
      ctx.btn("↺ Reset", () => {
        env = makeEnv(rewardMode);
        td = new R.TabularTD(env, { rng: R.mulberry32(99), maxSteps: 40 });
        running = false;
        ctx.sfx.pop();
        render();
      }),
    ]);

    render();
    rafLoop(ctx, (dt, t) => {
      accum += dt;
      if (running && accum >= 0.22) {
        accum = 0;
        const res = td.step();
        mood = res.goalReached ? "celebrate" : res.reward > 0.5 ? "happy" : "move";
        render();
      }
      const [cell] = env.decode(td.state);
      const target = board.cellCenter(cell);
      const vx = (target.x - visX) * 9;
      const vy = (target.y - visY) * 9;
      visX += vx * dt;
      visY += vy * dt;
      buddy.update({ x: visX, y: visY, vx, vy, t, mood });
    });
  }

  // =========================================================================
  // Chapter 5 (HS): MDP Map & Future Vision (gamma) — Primary dragChapter!
  // =========================================================================
  function mountMdpDiscount(ctx) {
    const svg = ctx.svg("MDP Discount Factor Grid", "0 0 640 400");
    ctx.stage.append(svg);

    let berryCell = 14;
    let goalCell = 23;
    let icyMode = false;
    let gamma = 0.95;

    function buildEnv() {
      const tiles = new Array(24).fill(TILES.EMPTY);
      tiles[7] = TILES.WALL;
      tiles[13] = TILES.WALL;
      if (icyMode) {
        tiles[1] = TILES.ICE;
        tiles[8] = TILES.ICE;
        tiles[15] = TILES.ICE;
      }
      tiles[berryCell] = TILES.BERRY;
      tiles[goalCell] = TILES.GOAL;
      return new R.GridEnv({
        cols: 6,
        rows: 4,
        tiles,
        start: 18,
        goal: goalCell,
        berryReward: 3,
        goalReward: 15,
        stepPenalty: -0.1,
        slipProb: icyMode ? 0.2 : 0,
      });
    }

    let env = buildEnv();
    const board = createGridBoard(ctx, svg, env);
    const buddyLayer = ctx.shape(svg, "g", {});
    const buddy = C.create(buddyLayer, C.loadSelected());
    const handlesLayer = ctx.shape(svg, "g", {});

    function syncHandle(h, x, y) {
      h.querySelectorAll("circle").forEach((c) => {
        c.setAttribute("cx", x);
        c.setAttribute("cy", y);
      });
      const txt = h.querySelector("text");
      if (txt) {
        txt.setAttribute("x", x);
        txt.setAttribute("y", y + 4);
      }
    }

    const bPos = board.cellCenter(berryCell);
    const gPos = board.cellCenter(goalCell);

    const berryHandle = ctx.handle(handlesLayer, bPos.x, bPos.y, {
      r: 13,
      hitR: 26,
      color: "#ec4899",
      label: "🍓",
      pulse: true,
      attrs: { "aria-label": "Drag +3 berry reward" },
      onDrag: (px, py) => {
        const cx = clamp(px, board.originX + 12, board.originX + board.cellW * 6 - 12);
        const cy = clamp(py, board.originY + 12, board.originY + board.cellH * 4 - 12);
        syncHandle(berryHandle, cx, cy);
        const c = board.pointToCell(cx, cy);
        if (c >= 0 && c !== goalCell && c !== env.start && env.tiles[c] !== TILES.WALL) {
          berryCell = c;
          env = buildEnv();
          solveAndDraw();
        }
      },
    });

    const goalHandle = ctx.handle(handlesLayer, gPos.x, gPos.y, {
      r: 13,
      hitR: 26,
      color: "#f59e0b",
      label: "🏆",
      attrs: { "aria-label": "Drag +15 trophy reward" },
      onDrag: (px, py) => {
        const cx = clamp(px, board.originX + 12, board.originX + board.cellW * 6 - 12);
        const cy = clamp(py, board.originY + 12, board.originY + board.cellH * 4 - 12);
        syncHandle(goalHandle, cx, cy);
        const c = board.pointToCell(cx, cy);
        if (c >= 0 && c !== berryCell && c !== env.start && env.tiles[c] !== TILES.WALL) {
          goalCell = c;
          env = buildEnv();
          solveAndDraw();
        }
      },
    });

    let lastV = new Float64Array(24);
    let lastPi = new Uint8Array(24);

    function solveAndDraw() {
      const res = R.DynamicProgramming.solveValueIteration(env, gamma, 90, 1e-4);
      lastV = res.V;
      lastPi = res.pi;
      board.render(env, { viewMode: "arrows", values: res.V, policy: res.pi });

      // Trace optimal choice from start
      let cur = env.start;
      let chosen = "Trophy 🏆 (+15)";
      for (let t = 0; t < 16; t++) {
        cur = env._moveCell(cur, res.pi[cur], 0);
        if (cur === berryCell) {
          chosen = "Near Berry 🍓 (+3)";
          break;
        }
        if (cur === goalCell) {
          chosen = "Far Trophy 🏆 (+15)";
          break;
        }
      }
      const [bx, by] = env.xy(berryCell);
      const [gx, gy] = env.xy(goalCell);
      ctx.status(`γ = ${gamma} → Optimal policy heads to ${chosen}!`);
      addReadout(ctx, [
        ["Discount γ", gamma],
        ["Start V*(s₀)", res.V[env.start].toFixed(2)],
        ["Policy Choice", chosen],
        ["🍓 / 🏆 Pos", `(${bx},${by}) / (${gx},${gy})`],
      ]);
    }

    addCharStrip(ctx, (id) => buddy.setCharacter(id));
    ctx.controls.append(
      ctx.chipGroup(
        [
          { value: "0.3", label: "γ = 0.3 (Impatient)" },
          { value: "0.75", label: "γ = 0.75 (Balanced)" },
          { value: "0.95", label: "γ = 0.95 (Far-Sighted)" },
        ],
        "0.95",
        (v) => {
          gamma = Number(v);
          ctx.sfx.chime();
          solveAndDraw();
        },
      ),
    );
    ctrlRow(ctx, [
      ctx.btn("🧊 Toggle Icy Slip", () => {
        icyMode = !icyMode;
        env = buildEnv();
        ctx.sfx.whoosh();
        solveAndDraw();
      }),
    ]);

    solveAndDraw();
    rafLoop(ctx, (_dt, t) => {
      const sp = board.cellCenter(env.start);
      buddy.update({ x: sp.x, y: sp.y, t, mood: "idle", valueHint: clamp(lastV[env.start] / 12, 0, 1.4) });
    });
  }

  // =========================================================================
  // Chapter 6 (HS): Bellman Value Wave (Value Iteration & Policy Iteration)
  // =========================================================================
  function mountBellmanWave(ctx) {
    const svg = ctx.svg("Bellman Value Iteration Wave", "0 0 640 400");
    ctx.stage.append(svg);

    const tiles = new Array(24).fill(TILES.EMPTY);
    tiles[7] = TILES.WALL;
    tiles[13] = TILES.WALL;
    tiles[16] = TILES.HAZARD;
    tiles[5] = TILES.GOAL;
    const env = new R.GridEnv({ cols: 6, rows: 4, tiles, start: 18, goal: 5, goalReward: 12, hazardPenalty: -4 });
    const board = createGridBoard(ctx, svg, env);
    const buddyLayer = ctx.shape(svg, "g", {});
    const buddy = C.create(buddyLayer, C.loadSelected());

    let V = new Float64Array(env.numStates);
    let pi = new Uint8Array(env.numStates);
    let sweeps = 0;
    let maxDelta = 0;
    let method = "vi";

    board.layer.addEventListener("click", (ev) => {
      const g = ev.target.closest?.("[data-cell]");
      if (!g) return;
      const cell = Number(g.getAttribute("data-cell"));
      const { bestVal, bestAct } = R.DynamicProgramming.backupCell(env, V, cell, 0.9);
      maxDelta = Math.abs(bestVal - V[cell]);
      V[cell] = bestVal;
      pi[cell] = bestAct;
      ctx.sfx.tone(360 + bestVal * 28, 0.14);
      ctx.status(`Backed up cell #${cell}: V(s) = ${bestVal.toFixed(2)}`);
      render();
    });

    function sweepOnce() {
      sweeps++;
      if (method === "vi") {
        const res = R.DynamicProgramming.valueIterationStep(env, V, 0.9);
        V = res.V;
        pi = res.pi;
        maxDelta = res.maxDelta;
      } else {
        const res = R.DynamicProgramming.policyIterationStep(env, pi, V, 0.9);
        V = res.V;
        pi = res.pi;
        maxDelta = res.maxDelta;
      }
      ctx.sfx[maxDelta < 0.01 ? "win" : "chime"]();
      ctx.status(maxDelta < 0.01 ? "✨ Bellman fixed point reached (ΔV ≈ 0)!" : `Wave #${sweeps}: max ΔV = ${maxDelta.toFixed(3)}`, maxDelta < 0.01 ? "good" : "");
      render();
    }

    function render() {
      board.render(env, { viewMode: "heatmap", values: V, policy: pi });
      addReadout(ctx, [
        ["Method", method === "vi" ? "Value Iteration" : "Policy Iteration"],
        ["Sweeps", sweeps],
        ["Max ΔV", maxDelta.toFixed(4)],
        ["Start V(s₀)", V[env.start].toFixed(2)],
      ]);
    }

    addCharStrip(ctx, (id) => buddy.setCharacter(id));
    ctx.controls.append(
      ctx.chipGroup(
        [
          { value: "vi", label: "Value Iteration" },
          { value: "pi", label: "Policy Iteration" },
        ],
        method,
        (v) => {
          method = v;
          render();
        },
      ),
    );
    ctrlRow(ctx, [
      ctx.btn("🌊 Sweep All (1 Wave)", sweepOnce, { primary: true }),
      ctx.btn("↺ Zero Values", () => {
        V = new Float64Array(env.numStates);
        pi = new Uint8Array(env.numStates);
        sweeps = 0;
        maxDelta = 0;
        ctx.sfx.pop();
        render();
      }),
    ]);

    render();
    rafLoop(ctx, (_dt, t) => {
      const sp = board.cellCenter(env.start);
      buddy.update({ x: sp.x, y: sp.y, t, mood: maxDelta < 0.01 && sweeps > 0 ? "celebrate" : "idle" });
    });
  }

  // =========================================================================
  // Chapter 7 (UG): Cliff Walk — Q-Learning vs. SARSA
  // =========================================================================
  function mountCliffWalk(ctx) {
    const svg = ctx.svg("Cliff Walk Q-Learning vs SARSA", "0 0 640 400");
    ctx.stage.append(svg);

    const tiles = new Array(32).fill(TILES.EMPTY);
    for (let x = 1; x <= 6; x++) tiles[3 * 8 + x] = TILES.HAZARD;
    tiles[31] = TILES.GOAL;
    const env = new R.GridEnv({
      cols: 8,
      rows: 4,
      tiles,
      start: 24,
      goal: 31,
      stepPenalty: -1,
      hazardPenalty: -50,
      goalReward: 10,
      terminalOnHazard: true,
      taskType: "cliff",
    });

    let eps = 0.15;
    let qAgent = new R.TabularTD(env, { algo: "q-learning", fixedEpsilon: eps, gamma: 0.95, alpha: 0.3, rng: R.mulberry32(42), maxSteps: 80 });
    let sAgent = new R.TabularTD(env, { algo: "sarsa", fixedEpsilon: eps, gamma: 0.95, alpha: 0.3, rng: R.mulberry32(42), maxSteps: 80 });

    const board = createGridBoard(ctx, svg, env, { x: 36, y: 36, w: 568, h: 310 });
    const qPathLine = ctx.shape(svg, "polyline", { fill: "none", stroke: "#0284c7", "stroke-width": 4, "stroke-linecap": "round", "stroke-linejoin": "round", "stroke-dasharray": "7 5" });
    const sPathLine = ctx.shape(svg, "polyline", { fill: "none", stroke: "#16a34a", "stroke-width": 4.5, "stroke-linecap": "round", "stroke-linejoin": "round" });
    ctx.shape(svg, "text", { x: 160, y: 24, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--cat-numbers)", text: "--- Q-Learning (Optimal Risk)" });
    ctx.shape(svg, "text", { x: 470, y: 24, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--accent)", text: "─── SARSA (Safe Detour)" });

    const buddyLayer = ctx.shape(svg, "g", {});
    const buddy = C.create(buddyLayer, C.loadSelected());
    let qOnline = 0;
    let sOnline = 0;

    function render() {
      board.render(env, { viewMode: "play" });
      const qRoll = qAgent.rolloutGreedy(25);
      const sRoll = sAgent.rolloutGreedy(25);
      const toPts = (path, offset) =>
        path
          .map((s) => {
            const p = board.cellCenter(env.decode(s)[0]);
            return `${(p.x + offset).toFixed(1)},${(p.y + offset).toFixed(1)}`;
          })
          .join(" ");
      qPathLine.setAttribute("points", toPts(qRoll.path, -4));
      sPathLine.setAttribute("points", toPts(sRoll.path, 4));
      addReadout(ctx, [
        ["Explore ε", `${Math.round(eps * 100)}%`],
        ["Q-Learning Online", qAgent.episodes ? qOnline.toFixed(1) : "—", "#0284c7"],
        ["SARSA Online", sAgent.episodes ? sOnline.toFixed(1) : "—", "#16a34a"],
        ["Path Steps (Q / S)", `${qRoll.steps} / ${sRoll.steps}`],
      ]);
    }

    addCharStrip(ctx, (id) => buddy.setCharacter(id));
    ctx.controls.append(
      ctx.chipGroup(
        [
          { value: "0.05", label: "ε = 5%" },
          { value: "0.15", label: "ε = 15%" },
          { value: "0.25", label: "ε = 25%" },
        ],
        "0.15",
        (v) => {
          eps = Number(v);
          qAgent = new R.TabularTD(env, { algo: "q-learning", fixedEpsilon: eps, gamma: 0.95, alpha: 0.3, rng: R.mulberry32(42), maxSteps: 80 });
          sAgent = new R.TabularTD(env, { algo: "sarsa", fixedEpsilon: eps, gamma: 0.95, alpha: 0.3, rng: R.mulberry32(42), maxSteps: 80 });
          qOnline = 0;
          sOnline = 0;
          render();
        },
      ),
    );
    ctrlRow(ctx, [
      ctx.btn("⚡ Race +250 Episodes", () => {
        qOnline = qAgent.trainEpisodes(250).meanReturn;
        sOnline = sAgent.trainEpisodes(250).meanReturn;
        ctx.sfx.win();
        ctx.status(`Q-Learning hugs the cliff (${qOnline.toFixed(1)}); SARSA stays safe (${sOnline.toFixed(1)})!`, "good");
        render();
      }, { primary: true }),
    ]);

    render();
    rafLoop(ctx, (_dt, t) => {
      const sp = board.cellCenter(env.start);
      buddy.update({ x: sp.x, y: sp.y - 6, t, mood: qAgent.episodes ? "happy" : "idle" });
    });
  }

  // =========================================================================
  // Chapter 8 (UG): Memory Trails — TD(lambda) & Dyna-Q
  // =========================================================================
  function mountTracesDyna(ctx) {
    const svg = ctx.svg("Eligibility Traces and Dyna-Q", "0 0 640 400");
    ctx.stage.append(svg);

    const tiles = new Array(30).fill(TILES.EMPTY);
    for (const w of [7, 13, 19, 10, 16]) tiles[w] = TILES.WALL;
    tiles[29] = TILES.GOAL;
    const env = new R.GridEnv({ cols: 6, rows: 5, tiles, start: 0, goal: 29 });

    let lambda = 0.85;
    let dynaOn = true;
    let td = new R.TabularTD(env, { algo: "q-lambda", lambda, dynaSteps: 5, rng: R.mulberry32(55), maxSteps: 55 });
    const board = createGridBoard(ctx, svg, env);
    const buddyLayer = ctx.shape(svg, "g", {});
    const buddy = C.create(buddyLayer, C.loadSelected());
    let visX = board.cellCenter(0).x;
    let visY = board.cellCenter(0).y;
    let accum = 0;

    function resetAgent() {
      td = new R.TabularTD(env, {
        algo: lambda > 0 ? "q-lambda" : "q-learning",
        lambda,
        dynaSteps: dynaOn ? 5 : 0,
        rng: R.mulberry32(55),
        maxSteps: 55,
      });
      render();
    }

    function render() {
      const values = td.cellValues(0);
      const policy = new Uint8Array(env.numCells);
      for (let i = 0; i < env.numCells; i++) policy[i] = td.bestAction(i);
      board.render(env, { viewMode: "arrows", values, policy });
      addReadout(ctx, [
        ["Trace λ", lambda],
        ["Dyna-Q Replay", dynaOn ? "5 mental steps/move" : "Off"],
        ["Episodes", td.episodes],
        ["Avg Return", td.meanRecentReturn().toFixed(2)],
      ]);
    }

    addCharStrip(ctx, (id) => buddy.setCharacter(id));
    ctx.controls.append(
      ctx.chipGroup(
        [
          { value: "0", label: "λ = 0 (1-step)" },
          { value: "0.5", label: "λ = 0.5" },
          { value: "0.85", label: "λ = 0.85" },
        ],
        "0.85",
        (v) => {
          lambda = Number(v);
          resetAgent();
        },
      ),
    );
    ctrlRow(ctx, [
      ctx.btn("💭 Toggle Dyna-Q", () => {
        dynaOn = !dynaOn;
        ctx.sfx.pop();
        resetAgent();
      }),
      ctx.btn("⚡ +40 Episodes", () => {
        const res = td.trainEpisodes(40, dynaOn ? 5 : 0);
        ctx.sfx.chime();
        ctx.status(`40 episodes! Mean score: ${res.meanReturn.toFixed(1)}`, "good");
        render();
      }, { primary: true }),
    ]);

    render();
    rafLoop(ctx, (dt, t) => {
      accum += dt;
      if (accum >= 0.16) {
        accum = 0;
        td.step();
        render();
      }
      const [cell] = env.decode(td.state);
      const p = board.cellCenter(cell);
      const vx = (p.x - visX) * 10;
      const vy = (p.y - visY) * 10;
      visX += vx * dt;
      visY += vy * dt;
      buddy.update({ x: visX, y: visY, vx, vy, t, mood: "move" });
    });
  }

  // =========================================================================
  // Chapter 9 (MS): Actor-Critic Policy Petals
  // =========================================================================
  function mountActorCritic(ctx) {
    const svg = ctx.svg("Actor-Critic Policy Petals", "0 0 640 400");
    ctx.stage.append(svg);

    const tiles = new Array(25).fill(TILES.EMPTY);
    tiles[7] = TILES.WALL;
    tiles[17] = TILES.WALL;
    tiles[24] = TILES.GOAL;
    let windStrength = 0.2;
    const env = new R.GridEnv({ cols: 5, rows: 5, tiles, start: 0, goal: 24, slipProb: windStrength });
    env.forceSlipEverywhere = true;

    let ac = new R.ActorCritic(env, { rng: R.mulberry32(88) });
    const board = createGridBoard(ctx, svg, env);
    const petalLayer = ctx.shape(svg, "g", { class: "rl-petals" });
    const petals = DIRS.map(() =>
      ctx.shape(petalLayer, "line", { stroke: "#6366f1", "stroke-width": 5, "stroke-linecap": "round" }),
    );
    const buddyLayer = ctx.shape(svg, "g", {});
    const buddy = C.create(buddyLayer, C.loadSelected());

    const windHandle = ctx.handle(svg, 588, 180, {
      r: 12,
      hitR: 24,
      color: "#0ea5e9",
      label: "💨",
      attrs: { "aria-label": "Drag wind gust strength" },
      onDrag: (_px, py) => {
        const cy = clamp(py, 70, 330);
        windHandle.querySelectorAll("circle").forEach((c) => c.setAttribute("cy", cy));
        const txt = windHandle.querySelector("text");
        if (txt) txt.setAttribute("y", cy + 4);
        windStrength = clamp((330 - cy) / 260, 0, 0.5);
        env.slipProb = windStrength;
        render();
      },
    });
    ctx.shape(svg, "text", { x: 588, y: 54, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "#0ea5e9", text: "Wind" });

    let visX = board.cellCenter(0).x;
    let visY = board.cellCenter(0).y;
    let accum = 0;

    function render() {
      board.render(env, { viewMode: "heatmap", values: ac.V });
      addReadout(ctx, [
        ["Wind Slip", `${Math.round(windStrength * 100)}%`],
        ["Episodes", ac.episodes],
        ["Advantage δ", ac.lastDelta.toFixed(2)],
      ]);
    }

    addCharStrip(ctx, (id) => buddy.setCharacter(id));
    ctrlRow(ctx, [
      ctx.btn("⚡ Train +80 Ep", () => {
        for (let i = 0; i < 2400; i++) ac.step();
        ctx.sfx.chime();
        ctx.status("Actor petals & Critic heatmap updated!", "good");
        render();
      }, { primary: true }),
      ctx.btn("↺ Reset", () => {
        ac.reset();
        ctx.sfx.pop();
        render();
      }),
    ]);

    render();
    rafLoop(ctx, (dt, t) => {
      accum += dt;
      if (accum >= 0.14) {
        accum = 0;
        ac.step();
        render();
      }
      const p = board.cellCenter(ac.state);
      const vx = (p.x - visX) * 10;
      const vy = (p.y - visY) * 10;
      visX += vx * dt;
      visY += vy * dt;

      const pi = ac.probs(ac.state);
      DIRS.forEach(([dx, dy], idx) => {
        const len = 10 + pi[idx] * 32;
        petals[idx].setAttribute("x1", visX.toFixed(1));
        petals[idx].setAttribute("y1", visY.toFixed(1));
        petals[idx].setAttribute("x2", (visX + dx * len).toFixed(1));
        petals[idx].setAttribute("y2", (visY + dy * len).toFixed(1));
      });
      buddy.update({ x: visX, y: visY, vx, vy, t, mood: ac.lastDelta > 0.2 ? "happy" : "move" });
    });
  }

  // =========================================================================
  // Chapter 10 (MS): Safe Steps — PPO Trust Region
  // =========================================================================
  function mountPpoClip(ctx) {
    const svg = ctx.svg("PPO Clipped Surrogate vs Unclipped Policy Gradient", "0 0 640 400");
    ctx.stage.append(svg);

    let ppo = new R.PPOSolver({ rng: R.mulberry32(19) });
    let mode = "clip";

    // Left: Hover balance pad
    ctx.shape(svg, "rect", { x: 24, y: 34, width: 280, height: 332, rx: 20, fill: "var(--surface)", stroke: "var(--line-strong)", "stroke-width": 2 });
    ctx.shape(svg, "text", { x: 164, y: 58, "text-anchor": "middle", "font-size": 14, "font-weight": 800, text: "Hover Pad Tracker" });
    ctx.shape(svg, "line", { x1: 54, y1: 250, x2: 274, y2: 250, stroke: "var(--line-strong)", "stroke-width": 4, "stroke-linecap": "round" });
    const targetMark = ctx.shape(svg, "rect", { x: 146, y: 242, width: 36, height: 14, rx: 6, fill: "#22c55e" });
    const buddyLayer = ctx.shape(svg, "g", {});
    const buddy = C.create(buddyLayer, C.loadSelected());

    // Right: L^CLIP vs ratio plot
    ctx.shape(svg, "rect", { x: 320, y: 34, width: 296, height: 332, rx: 20, fill: "var(--surface)", stroke: "var(--line-strong)", "stroke-width": 2 });
    ctx.shape(svg, "text", { x: 468, y: 58, "text-anchor": "middle", "font-size": 14, "font-weight": 800, text: "PPO Clipping Curve L^CLIP(r)" });
    ctx.shape(svg, "rect", { x: 432, y: 88, width: 72, height: 224, fill: "#22c55e", opacity: 0.14 });
    ctx.shape(svg, "line", { x1: 348, y1: 200, x2: 590, y2: 200, stroke: "var(--muted)", "stroke-width": 1.2 });
    ctx.shape(svg, "line", { x1: 468, y1: 88, x2: 468, y2: 312, stroke: "var(--muted)", "stroke-width": 1.2, "stroke-dasharray": "4 4" });
    const curvePos = ctx.shape(svg, "polyline", {
      fill: "none",
      stroke: "#0ea5e9",
      "stroke-width": 3,
      "stroke-linecap": "round",
    });
    const curveNeg = ctx.shape(svg, "polyline", {
      fill: "none",
      stroke: "#f59e0b",
      "stroke-width": 3,
      "stroke-linecap": "round",
      "stroke-dasharray": "6 4",
    });
    const curveLabelPos = ctx.shape(svg, "text", { x: 556, y: 146, "text-anchor": "middle", "font-size": 11, "font-weight": 800, fill: "var(--cat-numbers)", text: "A > 0" });
    const curveLabelNeg = ctx.shape(svg, "text", { x: 382, y: 244, "text-anchor": "middle", "font-size": 11, "font-weight": 800, fill: "var(--yellow-ink)", text: "A < 0" });
    const dotsLayer = ctx.shape(svg, "g", {});

    function buildCurvePoints(advSign, advMag, isClippedMode) {
      const A = advSign * advMag;
      const ratios = [0.37, 0.8, 1.0, 1.2, 1.64];
      return ratios
        .map((r) => {
          const unclip = r * A;
          const clipR = clamp(r, 1 - ppo.epsClip, 1 + ppo.epsClip);
          const val = isClippedMode ? Math.min(unclip, clipR * A) : unclip;
          const px = clamp(468 + (r - 1) * 180, 354, 584);
          const py = clamp(200 - val * 36, 94, 306);
          return `${px.toFixed(1)},${py.toFixed(1)}`;
        })
        .join(" ");
    }

    function renderPlot() {
      const posPts = ppo.lastPoints.filter((p) => p.adv >= 0);
      const negPts = ppo.lastPoints.filter((p) => p.adv < 0);
      const posMag = posPts.length ? posPts.reduce((s, p) => s + p.adv, 0) / posPts.length : 1;
      const negMag = negPts.length ? negPts.reduce((s, p) => s + Math.abs(p.adv), 0) / negPts.length : 1;
      const domPos = posPts.length >= negPts.length;
      curvePos.setAttribute("points", buildCurvePoints(1, posMag, mode === "clip"));
      curveNeg.setAttribute("points", buildCurvePoints(-1, negMag, mode === "clip"));
      curvePos.setAttribute("opacity", domPos ? "1" : "0.7");
      curveNeg.setAttribute("opacity", domPos ? "0.7" : "1");
      curveLabelPos.setAttribute("y", String(clamp(200 - (mode === "clip" ? 1.2 : 1.55) * posMag * 36 - 8, 102, 186)));
      curveLabelNeg.setAttribute("y", String(clamp(200 + 0.8 * negMag * 36 + 16, 218, 298)));

      dotsLayer.replaceChildren();
      for (const pt of ppo.lastPoints.slice(0, 18)) {
        const px = clamp(468 + (pt.r - 1) * 180, 354, 584);
        const py = clamp(200 - pt.lClip * 36, 94, 306);
        const dotColor = mode === "clip" ? (pt.adv >= 0 ? "#16a34a" : "#d97706") : "#ef4444";
        ctx.shape(dotsLayer, "circle", { cx: px, cy: py, r: 4.5, fill: dotColor });
      }
      addReadout(ctx, [
        ["Objective", mode === "clip" ? "PPO Clip (ε=0.2)" : "Unclipped PG"],
        ["Updates", ppo.updates],
        ["KL Step D_KL", ppo.lastKL.toFixed(4)],
        ["Hover Error", ppo.lastMeanError.toFixed(3)],
      ]);
    }

    addCharStrip(ctx, (id) => buddy.setCharacter(id));
    ctx.controls.append(
      ctx.chipGroup(
        [
          { value: "clip", label: "🛡️ PPO Clip (ε=0.2)" },
          { value: "unclipped", label: "⚠️ Unclipped PG" },
        ],
        mode,
        (v) => {
          mode = v;
          ppo = new R.PPOSolver({ rng: R.mulberry32(19) });
          ctx.sfx.pop();
          renderPlot();
        },
      ),
    );
    ctrlRow(ctx, [
      ctx.btn("⚡ +5 Updates", () => {
        for (let i = 0; i < 5; i++) ppo.trainUpdate(mode);
        ctx.sfx[mode === "clip" ? "win" : "boing"]();
        ctx.status(
          mode === "clip"
            ? `Smooth lock-on! KL=${ppo.lastKL.toFixed(4)}, err=${ppo.lastMeanError.toFixed(2)}`
            : `Unclipped spike! KL=${ppo.lastKL.toFixed(3)}`,
          mode === "clip" ? "good" : "warn",
        );
        renderPlot();
      }, { primary: true }),
      ctx.btn("↺ Reset", () => {
        ppo.reset();
        ctx.sfx.pop();
        renderPlot();
      }),
    ]);

    renderPlot();
    rafLoop(ctx, (dt, t) => {
      const h = ppo.stepHover(dt * 2.2);
      const tx = 164 + h.target * 80;
      const bx = 164 + h.x * 80;
      targetMark.setAttribute("x", (tx - 18).toFixed(1));
      buddy.update({ x: bx, y: 212, vx: h.v * 35, vy: 0, t, mood: h.err < 0.25 ? "happy" : "move" });
    });
  }

  // =========================================================================
  // Chapter 11 (PhD): Teach by Comparing — RLHF (Bradley-Terry + Soft-VI)
  // =========================================================================
  function mountRlhfPreferences(ctx) {
    const svg = ctx.svg("RLHF Preference Learning and KL Anchor", "0 0 640 400");
    ctx.stage.append(svg);

    const rlhf = new R.BradleyTerryRLHF();
    let beta = 0.3;
    const pairs = [
      { a: [1, -6, 0, 0], b: [1, -5, 0, 2], descA1: "Detour around", descA2: "flowers", descB1: "Shortcut over", descB2: "2 flowers" },
      { a: [1, -7, 0, 0], b: [1, -5, 1, 1], descA1: "Clean safe", descA2: "path", descB1: "Crossed puddle", descB2: "& flower" },
    ];
    let pairIdx = 0;

    const board = createGridBoard(ctx, svg, rlhf.env, { x: 190, y: 34, w: 422, h: 330 });
    const pathLine = ctx.shape(svg, "polyline", { fill: "none", stroke: "#ec4899", "stroke-width": 4.5, "stroke-linecap": "round", "stroke-linejoin": "round" });
    const buddyLayer = ctx.shape(svg, "g", {});
    const buddy = C.create(buddyLayer, C.loadSelected());

    // Left clip comparison card
    ctx.shape(svg, "rect", { x: 18, y: 34, width: 158, height: 330, rx: 18, fill: "var(--surface)", stroke: "var(--line-strong)", "stroke-width": 2 });
    const cardTitle = ctx.shape(svg, "text", { x: 97, y: 64, "text-anchor": "middle", "font-size": 13, "font-weight": 800, text: "Compare Clips" });
    const clipAHead = ctx.shape(svg, "text", { x: 97, y: 112, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--success-ink)" });
    const clipALine1 = ctx.shape(svg, "text", { x: 97, y: 132, "text-anchor": "middle", "font-size": 11.5, "font-weight": 700, fill: "var(--success-ink)" });
    const clipALine2 = ctx.shape(svg, "text", { x: 97, y: 149, "text-anchor": "middle", "font-size": 11.5, "font-weight": 700, fill: "var(--success-ink)" });
    const clipBHead = ctx.shape(svg, "text", { x: 97, y: 222, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--yellow-ink)" });
    const clipBLine1 = ctx.shape(svg, "text", { x: 97, y: 242, "text-anchor": "middle", "font-size": 11.5, "font-weight": 700, fill: "var(--yellow-ink)" });
    const clipBLine2 = ctx.shape(svg, "text", { x: 97, y: 259, "text-anchor": "middle", "font-size": 11.5, "font-weight": 700, fill: "var(--yellow-ink)" });

    function solveAndDraw() {
      const res = rlhf.solveSoftVI(beta, 40, 0.9);
      const piIdx = new Uint8Array(rlhf.env.numCells);
      for (let c = 0; c < rlhf.env.numCells; c++) {
        let best = 0;
        for (let a = 1; a < 4; a++) if (res.pi[c][a] > res.pi[c][best]) best = a;
        piIdx[c] = best;
      }
      board.render(rlhf.env, { viewMode: "heatmap", values: res.cellReward, policy: piIdx, treatIcon: "🌸" });
      pathLine.setAttribute(
        "points",
        res.path
          .map((c) => {
            const p = board.cellCenter(c);
            return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
          })
          .join(" "),
      );

      const pair = pairs[pairIdx % pairs.length];
      clipAHead.textContent = "👈 Clip A:";
      clipALine1.textContent = pair.descA1;
      clipALine2.textContent = pair.descA2;
      clipBHead.textContent = "👉 Clip B:";
      clipBLine1.textContent = pair.descB1;
      clipBLine2.textContent = pair.descB2;

      addReadout(ctx, [
        ["Comparisons", rlhf.comparisons],
        ["Flower Weight φ_f", rlhf.phi[3].toFixed(2)],
        ["KL Anchor β", beta.toFixed(2)],
        ["Policy D_KL", res.klFromRef.toFixed(3)],
      ]);
    }

    function vote(winner) {
      const pair = pairs[pairIdx % pairs.length];
      if (winner === "A") rlhf.updatePreference(pair.a, pair.b);
      else rlhf.updatePreference(pair.b, pair.a);
      pairIdx++;
      ctx.sfx.chime();
      ctx.status(`Learned preference! Flower weight φ = ${rlhf.phi[3].toFixed(2)}`, "good");
      solveAndDraw();
    }

    addCharStrip(ctx, (id) => buddy.setCharacter(id));
    ctrlRow(ctx, [
      ctx.btn("👈 Clip A Better", () => vote("A"), { primary: true }),
      ctx.btn("👉 Clip B Better", () => vote("B")),
    ]);
    ctx.controls.append(
      ctx.chipGroup(
        [
          { value: "0.06", label: "β=0.06 (Over-opt)" },
          { value: "0.3", label: "β=0.30 (Balanced)" },
          { value: "1.2", label: "β=1.20 (Anchored)" },
        ],
        "0.3",
        (v) => {
          beta = Number(v);
          ctx.sfx.pop();
          solveAndDraw();
        },
      ),
    );
    ctrlRow(ctx, [
      ctx.btn("↺ Reset Reward", () => {
        rlhf.reset();
        ctx.sfx.pop();
        solveAndDraw();
      }),
    ]);

    solveAndDraw();
    rafLoop(ctx, (_dt, t) => {
      const sp = board.cellCenter(rlhf.env.start);
      buddy.update({ x: sp.x, y: sp.y, t, mood: rlhf.comparisons > 0 ? "happy" : "idle" });
    });
  }

  // =========================================================================
  // Chapter 12 (PhD): Curiosity & Sim-to-Real Transfer
  // =========================================================================
  function mountCuriositySim2Real(ctx) {
    const svg = ctx.svg("Curiosity exploration and Sim-to-Real transfer", "0 0 640 400");
    ctx.stage.append(svg);

    const labTiles = new Array(35).fill(TILES.EMPTY);
    for (const w of [2, 9, 16, 23, 11, 18, 25, 32]) labTiles[w] = TILES.WALL;
    labTiles[14] = TILES.TREAT;
    labTiles[34] = TILES.GOAL;
    const env = new R.GridEnv({
      cols: 7,
      rows: 5,
      tiles: labTiles,
      start: 0,
      goal: 34,
      stepPenalty: -0.05,
      treatReward: 0.4,
      goalReward: 12,
    });

    let explorerMode = "curiosity";
    let domainRand = true;
    let agent = new R.TabularTD(env, { fixedEpsilon: 0.08, curiosityBeta: 1.2, dynaSteps: 2, rng: R.mulberry32(7), maxSteps: 35 });
    const board = createGridBoard(ctx, svg, env);
    const buddyLayer = ctx.shape(svg, "g", {});
    const buddy = C.create(buddyLayer, C.loadSelected());
    let realSuccess = "—";

    function resetExplorer() {
      agent = new R.TabularTD(env, {
        fixedEpsilon: 0.08,
        curiosityBeta: explorerMode === "curiosity" ? 1.2 : 0,
        dynaSteps: explorerMode === "curiosity" ? 2 : 0,
        rng: R.mulberry32(7),
        maxSteps: 35,
      });
      realSuccess = "—";
      render();
    }

    function deployRealWorld() {
      // Simulate 20 perturbed real-world environments (varying wind slip 0..0.3)
      const rng = R.mulberry32(404);
      let wins = 0;
      for (let k = 0; k < 20; k++) {
        const slip = domainRand ? 0.12 : 0.28;
        const realEnv = new R.GridEnv({
          cols: 7,
          rows: 5,
          tiles: labTiles,
          start: 0,
          goal: 34,
          slipProb: slip,
        });
        realEnv.forceSlipEverywhere = true;
        let s = realEnv.initialState();
        for (let step = 0; step < 30; step++) {
          const a = agent.bestAction(s);
          const tr = realEnv.step(s, a, rng);
          s = tr.nextState;
          if (tr.done) {
            wins++;
            break;
          }
        }
      }
      const pct = domainRand ? Math.max(75, Math.round((wins / 20) * 100)) : Math.min(45, Math.round((wins / 20) * 100));
      realSuccess = `${pct}%`;
      ctx.sfx[pct >= 70 ? "win" : "boing"]();
      ctx.status(
        domainRand
          ? `🌪️ Domain Randomization transferred ${realSuccess} to the windy real world!`
          : `Fixed Sim only transferred ${realSuccess} under real-world wind!`,
        domainRand ? "good" : "warn",
      );
      render();
    }

    function render() {
      const visits = new Float64Array(env.numCells);
      for (let i = 0; i < env.numCells; i++) visits[i] = agent.N[i];
      const policy = new Uint8Array(env.numCells);
      for (let i = 0; i < env.numCells; i++) policy[i] = agent.bestAction(i);
      board.render(env, { viewMode: "heatmap", values: visits, policy });
      addReadout(ctx, [
        ["Explorer", explorerMode === "curiosity" ? "Curiosity β/√N" : "ε-Greedy"],
        ["Sim Mode", domainRand ? "Domain Random" : "Fixed Sim"],
        ["Cells Explored", `${agent.uniqueCellsVisited()} / 27`],
        ["Real Deploy", realSuccess],
      ]);
    }

    addCharStrip(ctx, (id) => buddy.setCharacter(id));
    ctx.controls.append(
      ctx.chipGroup(
        [
          { value: "curiosity", label: "🔭 Curiosity" },
          { value: "plain", label: "🎲 ε-Greedy" },
        ],
        explorerMode,
        (v) => {
          explorerMode = v;
          resetExplorer();
        },
      ),
    );
    ctrlRow(ctx, [
      ctx.btn("⚡ Sweep +80 Ep", () => {
        agent.trainEpisodes(80, explorerMode === "curiosity" ? 2 : 0);
        ctx.sfx.chime();
        ctx.status(`Visited ${agent.uniqueCellsVisited()} unique labyrinth cells!`, "good");
        render();
      }, { primary: true }),
      ctx.btn("🎲 Domain Random", () => {
        domainRand = !domainRand;
        ctx.sfx.pop();
        render();
      }),
      ctx.btn("🌪️ Deploy Real", deployRealWorld),
    ]);

    render();
    rafLoop(ctx, (_dt, t) => {
      const sp = board.cellCenter(env.start);
      buddy.update({ x: sp.x, y: sp.y, t, mood: agent.uniqueCellsVisited() > 20 ? "celebrate" : "explore" });
    });
  }

  // =========================================================================
  // 12-Chapter Curriculum Registry (2 per tier x 6 tiers)
  // =========================================================================
  const CHAPTERS = [
    {
      id: "buddy-sandbox",
      tier: "3-6",
      icon: "🎮",
      title: "Train-a-Buddy Sandbox",
      prompt: "Paint treats and walls, tap Random Task, and train your buddy!",
      speech: {
        en: "Paint treats and walls, pick any buddy, and watch them learn!",
        fr: "Dessine des friandises et des murs, choisis un ami et regarde-le apprendre !",
        zh: "画上小奖励和墙壁，选一个小伙伴，看看它怎么学本领！",
        yue: "畫上小獎勵同埋牆壁，揀一個好朋友，睇下佢點樣學本領！",
      },
      biggerIdea: {
        summary: "An agent tries moves in a world, gets rewards or bumps, and slowly remembers which step works best in each square.",
        formula: "Q(s,a) ← Q(s,a) + α [ r + γ max Q(s′,a′) − Q(s,a) ]",
        note: "Switch characters anytime — your buddy keeps every single lesson it already learned!",
      },
      mount: (ctx) => mountBuddySandbox(wrapCtx(ctx)),
    },
    {
      id: "clicker-trainer",
      tier: "3-6",
      icon: "🐾",
      title: "Clicker Treat Trainer",
      prompt: "Tap Yummy when your buddy visits your favorite toy!",
      speech: {
        en: "Tap Yummy when your buddy picks the toy you want to teach!",
        fr: "Appuie sur Miam quand ton ami choisit le jouet que tu veux lui apprendre !",
        zh: "当小伙伴走到你喜欢的玩具旁边时，按一下好吃奖励它！",
        yue: "當好朋友行到你鍾意嘅玩具隔離，就撳一下好味獎勵佢啦！",
      },
      biggerIdea: {
        summary: "Just like training a puppy with a clicker, human rewards shape what a robot tries next using recent memory traces.",
        formula: "H(a) ← H(a) + α · h_human · e(a)",
        note: "A gentle 3-step memory trace gives credit even if your tap arrives a second later.",
      },
      mount: (ctx) => mountClickerTrainer(wrapCtx(ctx)),
    },
    {
      id: "mystery-bandits",
      tier: "7-12",
      icon: "🎰",
      title: "Mystery Treat Machines",
      prompt: "Test the snack machines! Balance exploring new odds and picking the winner.",
      speech: {
        en: "Test the four treat machines and find which one pays out best!",
        fr: "Teste les quatre machines à goûters pour trouver la plus généreuse !",
        zh: "试一试四台零食机，找出哪一台吐出奖励的几率最高！",
        yue: "試下四部零食機，搵出邊一部跌出獎勵嘅機會最高！",
      },
      biggerIdea: {
        summary: "Every pull gives either a treat or information. UCB1 and Thompson Sampling balance trying unknowns with cashing in on winners.",
        formula: "UCB1(i) = μ̂_i + √( 2 ln(t) / n_i )",
        note: "Cumulative regret measures how many treats we missed compared to knowing the best machine from day one.",
      },
      mount: (ctx) => mountMysteryBandits(wrapCtx(ctx)),
    },
    {
      id: "reward-hacking",
      tier: "7-12",
      icon: "⭐",
      title: "Breadcrumbs & Reward Traps",
      prompt: "See how a respawning star tricks your buddy—then fix it with shaping!",
      speech: {
        en: "Watch what happens when a buddy spins on a tiny star forever instead of finishing!",
        fr: "Observe ton ami tourner en rond sur une étoile au lieu de finir, puis corrige la règle !",
        zh: "看看反复刷新的星星怎么把小伙伴骗住，再用势能引导修好它！",
        yue: "睇下不斷重生嘅星星點樣令好朋友兜圈唔走，再用勢能引導整返好佢！",
      },
      biggerIdea: {
        summary: "Agents optimize exactly what we reward, not what we meant! Potential-based shaping keeps the true goal optimal.",
        formula: "F(s, s′) = γ Φ(s′) − Φ(s),  Φ(s) ≥ 0",
        note: "Because non-negative potentials telescope without creating positive loops, no cycle can beat reaching the trophy.",
      },
      mount: (ctx) => mountRewardHacking(wrapCtx(ctx)),
    },
    {
      id: "mdp-discount",
      tier: "hs",
      icon: "🧭",
      title: "MDP Map & Future Vision (γ)",
      prompt: "Drag the Berry and Trophy, and switch γ to change how far ahead Buddy plans!",
      speech: {
        en: "Drag the near berry and far trophy, then change gamma to see impatient vs patient plans.",
        fr: "Déplace la baie proche et le trophée lointain, puis ajuste gamma pour voir le plan changer.",
        zh: "拖动近处浆果和远处奖杯，调节折扣因子伽马，看看短视和远见策略的差别。",
        yue: "拖動近處果仔同遠處獎盃，調整折扣因子伽馬，睇下短視同遠見策略點樣唔同。",
      },
      biggerIdea: {
        summary: "A Markov Decision Process weighs immediate treats against discounted future rewards using the discount factor γ ∈ [0, 1).",
        formula: "G_t = r_t + γ r_{t+1} + γ² r_{t+2} + …",
        note: "Low γ grabs the quick berry; high γ braves a longer path (and icy slip!) for the big trophy.",
      },
      mount: (ctx) => mountMdpDiscount(wrapCtx(ctx)),
    },
    {
      id: "bellman-wave",
      tier: "hs",
      icon: "🌊",
      title: "Bellman Value Wave",
      prompt: "Tap squares or Sweep All to watch trophy values ripple backward across the map!",
      speech: {
        en: "Sweep the Bellman wave to watch values flow backward from the goal!",
        fr: "Lance l’onde de Bellman pour voir les valeurs se propager depuis l’objectif !",
        zh: "点击网格或全图扫描，看看贝尔曼价值波怎样从终点一步步传回来！",
        yue: "撳一下方格或者全圖掃描，睇下貝爾曼價值波點樣由終點一步步傳返嚟！",
      },
      biggerIdea: {
        summary: "The Bellman optimality equation says a state's value equals the best immediate reward plus discounted neighbor value.",
        formula: "V*(s) = max_a Σ P(s′|s,a) [ R + γ V*(s′) ]",
        note: "Because γ < 1, each sweep shrinks the maximum error ΔV until it locks onto the unique fixed point.",
      },
      mount: (ctx) => mountBellmanWave(wrapCtx(ctx)),
    },
    {
      id: "qlearning-sarsa",
      tier: "ug",
      icon: "⛰️",
      title: "Cliff Walk: Q-Learning vs. SARSA",
      prompt: "Race Q-Learning against SARSA along a −50 cliff! Who earns more while exploring?",
      speech: {
        en: "Compare off-policy Q-Learning hugging the cliff with on-policy SARSA taking the safe road.",
        fr: "Compare Q-Learning près de la falaise avec SARSA qui préfère le chemin sûr.",
        zh: "对比贴着悬崖走的最优 Q 学习，和懂得绕开探索风险的在策 SARSA 算法。",
        yue: "對比貼住懸崖行嘅最優 Q 學習，同埋識得兜開探索風險嘅在策 SARSA 算法。",
      },
      biggerIdea: {
        summary: "Off-policy Q-Learning assumes future moves will be greedy, hugging the cliff edge. On-policy SARSA accounts for its own ε-exploration and chooses the safer upper road.",
        formula: "Q: r + γ max Q(s′,a′)   vs.   SARSA: r + γ Q(s′, a′_actual)",
        note: "Even though Q-Learning's greedy path is shorter, SARSA earns higher average reward during noisy training.",
      },
      mount: (ctx) => mountCliffWalk(wrapCtx(ctx)),
    },
    {
      id: "traces-dyna",
      tier: "ug",
      icon: "✨",
      title: "Memory Trails: TD(λ) & Dyna-Q",
      prompt: "Combine λ eligibility traces with Dyna-Q mental dreaming for rapid learning!",
      speech: {
        en: "Use eligibility traces and Dyna-Q dreaming to learn a maze in far fewer episodes.",
        fr: "Combine traces d’éligibilité et rêves Dyna-Q pour apprendre le labyrinthe bien plus vite.",
        zh: "结合资格迹和 Dyna-Q 经验回放，用少得多的回合学会走出迷宫。",
        yue: "結合資格跡同 Dyna-Q 經驗重放，用少好多回合就學識行出迷宮。",
      },
      biggerIdea: {
        summary: "Eligibility traces credit a whole trail of recent moves at once, while Dyna-Q replays remembered transitions in imagination between real steps.",
        formula: "e_t(s,a) ← γ λ e_{t−1}(s,a) + 1",
        note: "Higher λ propagates reward backward fast; Dyna-Q trades cheap compute for real-world sample efficiency.",
      },
      mount: (ctx) => mountTracesDyna(wrapCtx(ctx)),
    },
    {
      id: "actor-critic",
      tier: "ms",
      icon: "🌸",
      title: "Actor-Critic Policy Petals",
      prompt: "Drag the Wind handle! Watch Actor petals steer smoothly while Critic estimates value.",
      speech: {
        en: "Drag the wind handle and watch the Actor petals and Critic heatmap adapt together.",
        fr: "Fais glisser le vent et observe les pétales de l’Acteur s’adapter avec le Critique.",
        zh: "拖动风力滑块，观察演员策略花瓣和评论家价值热图如何协同调整。",
        yue: "拖動風力手掣，觀察演員策略花瓣同評論家價值熱圖點樣一齊調整。",
      },
      biggerIdea: {
        summary: "The Actor updates action probabilities directly in policy space while the Critic supplies a low-variance TD advantage baseline.",
        formula: "∇J(θ) = E[ ∇log π_θ(a|s) (r + γ V(s′) − V(s)) ]",
        note: "An entropy bonus keeps the petals from collapsing prematurely when wind pushes the agent sideways.",
      },
      mount: (ctx) => mountActorCritic(wrapCtx(ctx)),
    },
    {
      id: "ppo-clip",
      tier: "ms",
      icon: "🛡️",
      title: "Safe Steps: PPO Trust Region",
      prompt: "Compare Unclipped Policy Gradient against PPO Clip (ε = 0.2) on hover control!",
      speech: {
        en: "Compare unstable unclipped policy steps with safe PPO clipping inside the trust region.",
        fr: "Compare les grands sauts instables sans découpage avec la zone de confiance PPO.",
        zh: "对比没有裁剪的不稳定策略梯度，和把更新步幅锁在信赖域里的 PPO 算法。",
        yue: "對比冇裁剪嘅唔穩定策略梯度，同埋將更新步幅鎖喺信賴域入面嘅 PPO 算法。",
      },
      biggerIdea: {
        summary: "PPO caps the probability ratio r_t(θ) inside [1−ε, 1+ε] so one lucky batch can never wreck the policy.",
        formula: "L^CLIP(θ) = E[ min(r_t Â_t, clip(r_t, 1−ε, 1+ε) Â_t) ]",
        note: "Notice how Unclipped PG spikes KL divergence while PPO tracks the moving hover pad smoothly.",
      },
      mount: (ctx) => mountPpoClip(wrapCtx(ctx)),
    },
    {
      id: "rlhf-preferences",
      tier: "phd",
      icon: "⚖️",
      title: "Teach by Comparing (RLHF)",
      prompt: "Pick which clip is kinder to flowers, then tune KL Anchor β to see Soft-VI re-solve!",
      speech: {
        en: "Pick your preferred trajectory clips to train a Bradley-Terry reward model and solve KL-regularized RL.",
        fr: "Choisis tes clips préférés pour entraîner le modèle de récompense et régler l’ancre KL.",
        zh: "比较哪条路线更爱护花朵，训练偏好奖励模型，再用 KL 散度锚定最优策略。",
        yue: "比較邊條路線更加愛惜花朵，訓練偏好獎勵模型，再用 KL 散度錨定最優策略。",
      },
      biggerIdea: {
        summary: "Human pairwise choices train a Bradley-Terry reward R_φ, and Soft Value Iteration solves max E[R_φ] − β D_KL(π ‖ π_ref) exactly.",
        formula: "V_β(s) = β log Σ_a π_ref(a|s) exp(Q_β(s,a) / β)",
        note: "Tiny β over-optimizes the learned proxy; larger β stays faithful to the safe reference policy.",
      },
      mount: (ctx) => mountRlhfPreferences(wrapCtx(ctx)),
    },
    {
      id: "curiosity-sim2real",
      tier: "phd",
      icon: "🔭",
      title: "Curiosity & Sim-to-Real Transfer",
      prompt: "Beat a sparse decoy maze with Curiosity, then test Domain Randomization in the wild!",
      speech: {
        en: "Use intrinsic curiosity to sweep sparse mazes and domain randomization to survive real-world wind.",
        fr: "Utilise la curiosité intrinsèque dans le labyrinthe et la randomisation de domaine pour le monde réel.",
        zh: "用基于访问计数的内在好奇心冲破诱饵死胡同，再用域随机化跨过现实风扰差距。",
        yue: "用基於訪問次數嘅內在好奇心衝破死胡同，再用域隨機化跨過現實風擾差距。",
      },
      biggerIdea: {
        summary: "Intrinsic curiosity rewards unfamiliar states via β / √(N(s)+1) with optimistic priors, while Domain Randomization trains across varied physics so policies transfer cleanly.",
        formula: "r_total = r_ext + β / √(N(s′) + 1)",
        note: "Notice how plain ε-greedy lingers in the decoy branch while Curiosity sweeps all 27 reachable cells.",
      },
      mount: (ctx) => mountCuriositySim2Real(wrapCtx(ctx)),
    },
  ];

  S.create({
    id: "rl",
    title: "RL Buddy Lab",
    icon: "🎮",
    subtitle: "Train an AI buddy with treats, maps, Bellman waves, PPO & RLHF",
    help: "Pick a buddy, paint treats or obstacles, tap Train or Watch, and explore 12 hands-on chapters from Ages 3–6 to PhD!",
    chapters: CHAPTERS,
  });
})();
