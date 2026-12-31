/* RL Buddy Lab — 68 interactive Reinforcement Learning chapters across 8 units (Ages 3–6 to PhD + Extra). */
(() => {
  const S = window.StemStudio;
  const R = window.RLEngine;
  const C = window.RLCharacters;
  const SE = window.StemEngines || {};
  const Common = SE.common;
  const { TILES, DIRS, ARROWS } = R;

  const clamp = Common ? Common.clamp : (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const safeDiv = Common ? Common.safeDiv : (n, d, fb = 0) => (d === 0 || !Number.isFinite(n / d) ? fb : n / d);
  const fmt = Common
    ? Common.fmt
    : (v, d = 2) => {
        if (!Number.isFinite(v)) return "0";
        const n = Math.abs(v) < 1e-9 ? 0 : v;
        return n.toFixed(d);
      };

  function wrapCtx(ctx) {
    const origShape = ctx.shape;
    ctx.shape = (parent, tag, attrs, text) =>
      origShape(
        parent,
        tag,
        tag === "text" ? { fill: "var(--rl-svg-ink)", ...(attrs || {}) } : attrs,
        text,
      );
    return ctx;
  }

  function addReadout(ctx, rows) {
    if (Common && typeof Common.readout === "function") {
      Common.readout(ctx, rows);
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

  function callout(ctx, parent, x, y, text, opts = {}) {
    if (Common && typeof Common.callout === "function") {
      return Common.callout(ctx, parent, x, y, text, {
        bg: "var(--rl-svg-panel)",
        color: "var(--rl-svg-ink)",
        stroke: "var(--line-strong)",
        ...opts,
      });
    }
    const g = ctx.shape(parent, "g", { "pointer-events": "none" });
    ctx.shape(g, "text", { x, y, "text-anchor": "middle", "font-size": 12, "font-weight": 700, text });
    return { g };
  }

  function axes(ctx, parent, rectInput, domain, opts = {}) {
    if (Common && typeof Common.axes === "function") {
      const yLabel = opts.yLabel;
      const res = Common.axes(ctx, parent, rectInput, domain, {
        bg: "var(--rl-svg-panel)",
        ...opts,
        yLabel: undefined,
      });
      if (yLabel && res) {
        ctx.shape(res.group, "text", {
          x: fmt(res.rect.x + 44, 1),
          y: fmt(res.rect.y + 16, 1),
          "text-anchor": "start",
          "font-size": 11.5,
          "font-weight": 800,
          fill: "var(--rl-svg-ink)",
          "pointer-events": "none",
        }, yLabel);
      }
      return res;
    }
    return null;
  }

  function moveHandle(g, x, y, color = null) {
    if (Common && typeof Common.updateHandle === "function") {
      Common.updateHandle(g, x, y, color ? { color } : {});
      return;
    }
    if (!g) return;
    for (const c of g.querySelectorAll("circle")) {
      c.setAttribute("cx", x);
      c.setAttribute("cy", y);
    }
    const t = g.querySelector("text");
    if (t) {
      t.setAttribute("x", x);
      t.setAttribute("y", Number(y) + 4);
    }
  }

  function pathFromPoints(pts) {
    if (!pts || !pts.length) return "";
    return pts
      .map((p, i) => (i === 0 ? "M " : "L ") + fmt(p[0], 1) + " " + fmt(p[1], 1))
      .join(" ");
  }

  function createCanvasStage(ctx, ariaLabel, w = 640, h = 400) {
    const wrap = ctx.E("div", { class: "rl-canvas-wrap" });
    const canvas = ctx.E("canvas", { width: w, height: h });
    const svg = ctx.svg(ariaLabel, `0 0 ${w} ${h}`);
    wrap.append(canvas, svg);
    ctx.stage.append(wrap);
    return { wrap, canvas, g2d: canvas.getContext("2d"), svg, w, h };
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

  function svgBtn(ctx, parent, ariaLabel, onClick, attrs = {}) {
    const g = ctx.shape(parent, "g", {
      role: "button",
      tabindex: "0",
      "aria-label": ariaLabel,
      style: "cursor:pointer",
      ...attrs,
    });
    g.addEventListener("click", onClick);
    g.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        onClick(e);
      }
    });
    return g;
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
        fill: "var(--rl-svg-ink)",
        "paint-order": "stroke",
        "stroke-width": 3,
        "stroke-linejoin": "round",
        opacity: 0,
        "pointer-events": "none",
      });
      const valText = ctx.shape(g, "text", {
        x: mx,
        y: y + cellH - 7,
        "text-anchor": "middle",
        "font-size": 11,
        "font-weight": 800,
        fill: "var(--rl-svg-ink)",
        "paint-order": "stroke",
        "stroke-width": 2.5,
        "stroke-linejoin": "round",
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
        viewMode = "play",
        values = null,
        policy = null,
        qTable = null,
        phase = 0,
        crateCell = -1,
        treatIcon = "⭐",
        hideIcons = null,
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
      if (values && values.length) {
        minV = Math.min(...values);
        maxV = Math.max(...values);
        if (!Number.isFinite(minV)) minV = 0;
        if (!Number.isFinite(maxV) || Math.abs(maxV - minV) < 1e-6) maxV = minV + 1;
      }

      for (let i = 0; i < cells.length; i++) {
        const c = cells[i];
        const t = curEnv.tiles[i];
        c.bg.setAttribute("fill", tileColors[t] || "var(--surface-low)");
        c.bg.setAttribute("stroke", t === TILES.WALL ? "#1e293b" : "var(--line)");

        let sym = tileIcons[t] || "";
        if (curEnv.taskType === "tidy-room" && i === crateCell) sym = "📦";
        else if (i === curEnv.start && t === TILES.EMPTY && curEnv.taskType !== "tidy-room") sym = "🏠";
        if (hideIcons && hideIcons.includes(i)) sym = "";
        c.icon.textContent = sym;

        const isWall = t === TILES.WALL;
        const isTerminal = i === curEnv.goal || t === TILES.GOAL || t === TILES.BERRY;
        const isLightPastel = t !== TILES.EMPTY && t !== TILES.WALL;
        const showArrow = (viewMode === "arrows" || viewMode === "qvals") && policy && !isWall && !isTerminal;
        const showVal = viewMode === "heatmap" && values && !isWall;
        const haloStroke = isLightPastel ? "#ffffff" : "var(--rl-svg-panel)";

        c.arrow.setAttribute("fill", isLightPastel ? "#0f172a" : "var(--rl-svg-ink)");
        c.arrow.setAttribute("stroke", haloStroke);
        c.valText.setAttribute("fill", isLightPastel ? "#0f172a" : "var(--rl-svg-ink)");
        c.valText.setAttribute("stroke", haloStroke);

        // Position icon vs arrow/valText so they never overlap inside the same grid cell
        if (sym && showArrow) {
          c.icon.setAttribute("x", fmt(c.mx - c.cellW * 0.18, 1));
          c.icon.setAttribute("y", fmt(c.my + 11, 1));
          c.icon.setAttribute("font-size", String(Math.min(18, Math.floor(c.cellH * 0.32))));
        } else if (sym && showVal) {
          c.icon.setAttribute("x", fmt(c.mx, 1));
          c.icon.setAttribute("y", fmt(c.my - 2, 1));
          c.icon.setAttribute("font-size", String(Math.min(18, Math.floor(c.cellH * 0.32))));
        } else {
          c.icon.setAttribute("x", fmt(c.mx, 1));
          c.icon.setAttribute("y", fmt(c.my + 8, 1));
          c.icon.setAttribute("font-size", String(Math.min(26, Math.floor(c.cellH * 0.42))));
        }

        if ((viewMode === "heatmap" || viewMode === "arrows") && values && !isWall) {
          const norm = clamp((values[i] - minV) / (maxV - minV), 0, 1);
          c.heat.setAttribute("fill", norm >= 0.45 ? "#22c55e" : "#f59e0b");
          c.heat.setAttribute("opacity", (0.1 + norm * 0.32).toFixed(2));
        } else {
          c.heat.setAttribute("opacity", "0");
        }

        if (viewMode === "qvals" && qTable && !isWall && !isTerminal) {
          const s = curEnv.encode(i, phase);
          const base = s * 4;
          for (let a = 0; a < 4; a++) {
            const q = qTable[base + a];
            const pos = q >= 0;
            c.qTris[a].setAttribute("fill", pos ? "#16a34a" : "#ef4444");
            c.qTris[a].setAttribute("opacity", clamp(Math.abs(q) / 10, 0.08, 0.58).toFixed(2));
          }
        } else {
          for (let a = 0; a < 4; a++) c.qTris[a].setAttribute("opacity", "0");
        }

        if (showArrow) {
          c.arrow.textContent = ARROWS[policy[i] || 0];
          c.arrow.setAttribute("x", fmt(sym ? c.mx + c.cellW * 0.25 : c.mx, 1));
          c.arrow.setAttribute("y", fmt(sym ? c.my + c.cellH * 0.24 : c.my + 7, 1));
          c.arrow.setAttribute("font-size", sym ? "16" : "19");
          c.arrow.setAttribute("opacity", "1");
        } else {
          c.arrow.setAttribute("opacity", "0");
        }

        if (showVal) {
          const v = Number.isFinite(values[i]) ? values[i] : 0;
          c.valText.textContent = (Math.abs(v) < 0.05 ? 0 : v).toFixed(1);
          c.valText.setAttribute("opacity", "1");
        } else {
          c.valText.setAttribute("opacity", "0");
        }
      }
    }

    return { layer, cells, cellCenter, pointToCell, render, cellW, cellH, originX, originY };
  }

  window.RLBuddyLab = {
    clamp,
    safeDiv,
    fmt,
    wrapCtx,
    addReadout,
    callout,
    axes,
    moveHandle,
    pathFromPoints,
    createCanvasStage,
    rafLoop,
    addCharStrip,
    ctrlRow,
    svgBtn,
    createGridBoard,
  };

  // =========================================================================
  // Unit 1.1 (3-6): Train-a-Buddy Sandbox + Random Tasks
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
    let mode = "watch";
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
      startHandle = ctx.handle(handlesLayer, sPos.x - 24, sPos.y + 20, {
        r: 10,
        hitR: 24,
        color: "#0ea5e9",
        label: "S",
        attrs: { "aria-label": "Drag start tile" },
        onDrag: (px, py) => moveStartOrGoal("start", px, py),
      });
      goalHandle = ctx.handle(handlesLayer, gPos.x + 24, gPos.y - 20, {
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

    function moveStartOrGoal(which, px, py) {
      const cell = board.pointToCell(px, py);
      if (cell < 0 || env.tiles[cell] === TILES.WALL) return;
      if (which === "start" && cell !== env.goal && cell !== env.start) {
        env.start = cell;
        const p = board.cellCenter(cell);
        moveHandle(startHandle, p.x - 24, p.y + 20);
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
        moveHandle(goalHandle, p.x + 24, p.y - 20);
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
  // Unit 1.2 (3-6): Clicker Treat Trainer (TAMER with 3-step trace)
  // =========================================================================
  function mountClickerTrainer(ctx) {
    const svg = ctx.svg("Clicker treat trainer playroom", "0 0 640 400");
    ctx.stage.append(svg);

    const toys = [
      { id: "ball", icon: "⚽", label: "Ball", x: 140, y: 120, color: "#0369a1", textColor: "var(--rl-svg-blue)" },
      { id: "bell", icon: "🔔", label: "Bell", x: 500, y: 120, color: "#d97706", textColor: "var(--rl-svg-amber)" },
      { id: "hoop", icon: "⭕", label: "Hoop", x: 140, y: 280, color: "#db2777", textColor: "var(--rl-svg-pink)" },
      { id: "mat", icon: "🛋️", label: "Mat", x: 500, y: 280, color: "#15803d", textColor: "var(--rl-svg-mint)" },
    ];

    let H = [0, 0, 0, 0];
    const history = [];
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
      const g = ctx.shape(svg, "g", {
        style: "cursor:pointer",
        onclick: () => {
          currentToy = idx;
          history.unshift(idx);
          if (history.length > 3) history.pop();
          ctx.sfx.pop();
          renderStats();
        },
      });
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
      ctx.shape(g, "rect", { x: toy.x - 42, y: toy.y + 31, width: 84, height: 7, rx: 3.5, fill: "var(--line)" });
      const barFill = ctx.shape(g, "rect", { x: toy.x - 42, y: toy.y + 31, width: 21, height: 7, rx: 3.5, fill: toy.color });
      const pctText = ctx.shape(g, "text", { x: toy.x, y: toy.y - 48, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: toy.textColor, text: "25%" });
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
  // Unit 1.3 (3-6): Muddy Puddle & Treat Path
  // =========================================================================
  function mountMudPuddlePenalty(ctx) {
    const svg = ctx.svg("Muddy puddle and treat garden", "0 0 640 400");
    ctx.stage.append(svg);

    function makeEnv() {
      const tiles = new Array(20).fill(TILES.EMPTY);
      tiles[6] = TILES.HAZARD;
      tiles[7] = TILES.HAZARD;
      tiles[11] = TILES.TREAT;
      tiles[17] = TILES.TREAT;
      tiles[19] = TILES.GOAL;
      return new R.GridEnv({
        cols: 5,
        rows: 4,
        tiles,
        start: 0,
        goal: 19,
        treatReward: 4,
        hazardPenalty: -4,
        goalReward: 10,
        stepPenalty: -0.2,
      });
    }

    let env = makeEnv();
    let td = new R.TabularTD(env, { rng: R.mulberry32(101), dynaSteps: 4, maxSteps: 40 });
    const board = createGridBoard(ctx, svg, env);
    const buddyLayer = ctx.shape(svg, "g", {});
    const buddy = C.create(buddyLayer, C.loadSelected());
    let brush = TILES.HAZARD;
    let visX = board.cellCenter(0).x;
    let visY = board.cellCenter(0).y;
    let mood = "idle";
    let stepAccum = 0;

    ctx.drag(board.layer, {
      onStart: (px, py) => paint(px, py),
      onMove: (px, py) => paint(px, py),
    });

    function paint(px, py) {
      const c = board.pointToCell(px, py);
      if (c < 0 || c === env.start || c === env.goal) return;
      if (env.tiles[c] === brush) return;
      env.tiles[c] = brush;
      env._reindex();
      td.invalidateMapEdit([c]);
      ctx.sfx.pop();
      ctx.status("Garden updated! Train Buddy to dodge the mud!");
      draw();
    }

    function draw() {
      const values = td.cellValues(0);
      const policy = new Uint8Array(env.numCells);
      for (let i = 0; i < env.numCells; i++) policy[i] = td.bestAction(i);
      board.render(env, {
        viewMode: td.episodes > 5 ? "arrows" : "play",
        values,
        policy,
        treatIcon: "🍓",
      });
      addReadout(ctx, [
        ["Muddy Tiles", env.tiles.filter((t) => t === TILES.HAZARD).length, "var(--rl-svg-blue)"],
        ["Treat Tiles", env.tiles.filter((t) => t === TILES.TREAT).length, "var(--rl-svg-amber)"],
        ["Avg Garden Score", fmt(td.meanRecentReturn(), 1), "var(--rl-svg-mint)"],
      ]);
    }

    addCharStrip(ctx, (id) => buddy.setCharacter(id));
    ctx.controls.append(
      ctx.chipGroup(
        [
          { value: String(TILES.HAZARD), label: "🌊 Mud (−4)" },
          { value: String(TILES.TREAT), label: "🍓 Berry (+4)" },
          { value: String(TILES.EMPTY), label: "🧹 Clear" },
        ],
        String(brush),
        (v) => {
          brush = Number(v);
        },
      ),
    );
    ctrlRow(ctx, [
      ctx.btn("⚡ Learn Safe Path", () => {
        const res = td.trainEpisodes(80, 4);
        mood = "celebrate";
        ctx.sfx.win();
        ctx.status(`Buddy dodged mud & scored ${fmt(res.meanReturn, 1)}!`, "good");
        draw();
      }, { primary: true }),
      ctx.btn("↺ Reset Garden", () => {
        env = makeEnv();
        td = new R.TabularTD(env, { rng: R.mulberry32(101), dynaSteps: 4, maxSteps: 40 });
        ctx.sfx.pop();
        draw();
      }),
    ]);

    draw();
    rafLoop(ctx, (dt, t) => {
      stepAccum += dt;
      if (stepAccum >= 0.25) {
        stepAccum = 0;
        const res = td.step();
        mood = res.goalReached ? "celebrate" : res.reward < -1 ? "oops" : res.reward > 1 ? "happy" : "move";
        draw();
      }
      const [cell] = env.decode(td.state);
      const p = board.cellCenter(cell);
      const vx = (p.x - visX) * 9;
      const vy = (p.y - visY) * 9;
      visX += vx * dt;
      visY += vy * dt;
      buddy.update({ x: visX, y: visY, vx, vy, t, mood });
    });
  }

  // =========================================================================
  // Unit 1.4 (3-6): Hot & Cold Compass Hints
  // =========================================================================
  function mountHotColdCompass(ctx) {
    const svg = ctx.svg("Hot and cold treasure compass garden", "0 0 640 400");
    ctx.stage.append(svg);

    const cols = 5;
    const rows = 4;
    let treasureCell = 18;
    let buddyCell = 0;
    let env = new R.GridEnv({ cols, rows, start: buddyCell, goal: treasureCell, potentialShaping: true });
    const board = createGridBoard(ctx, svg, env, { x: 40, y: 28, w: 410, h: 344 });
    const buddyLayer = ctx.shape(svg, "g", {});
    const buddy = C.create(buddyLayer, C.loadSelected());
    const handlesLayer = ctx.shape(svg, "g", {});

    // Thermometer panel on right
    ctx.shape(svg, "rect", { x: 472, y: 40, width: 144, height: 320, rx: 22, fill: "var(--rl-svg-panel)", stroke: "var(--line-strong)", "stroke-width": 2 });
    ctx.shape(svg, "text", { x: 544, y: 68, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800, text: "Hot / Cold Meter" });
    ctx.shape(svg, "rect", { x: 524, y: 92, width: 40, height: 190, rx: 20, fill: "var(--surface-low)", stroke: "var(--line)", "stroke-width": 2 });
    const thermFill = ctx.shape(svg, "rect", { x: 528, y: 180, width: 32, height: 98, rx: 16, fill: "#ef4444" });
    const tempBadge = ctx.shape(svg, "text", { x: 544, y: 314, "text-anchor": "middle", "font-size": 15, "font-weight": 900, fill: "var(--rl-svg-coral)", text: "Warm!" });
    const hintText = ctx.shape(svg, "text", { x: 544, y: 338, "text-anchor": "middle", "font-size": 12, "font-weight": 700, fill: "var(--rl-svg-muted)", text: "6 steps away" });

    let visX = board.cellCenter(buddyCell).x;
    let visY = board.cellCenter(buddyCell).y;
    let mood = "idle";

    const tPos = board.cellCenter(treasureCell);
    const tHandle = ctx.handle(handlesLayer, tPos.x, tPos.y, {
      r: 14,
      hitR: 26,
      color: "#f59e0b",
      label: "🎁",
      pulse: true,
      attrs: { "aria-label": "Drag hidden treasure box" },
      onDrag: (px, py) => {
        const c = board.pointToCell(px, py);
        if (c >= 0 && c !== buddyCell) {
          treasureCell = c;
          const cp = board.cellCenter(c);
          moveHandle(tHandle, cp.x, cp.y);
          render();
        }
      },
    });

    board.layer.addEventListener("click", (ev) => {
      const g = ev.target.closest?.("[data-cell]");
      if (!g) return;
      const cell = Number(g.getAttribute("data-cell"));
      if (cell === treasureCell) {
        buddyCell = cell;
        mood = "celebrate";
        ctx.sfx.win();
        ctx.status("🎉 Hot, hot, HOT! You found the treasure!", "good");
      } else {
        const oldD = env.manhattan(buddyCell, treasureCell);
        buddyCell = cell;
        const newD = env.manhattan(buddyCell, treasureCell);
        mood = newD < oldD ? "happy" : "oops";
        ctx.sfx[newD < oldD ? "chime" : "pop"]();
        ctx.status(newD < oldD ? "🔥 Warmer! Getting closer to the prize!" : "🧊 Colder! Try another direction!");
      }
      render();
    });

    function render() {
      env.tiles.fill(TILES.EMPTY);
      env.start = buddyCell;
      env.goal = treasureCell;
      const vals = new Float64Array(env.numCells);
      const maxD = cols + rows - 2;
      for (let i = 0; i < env.numCells; i++) {
        vals[i] = maxD - env.manhattan(i, treasureCell);
      }
      board.render(env, { viewMode: "heatmap", values: vals });
      const dist = env.manhattan(buddyCell, treasureCell);
      const warmth = clamp(1 - dist / maxD, 0.08, 1);
      const h = Math.round(182 * warmth);
      thermFill.setAttribute("y", String(278 - h));
      thermFill.setAttribute("height", String(h));
      thermFill.setAttribute("fill", warmth > 0.65 ? "#ef4444" : warmth > 0.35 ? "#f59e0b" : "#38bdf8");
      tempBadge.textContent = dist === 0 ? "🎉 FOUND!" : warmth > 0.65 ? "🔥 HOT!" : warmth > 0.35 ? "☀️ Warm" : "❄️ Cold";
      tempBadge.setAttribute("fill", warmth > 0.65 ? "var(--rl-svg-coral)" : warmth > 0.35 ? "var(--rl-svg-amber)" : "var(--rl-svg-blue)");
      hintText.textContent = `${dist} ${dist === 1 ? "step" : "steps"} away`;
      addReadout(ctx, [
        ["Buddy Spot", `(${buddyCell % cols}, ${Math.floor(buddyCell / cols)})`],
        ["Warmth Hint Φ(s)", `${Math.round(warmth * 100)}%`],
        ["Distance", `${dist} steps`],
      ]);
    }

    addCharStrip(ctx, (id) => buddy.setCharacter(id));
    ctrlRow(ctx, [
      ctx.btn("🧭 Step Warmer", () => {
        const [bx, by] = env.xy(buddyCell);
        const [tx, ty] = env.xy(treasureCell);
        let nx = bx;
        let ny = by;
        if (bx !== tx) nx += tx > bx ? 1 : -1;
        else if (by !== ty) ny += ty > by ? 1 : -1;
        buddyCell = env.idx(nx, ny);
        mood = buddyCell === treasureCell ? "celebrate" : "happy";
        ctx.sfx[buddyCell === treasureCell ? "win" : "chime"]();
        render();
      }, { primary: true }),
      ctx.btn("🎲 Hide New Prize", () => {
        treasureCell = (treasureCell + 7) % (cols * rows);
        if (treasureCell === buddyCell) treasureCell = (treasureCell + 1) % (cols * rows);
        const cp = board.cellCenter(treasureCell);
        moveHandle(tHandle, cp.x, cp.y);
        mood = "explore";
        ctx.sfx.whoosh();
        render();
      }),
    ]);

    render();
    rafLoop(ctx, (dt, t) => {
      const p = board.cellCenter(buddyCell);
      const vx = (p.x - visX) * 10;
      const vy = (p.y - visY) * 10;
      visX += vx * dt;
      visY += vy * dt;
      buddy.update({ x: visX, y: visY, vx, vy, t, mood });
    });
  }

  // =========================================================================
  // Unit 1.5 (3-6): Two Mystery Doors (2-Armed Baby Bandit)
  // =========================================================================
  function mountTwoDoorsBandit(ctx) {
    const svg = ctx.svg("Two mystery treat doors", "0 0 640 400");
    ctx.stage.append(svg);

    let probs = [0.25, 0.8];
    let counts = [0, 0];
    let wins = [0, 0];
    let lastDoor = 0;
    let visX = 320;
    let mood = "idle";

    ctx.shape(svg, "rect", { x: 40, y: 34, width: 560, height: 332, rx: 24, fill: "var(--surface)", stroke: "var(--line-strong)", "stroke-width": 2.5 });

    const doors = [
      { x: 185, name: "Blue Door", color: "#0369a1", textColor: "var(--rl-svg-blue)", icon: "🚪" },
      { x: 455, name: "Gold Door", color: "#d97706", textColor: "var(--rl-svg-amber)", icon: "✨" },
    ].map((d, idx) => {
      const g = svgBtn(ctx, svg, `Open ${d.name}`, () => openDoor(idx));
      ctx.shape(g, "rect", { x: d.x - 76, y: 66, width: 152, height: 190, rx: 20, fill: "var(--surface-low)", stroke: d.color, "stroke-width": 3.5 });
      ctx.shape(g, "text", { x: d.x, y: 98, "text-anchor": "middle", "font-size": 15, "font-weight": 800, fill: d.textColor, text: d.name });
      const prize = ctx.shape(g, "text", { x: d.x, y: 158, "text-anchor": "middle", "font-size": 44, text: d.icon });
      const rate = ctx.shape(g, "text", { x: d.x, y: 210, "text-anchor": "middle", "font-size": 14, "font-weight": 900, text: "Tap me!" });
      const tries = ctx.shape(g, "text", { x: d.x, y: 236, "text-anchor": "middle", "font-size": 12, "font-weight": 700, fill: "var(--rl-svg-muted)", text: "0 tries" });
      return { prize, rate, tries, d };
    });

    const buddyLayer = ctx.shape(svg, "g", {});
    const buddy = C.create(buddyLayer, C.loadSelected());

    function openDoor(idx) {
      lastDoor = idx;
      const gotTreat = Math.random() < probs[idx];
      counts[idx]++;
      if (gotTreat) wins[idx]++;
      doors[idx].prize.textContent = gotTreat ? "🍓" : "🍂";
      mood = gotTreat ? "celebrate" : "oops";
      ctx.sfx[gotTreat ? "win" : "pop"]();
      ctx.status(gotTreat ? `🍓 Yay! ${doors[idx].d.name} hid a berry!` : `🍂 Empty leaf behind ${doors[idx].d.name}!`, gotTreat ? "good" : "");
      render();
    }

    function render() {
      doors.forEach((door, i) => {
        const avg = counts[i] ? Math.round((wins[i] / counts[i]) * 100) : null;
        door.rate.textContent = avg == null ? "Tap me!" : `${avg}% berries`;
        door.tries.textContent = `${counts[i]} ${counts[i] === 1 ? "try" : "tries"}`;
      });
      const bestDoor = (counts[0] ? wins[0] / counts[0] : 0) >= (counts[1] ? wins[1] / counts[1] : 0) ? "Blue Door" : "Gold Door";
      addReadout(ctx, [
        ["Blue Door", `${wins[0]}/${counts[0]}`, "var(--rl-svg-blue)"],
        ["Gold Door", `${wins[1]}/${counts[1]}`, "var(--rl-svg-amber)"],
        ["Buddy's Favorite", counts[0] + counts[1] ? bestDoor : "Try both!"],
      ]);
    }

    addCharStrip(ctx, (id) => buddy.setCharacter(id));
    ctrlRow(ctx, [
      ctx.btn("🚪 Try Blue", () => openDoor(0), { primary: true }),
      ctx.btn("✨ Try Gold", () => openDoor(1)),
      ctx.btn("🔀 Swap Secret", () => {
        probs = [probs[1], probs[0]];
        counts = [0, 0];
        wins = [0, 0];
        doors[0].prize.textContent = "🚪";
        doors[1].prize.textContent = "✨";
        ctx.sfx.whoosh();
        ctx.status("Secret swapped! Test both doors to find the generous one!");
        render();
      }),
    ]);

    render();
    rafLoop(ctx, (dt, t) => {
      const tx = lastDoor === 0 ? 185 : 455;
      const vx = (tx - visX) * 8;
      visX += vx * dt;
      buddy.update({ x: visX, y: 312, vx, vy: 0, t, mood, scale: 1.2 });
    });
  }

  // =========================================================================
  // Unit 1.6 (3-6): Safe Bridge vs Splashy Edge
  // =========================================================================
  function mountSafeCliffBuddy(ctx) {
    const svg = ctx.svg("Safe bridge vs splashy water", "0 0 640 400");
    ctx.stage.append(svg);

    function makeEnv(cautious) {
      const tiles = new Array(24).fill(TILES.EMPTY);
      for (let x = 1; x <= 4; x++) tiles[3 * 6 + x] = TILES.HAZARD;
      tiles[23] = TILES.GOAL;
      return new R.GridEnv({
        cols: 6,
        rows: 4,
        tiles,
        start: 18,
        goal: 23,
        stepPenalty: -0.2,
        hazardPenalty: cautious ? -25 : -4,
        goalReward: 12,
        terminalOnHazard: true,
        taskType: "cliff",
      });
    }

    let cautious = true;
    let env = makeEnv(cautious);
    let agent = new R.TabularTD(env, { algo: "sarsa", fixedEpsilon: 0.2, rng: R.mulberry32(12), maxSteps: 50 });
    const board = createGridBoard(ctx, svg, env);
    const pathLine = ctx.shape(svg, "polyline", { fill: "none", stroke: "#16a34a", "stroke-width": 4.5, "stroke-linecap": "round" });
    const buddyLayer = ctx.shape(svg, "g", {});
    const buddy = C.create(buddyLayer, C.loadSelected());
    let visX = board.cellCenter(18).x;
    let visY = board.cellCenter(18).y;
    let accum = 0;

    function rebuild() {
      env = makeEnv(cautious);
      agent = new R.TabularTD(env, {
        algo: cautious ? "sarsa" : "q-learning",
        fixedEpsilon: 0.2,
        rng: R.mulberry32(12),
        maxSteps: 50,
      });
      agent.trainEpisodes(120);
      draw();
    }

    function draw() {
      board.render(env, { viewMode: "play" });
      const roll = agent.rolloutGreedy(20);
      pathLine.setAttribute(
        "points",
        roll.path
          .map((s) => {
            const p = board.cellCenter(env.decode(s)[0]);
            return `${fmt(p.x, 1)},${fmt(p.y, 1)}`;
          })
          .join(" "),
      );
      pathLine.setAttribute("stroke", cautious ? "#16a34a" : "#f59e0b");
      addReadout(ctx, [
        ["Buddy Style", cautious ? "🦺 Cautious Bridge" : "⚡ Edge Shortcut"],
        ["Path Length", `${roll.steps} hops`],
        ["Avg Safe Score", fmt(agent.meanRecentReturn(), 1)],
      ]);
    }

    addCharStrip(ctx, (id) => buddy.setCharacter(id));
    ctx.controls.append(
      ctx.chipGroup(
        [
          { value: "safe", label: "🦺 High Bridge (Safe)" },
          { value: "risk", label: "⚡ Edge Shortcut (Risky)" },
        ],
        "safe",
        (v) => {
          cautious = v === "safe";
          ctx.sfx.pop();
          rebuild();
        },
      ),
    );
    ctrlRow(ctx, [
      ctx.btn("🚶 Walk Across", () => {
        agent.trainEpisodes(60);
        ctx.sfx.chime();
        ctx.status(cautious ? "🦺 Buddy takes the high safe bridge!" : "⚡ Buddy tiptoes right next to the splash!");
        draw();
      }, { primary: true }),
    ]);

    rebuild();
    rafLoop(ctx, (dt, t) => {
      accum += dt;
      if (accum >= 0.22) {
        accum = 0;
        agent.step();
        draw();
      }
      const p = board.cellCenter(env.decode(agent.state)[0]);
      const vx = (p.x - visX) * 9;
      const vy = (p.y - visY) * 9;
      visX += vx * dt;
      visY += vy * dt;
      buddy.update({ x: visX, y: visY, vx, vy, t, mood: cautious ? "happy" : "explore" });
    });
  }

  // =========================================================================
  // Unit 1.7 (3-6): Breadcrumb Trail Memory (Eligibility Trace Intro)
  // =========================================================================
  function mountMemoryBreadCrumbs(ctx) {
    const svg = ctx.svg("Breadcrumb trail memory garden", "0 0 640 400");
    ctx.stage.append(svg);

    const tiles = new Array(20).fill(TILES.EMPTY);
    tiles[6] = TILES.WALL;
    tiles[8] = TILES.WALL;
    tiles[19] = TILES.GOAL;
    const env = new R.GridEnv({ cols: 5, rows: 4, tiles, start: 0, goal: 19, goalReward: 10 });
    const board = createGridBoard(ctx, svg, env);
    const crumbLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const buddyLayer = ctx.shape(svg, "g", {});
    const buddy = C.create(buddyLayer, C.loadSelected());

    let td = new R.TabularTD(env, { algo: "q-lambda", lambda: 0.85, rng: R.mulberry32(31), maxSteps: 35 });
    let visX = board.cellCenter(0).x;
    let visY = board.cellCenter(0).y;
    let accum = 0;
    let mood = "idle";

    function draw() {
      const values = td.cellValues(0);
      board.render(env, { viewMode: "heatmap", values });
      crumbLayer.replaceChildren();
      for (let i = 0; i < env.numCells; i++) {
        let maxE = 0;
        for (let a = 0; a < 4; a++) maxE = Math.max(maxE, td.E[i * 4 + a]);
        if (maxE > 0.04) {
          const p = board.cellCenter(i);
          ctx.shape(crumbLayer, "circle", {
            cx: p.x,
            cy: p.y,
            r: clamp(4 + maxE * 12, 4, 15),
            fill: "#f59e0b",
            opacity: clamp(0.25 + maxE * 0.65, 0.25, 0.9),
          });
        }
      }
      addReadout(ctx, [
        ["Trail Memory λ", td.lambda],
        ["Episodes", td.episodes],
        ["Snack Goal V(s₀)", fmt(values[0], 2)],
      ]);
    }

    addCharStrip(ctx, (id) => buddy.setCharacter(id));
    ctx.controls.append(
      ctx.chipGroup(
        [
          { value: "0", label: "Short Crumb (λ=0)" },
          { value: "0.85", label: "Long Crumb (λ=0.85)" },
        ],
        "0.85",
        (v) => {
          const lam = Number(v);
          td = new R.TabularTD(env, { algo: lam > 0 ? "q-lambda" : "q-learning", lambda: lam, rng: R.mulberry32(31), maxSteps: 35 });
          ctx.sfx.pop();
          draw();
        },
      ),
    );
    ctrlRow(ctx, [
      ctx.btn("🍞 Follow Crumbs +15 Ep", () => {
        td.trainEpisodes(15);
        mood = "celebrate";
        ctx.sfx.chime();
        ctx.status("Glowing breadcrumbs pass the trophy reward all the way back!", "good");
        draw();
      }, { primary: true }),
    ]);

    draw();
    rafLoop(ctx, (dt, t) => {
      accum += dt;
      if (accum >= 0.2) {
        accum = 0;
        const res = td.step();
        mood = res.goalReached ? "celebrate" : "move";
        draw();
      }
      const p = board.cellCenter(env.decode(td.state)[0]);
      const vx = (p.x - visX) * 10;
      const vy = (p.y - visY) * 10;
      visX += vx * dt;
      visY += vy * dt;
      buddy.update({ x: visX, y: visY, vx, vy, t, mood });
    });
  }

  // =========================================================================
  // Unit 1.8 (3-6): Team Buddy Cookie Share
  // =========================================================================
  function mountTeamBuddyShare(ctx) {
    const svg = ctx.svg("Team buddy cookie share board", "0 0 640 400");
    ctx.stage.append(svg);

    const tiles = new Array(20).fill(TILES.EMPTY);
    tiles[2] = TILES.TREAT;
    tiles[17] = TILES.TREAT;
    tiles[12] = TILES.GOAL;
    const env = new R.GridEnv({ cols: 5, rows: 4, tiles, start: 0, goal: 12 });
    const board = createGridBoard(ctx, svg, env);

    const layerB1 = ctx.shape(svg, "g", {});
    const layerB2 = ctx.shape(svg, "g", {});
    const buddy1 = C.create(layerB1, C.loadSelected());
    const buddy2 = C.create(layerB2, "bird");

    let pos1 = 0;
    let pos2 = 15;
    let shareBonus = true;
    let teamScore = 0;
    let vis1 = board.cellCenter(pos1);
    let vis2 = board.cellCenter(pos2);
    let mood = "idle";

    board.layer.addEventListener("click", (ev) => {
      const g = ev.target.closest?.("[data-cell]");
      if (!g) return;
      const c = Number(g.getAttribute("data-cell"));
      const d1 = env.manhattan(pos1, c);
      const d2 = env.manhattan(pos2, c);
      if (d1 <= d2) pos1 = c;
      else pos2 = c;
      checkCookies();
    });

    function checkCookies() {
      let gained = 0;
      if (env.tiles[pos1] === TILES.TREAT || env.tiles[pos1] === TILES.GOAL) gained += 3;
      if (env.tiles[pos2] === TILES.TREAT || env.tiles[pos2] === TILES.GOAL) gained += 3;
      if (shareBonus && pos1 !== pos2 && gained >= 6) gained += 4;
      teamScore += gained;
      mood = gained >= 6 ? "celebrate" : gained > 0 ? "happy" : "move";
      ctx.sfx[gained >= 6 ? "win" : "pop"]();
      ctx.status(
        shareBonus && gained >= 10
          ? "🤝 Teamwork bonus! Both buddies grabbed snacks together (+10)!"
          : "Tap squares or Step Team to help both buddies share cookies!",
        gained >= 10 ? "good" : "",
      );
      draw();
    }

    function draw() {
      board.render(env, { viewMode: "play", treatIcon: "🍪" });
      addReadout(ctx, [
        ["Reward Mode", shareBonus ? "🤝 Team Bonus (+4)" : "👤 Solo Points"],
        ["Team Score", teamScore, "var(--rl-svg-mint)"],
        ["Buddies At", `(${pos1 % 5},${Math.floor(pos1 / 5)}) & (${pos2 % 5},${Math.floor(pos2 / 5)})`],
      ]);
    }

    addCharStrip(ctx, (id) => {
      buddy1.setCharacter(id);
      const alt = C.LIST.find((x) => x.id !== id)?.id || "bird";
      buddy2.setCharacter(alt);
    });
    ctx.controls.append(
      ctx.chipGroup(
        [
          { value: "team", label: "🤝 Team Bonus" },
          { value: "solo", label: "👤 Solo Points" },
        ],
        "team",
        (v) => {
          shareBonus = v === "team";
          ctx.sfx.pop();
          draw();
        },
      ),
    );
    ctrlRow(ctx, [
      ctx.btn("🍪 Step Team to Snacks", () => {
        pos1 = 2;
        pos2 = 17;
        checkCookies();
      }, { primary: true }),
      ctx.btn("↺ Reset", () => {
        pos1 = 0;
        pos2 = 15;
        teamScore = 0;
        mood = "idle";
        ctx.sfx.pop();
        draw();
      }),
    ]);

    draw();
    rafLoop(ctx, (dt, t) => {
      const p1 = board.cellCenter(pos1);
      const p2 = board.cellCenter(pos2);
      vis1.x += (p1.x - vis1.x) * 9 * dt;
      vis1.y += (p1.y - vis1.y) * 9 * dt;
      vis2.x += (p2.x - vis2.x) * 9 * dt;
      vis2.y += (p2.y - vis2.y) * 9 * dt;
      buddy1.update({ x: vis1.x, y: vis1.y, t, mood });
      buddy2.update({ x: vis2.x, y: vis2.y, t: t + 0.4, mood });
    });
  }

  // =========================================================================
  // Unit 1 Synchronous Chapters (8 chapters, Ages 3-6)
  // =========================================================================
  const initialChapters = [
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
      id: "mud-puddle-penalty",
      tier: "3-6",
      icon: "🌊",
      title: "Muddy Puddle & Treat Path",
      prompt: "Paint muddy puddles and berries, then watch Buddy learn a dry path!",
      speech: {
        en: "Place muddy puddles and sweet berries, then train your buddy to step carefully!",
        fr: "Place des flaques de boue et des baies sucrées, puis entraîne ton ami !",
        zh: "放上泥水坑和甜浆果，训练小伙伴绕开水坑吃到果子！",
        yue: "放上泥水氹同甜果仔，訓練好朋友避開水氹食到果仔！",
      },
      biggerIdea: {
        summary: "Negative rewards teach an agent what to avoid, while positive berries pull the path safely around danger.",
        formula: "R(s′) = +4 (berry), −4 (mud), +10 (trophy)",
        note: "Notice how changing just one puddle shifts the learned arrows!",
      },
      mount: (ctx) => mountMudPuddlePenalty(wrapCtx(ctx)),
    },
    {
      id: "hot-cold-compass-hints",
      tier: "3-6",
      icon: "🧭",
      title: "Hot & Cold Compass Hints",
      prompt: "Drag the hidden prize and tap squares to follow the warm thermometer!",
      speech: {
        en: "Move the hidden prize and tap squares to see if you are getting warmer or colder!",
        fr: "Déplace le trésor caché et touche les cases pour voir si tu es chaud ou froid !",
        zh: "拖动藏起来的礼物，点一点方格看看提示是变热还是变冷！",
        yue: "拖動收埋嘅禮物，撳一撳方格睇下係變熱定變凍！",
      },
      biggerIdea: {
        summary: "Hot-and-cold hints give dense distance clues at every step so a learner finds hidden goals much faster.",
        formula: "Φ(s) = D_max − |x − x_goal| − |y − y_goal|",
        note: "In reinforcement learning, warm/cold distance hints are called reward shaping.",
      },
      mount: (ctx) => mountHotColdCompass(wrapCtx(ctx)),
    },
    {
      id: "try-two-doors-bandit",
      tier: "3-6",
      icon: "🚪",
      title: "Two Mystery Doors",
      prompt: "Tap Blue Door and Gold Door to discover which one hides more berries!",
      speech: {
        en: "Tap both mystery doors to discover which door gives more berries!",
        fr: "Touche les deux portes mystères pour découvrir celle qui donne le plus de baies !",
        zh: "敲一敲两扇神秘的门，看看哪一扇门后面藏着更多浆果！",
        yue: "拍一拍兩道神秘門，睇下邊一道門後面收埋更多果仔！",
      },
      biggerIdea: {
        summary: "Before knowing which choice is best, you have to try each option a few times to estimate its odds.",
        formula: "μ̂_door = (berries found) / (tries)",
        note: "One lucky pull is not enough — repeating tries reveals the true favorite.",
      },
      mount: (ctx) => mountTwoDoorsBandit(wrapCtx(ctx)),
    },
    {
      id: "safe-cliff-walk-buddy",
      tier: "3-6",
      icon: "🦺",
      title: "Safe Bridge vs Splashy Edge",
      prompt: "Switch between Cautious Bridge and Edge Shortcut to keep Buddy dry!",
      speech: {
        en: "Compare a cautious bridge walker with a daring shortcut along the splashy edge!",
        fr: "Compare le chemin sûr du pont avec le raccourci risqué au bord de l’eau !",
        zh: "比较小心走高桥和安全边界，看看小伙伴怎么躲开水花！",
        yue: "比較小心行高橋同貼邊捷徑，睇下好朋友點樣避開水花！",
      },
      biggerIdea: {
        summary: "When a clumsy slip is costly, a smart learner picks a slightly longer safe bridge over a risky edge.",
        formula: "Safe Return = E[ ∑ r_t ] with ε-slips",
        note: "This early puzzle grows into the famous Cliff Walk comparison later on!",
      },
      mount: (ctx) => mountSafeCliffBuddy(wrapCtx(ctx)),
    },
    {
      id: "memory-bread-crumbs",
      tier: "3-6",
      icon: "🍞",
      title: "Breadcrumb Trail Memory",
      prompt: "Watch glowing golden crumbs carry snack rewards backward along Buddy's trail!",
      speech: {
        en: "Watch glowing breadcrumbs remember every recent square that led to the snack!",
        fr: "Regarde les miettes dorées relier chaque case récente jusqu’au goûter !",
        zh: "看看发光的面包屑怎样把点心奖励沿着路线一路传回去！",
        yue: "睇下發光嘅麵包碎點樣將茶點獎勵沿路傳返去！",
      },
      biggerIdea: {
        summary: "Without breadcrumbs, only the very last step learns right away. With breadcrumbs, the whole path shares the win!",
        formula: "Crumb_t(s) = γ λ · Crumb_{t−1}(s)",
        note: "Try Short Crumb (λ=0) vs Long Crumb (λ=0.85) to see the trail glow.",
      },
      mount: (ctx) => mountMemoryBreadCrumbs(wrapCtx(ctx)),
    },
    {
      id: "team-buddy-share",
      tier: "3-6",
      icon: "🤝",
      title: "Team Buddy Cookie Share",
      prompt: "Move two buddies to snacks together and feel how Team Bonus rewards cooperation!",
      speech: {
        en: "Help two buddies grab snacks at the same time to earn a big teamwork bonus!",
        fr: "Aide les deux amis à attraper leurs biscuits ensemble pour gagner le bonus d’équipe !",
        zh: "帮两个小伙伴一起吃到小饼干，看看合作奖励有多高！",
        yue: "幫兩個好朋友一齊食到曲奇餅，睇下團隊獎勵有幾高！",
      },
      biggerIdea: {
        summary: "When two agents share a team reward, they coordinate instead of crowding the same square.",
        formula: "R_team = R_1 + R_2 + Bonus_coop",
        note: "Cooperative team rewards are the heart of Multi-Agent Reinforcement Learning.",
      },
      mount: (ctx) => mountTeamBuddyShare(wrapCtx(ctx)),
    },
  ];

  window.BabyRLUnit1Chapters = initialChapters;

  S.create({
    id: "rl",
    title: "RL Buddy Lab",
    icon: "🎮",
    subtitle: "Train an AI buddy from Ages 3–6 play to Bellman, PPO, RLHF & PhD RL theory.",
    help: "Pick any of the 7 buddies, paint or drag environments, step algorithms live, and explore 68 chapters across 8 units!",
    initialChapters,
    units: [
      {
        id: "u1-early-play",
        level: "3-6",
        course: "Early Play & Rewards",
        title: "Unit 1 · Buddies, Treats & Trails",
        shortTitle: "Unit 1 · Early Play",
        icon: "🌱",
        script: "units/u1-early-play.js",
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
        id: "u2-bandits-horizons",
        level: "7-12",
        course: "Exploration & Horizons",
        title: "Unit 2 · Bandits, Traps & Horizons",
        shortTitle: "Unit 2 · Exploration",
        icon: "🎰",
        script: "units/u2-bandits-horizons.js",
        chapters: [
          { id: "mystery-bandits", tier: "7-12", title: "Mystery Treat Machines", icon: "🎰", prompt: "Test the snack machines! Balance exploring new odds and picking the winner.", formula: "UCB1(i) = μ̂_i + √(2 ln t / n_i)" },
          { id: "reward-hacking", tier: "7-12", title: "Breadcrumbs & Reward Traps", icon: "⭐", prompt: "See how a respawning star tricks your buddy—then fix it with shaping!", formula: "F(s,s′) = γ Φ(s′) − Φ(s)" },
          { id: "epsilon-explorer", tier: "7-12", title: "Explore vs Exploit Dial", icon: "🎲", prompt: "Drag exploration rate ε and compare greedy traps against smart curiosity!", formula: "a = rand() < ε ? explore : argmax Q" },
          { id: "greedy-vs-curious-dice", tier: "7-12", title: "Greedy vs Optimistic Dice", icon: "🎯", prompt: "Compare pessimistic Q₀=0 against optimistic Q₀=+5 initial guesses on loaded dice!", formula: "Q₀(a) = +5 drives natural early exploration" },
          { id: "shortest-reward-grid", tier: "7-12", title: "Step Cost & Shortest Path", icon: "⏱️", prompt: "Toggle step penalty −0.05 vs −1.0 and watch Buddy sprint the shortest path!", formula: "G = R_goal − c · steps" },
          { id: "moving-goal-nonstationary", tier: "7-12", title: "Moving Goalposts", icon: "🍓", prompt: "Swap constant α vs 1/n averaging when the best fruit tree moves mid-game!", formula: "Q ← Q + α (r − Q) tracks moving odds" },
          { id: "windy-grid-drift", tier: "7-12", title: "Windy Gridworld Drift", icon: "💨", prompt: "Drag wind strength across columns and watch Buddy aim upwind to hit the goal!", formula: "y′ = clamp(y + dy − wind[x])" },
          { id: "n-step-lookahead-crumbs", tier: "7-12", title: "1-Step vs N-Step Lookahead", icon: "🔗", prompt: "Step lookahead n = 1, 2, 4, 8 to watch rewards ripple backward down a hallway!", formula: "G_{t:t+n} = ∑ γ^k r_{t+k} + γ^n V(s_{t+n})" },
          { id: "explore-budget-countdown", tier: "7-12", title: "Explore-Then-Commit Budget", icon: "⏳", prompt: "Pick how many of 60 pulls to spend testing before locking onto one winning chest!", formula: "Total = Test(m) + Commit(N − m)" },
        ],
      },
      {
        id: "u3-mdp-bellman",
        level: "hs",
        course: "MDPs, Bandits & Tabular RL",
        title: "Unit 3 · MDPs, Bellman & Tabular RL",
        shortTitle: "Unit 3 · MDPs",
        icon: "🌊",
        script: "units/u3-mdp-bellman.js",
        chapters: [
          { id: "mdp-discount", tier: "hs", title: "MDP Map & Future Vision (γ)", icon: "🧭", prompt: "Drag the Berry and Trophy, and switch γ to change how far ahead Buddy plans!", formula: "G_t = r_t + γ r_{t+1} + γ² r_{t+2} + …" },
          { id: "bellman-wave", tier: "hs", title: "Bellman Value Wave", icon: "🌊", prompt: "Tap squares or Sweep All to watch trophy values ripple backward across the map!", formula: "V*(s) = max_a ∑ P(s′|s,a)[R + γ V*(s′)]" },
          { id: "markov-reward-process", tier: "hs", title: "Markov Reward Process Chains", icon: "🔗", prompt: "Drag transition probability p on a 4-state chain to solve V = (I − γP)⁻¹ r live!", formula: "V = (I − γP)⁻¹ r" },
          { id: "ucb-confidence-bonus", tier: "hs", title: "UCB Confidence Intervals", icon: "📊", prompt: "Drag exploration bonus c and tap arms to shrink upper confidence intervals!", formula: "UCB(a) = Q̂(a) + c √(ln t / N(a))" },
          { id: "thompson-beta-bandit", tier: "hs", title: "Thompson Sampling Beta Curves", icon: "🔔", prompt: "Watch Beta(α, β) posterior bells sharpen and sample winners automatically!", formula: "θ_a ~ Beta(α₀ + wins, β₀ + losses)" },
          { id: "monte-carlo-first-visit", tier: "hs", title: "First-Visit Monte Carlo", icon: "🎲", prompt: "Sample complete episodes in a maze and average returns G_t at episode end!", formula: "V(s) ← V(s) + (1/N(s))(G_t − V(s))" },
          { id: "td0-bootstrap-step", tier: "hs", title: "TD(0) Bootstrapping Step-by-Step", icon: "⚡", prompt: "Step Buddy one move at a time and drag α to watch TD error δ_t update V(s) live!", formula: "δ_t = r_t + γ V(s_{t+1}) − V(s_t)" },
          { id: "tabular-q-learning-maze", tier: "hs", title: "Tabular Q-Learning Maze", icon: "🧩", prompt: "Tap walls and inspect N/E/S/W Q-triangles inside every cell as Q* converges!", formula: "Q(s,a) ← Q + α(r + γ max_a′ Q(s′,a′) − Q)" },
          { id: "stochastic-dice-transitions", tier: "hs", title: "Stochastic Slip Transitions", icon: "🧊", prompt: "Drag ice slip probability p_slip and watch Bellman backups choose the safer detour!", formula: "E[V(s′)] = (1−p)V_intended + ½p(V_L + V_R)" },
        ],
      },
      {
        id: "u4-td-planning-vfa",
        level: "ug",
        course: "Control, Planning & Function Approx",
        title: "Unit 4 · Control, Planning & VFA",
        shortTitle: "Unit 4 · UG Control",
        icon: "⛰️",
        script: "units/u4-td-planning-vfa.js",
        chapters: [
          { id: "qlearning-sarsa", tier: "ug", title: "Cliff Walk: Q-Learning vs. SARSA", icon: "⛰️", prompt: "Race Q-Learning against SARSA along a −50 cliff! Who earns more while exploring?", formula: "Q: max Q(s′,a′) vs SARSA: Q(s′,a′_actual)" },
          { id: "traces-dyna", tier: "ug", title: "Memory Trails: TD(λ) & Dyna-Q", icon: "✨", prompt: "Combine λ eligibility traces with Dyna-Q mental dreaming for rapid learning!", formula: "e_t(s,a) ← γ λ e_{t−1}(s,a) + 1" },
          { id: "value-iteration-mdp", tier: "ug", title: "Value Iteration Contraction (γ)", icon: "📉", prompt: "Drag γ and step Value Iteration to verify ||V_{k+1} − V_k||_∞ ≤ γ^k Δ₀!", formula: "||T V − T U||_∞ ≤ γ ||V − U||_∞" },
          { id: "policy-iteration-eval", tier: "ug", title: "Policy Iteration: Eval vs Improve", icon: "🔄", prompt: "Alternate Policy Evaluation sweeps and Greedy Improvement until policy stabilizes!", formula: "π_{k+1}(s) = argmax_a Q^{π_k}(s,a)" },
          { id: "double-q-maximization-bias", tier: "ug", title: "Double Q-Learning vs Max Bias", icon: "⚖️", prompt: "Test Sutton & Barto's noisy fork: see Q-Learning get fooled while Double Q stays honest!", formula: "Y = r + γ Q₂(s′, argmax_a Q₁(s′,a))" },
          { id: "tile-coding-linear-vfa", tier: "ug", title: "Tile Coding & Linear VFA", icon: "🧱", prompt: "Drag a continuous probe along a smooth reward hill and adjust overlapping tilings!", formula: "V̂(s; w) = wᵀ φ(s)" },
          { id: "deadly-triad-baird", tier: "ug", title: "Baird's Counterexample & Triad", icon: "💥", prompt: "Toggle Off-Policy + Bootstrapping + VFA to watch ||w||₂ explode—then stabilize it!", formula: "Deadly Triad: Function Approx + Bootstrap + Off-Policy" },
          { id: "experience-replay-dqn", tier: "ug", title: "Experience Replay & Target Net", icon: "🎞️", prompt: "Compare correlated online updates against Replay Buffer + Frozen Target Q_{θ⁻}!", formula: "L = (r + γ max Q_{θ⁻}(s′,a′) − Q_θ(s,a))²" },
          { id: "prioritized-sweeping-dyna", tier: "ug", title: "Prioritized Sweeping vs Dyna-Q", icon: "🚀", prompt: "Compare random model replay with |δ|-prioritized sweeping propagating goal values fast!", formula: "Priority(s,a) = |r + γ max Q(s′,a′) − Q(s,a)|" },
        ],
      },
      {
        id: "u5-policy-gradient-deep-rl",
        level: "ms",
        course: "Policy Gradients & Deep RL",
        title: "Unit 5 · Policy Gradients & Deep RL",
        shortTitle: "Unit 5 · Deep RL",
        icon: "🛡️",
        script: "units/u5-policy-gradient-deep-rl.js",
        chapters: [
          { id: "actor-critic", tier: "ms", title: "Actor-Critic Policy Petals", icon: "🌸", prompt: "Drag the Wind handle! Watch Actor petals steer smoothly while Critic estimates value.", formula: "∇J(θ) = E[∇log π_θ(a|s) (r + γV(s′) − V(s))]" },
          { id: "ppo-clip", tier: "ms", title: "Safe Steps: PPO Trust Region", icon: "🛡️", prompt: "Compare Unclipped Policy Gradient against PPO Clip (ε = 0.2) on hover control!", formula: "L^CLIP = E[min(r_t Â_t, clip(r_t, 1−ε, 1+ε)Â_t)]" },
          { id: "policy-gradient-reinforce", tier: "ms", title: "REINFORCE & Baseline Variance", icon: "📉", prompt: "Toggle Value Baseline b(s) to slash Monte Carlo policy gradient variance!", formula: "∇J = E[∇log π(a|s)(G_t − b(s))]" },
          { id: "gae-bias-variance", tier: "ms", title: "Generalized Advantage (GAE)", icon: "🎚️", prompt: "Drag λ_GAE from 0 (low-variance TD) to 1 (unbiased MC) and inspect the error curve!", formula: "Â^{GAE}_t = ∑ (γλ)^l δ_{t+l}" },
          { id: "sac-max-entropy-rl", tier: "ms", title: "Soft Actor-Critic Max-Entropy", icon: "🌡️", prompt: "Drag temperature α in a twin-goal corridor to balance reward with policy entropy!", formula: "J(π) = E[∑ r_t + α H(π(·|s_t))]" },
          { id: "ddpg-td3-twin-critics", tier: "ms", title: "TD3 Twin Critics & Smoothing", icon: "👯", prompt: "Compare Single Critic overestimation against TD3 min(Q₁, Q₂) + delayed updates!", formula: "y = r + γ min_{i=1,2} Q_{θ′_i}(s′, ã′)" },
          { id: "distributional-c51-atoms", tier: "ms", title: "Distributional RL: C51 Atoms", icon: "📊", prompt: "Compare mean-only Q against 21 return probability atoms over safe vs risky paths!", formula: "Z(s,a) = ∑ p_i(s,a) δ_{z_i}" },
          { id: "muzero-latent-tree", tier: "ms", title: "MuZero Latent Dynamics Tree", icon: "🌳", prompt: "Expand a latent search tree (h, g, f) predicting rewards & values without a simulator!", formula: "s^k, r^k = g(s^{k−1}, a^k); p^k, v^k = f(s^k)" },
        ],
      },
      {
        id: "u6-alignment-offline-hier",
        level: "ms",
        course: "Alignment, Offline, Hierarchical & POMDPs",
        title: "Unit 6 · RLHF, Offline, Hier & POMDPs",
        shortTitle: "Unit 6 · Alignment",
        icon: "⚖️",
        script: "units/u6-alignment-offline-hier.js",
        chapters: [
          { id: "rlhf-preferences", tier: "phd", title: "Teach by Comparing (RLHF)", icon: "⚖️", prompt: "Pick which clip is kinder to flowers, then tune KL Anchor β to see Soft-VI re-solve!", formula: "V_β(s) = β log ∑ π_ref(a|s) exp(Q_β/β)" },
          { id: "curiosity-sim2real", tier: "phd", title: "Curiosity & Sim-to-Real Transfer", icon: "🔭", prompt: "Beat a sparse decoy maze with Curiosity, then test Domain Randomization in the wild!", formula: "r_total = r_ext + β / √(N(s′) + 1)" },
          { id: "offline-cql-conservatism", tier: "ms", title: "Offline RL & CQL Conservatism", icon: "🔒", prompt: "Compare naive Offline Q extrapolation on OOD actions with CQL pessimistic penalties!", formula: "min_Q α(E[log∑exp Q] − E_data[Q]) + Bellman" },
          { id: "maxent-inverse-rl", tier: "ms", title: "MaxEnt Inverse RL", icon: "🕵️", prompt: "Tap expert path demos and watch MaxEnt IRL recover the hidden reward weights!", formula: "∇L(θ) = μ_expert − E_{π_θ}[φ]" },
          { id: "successor-features-sr", tier: "ms", title: "Successor Features & Transfer", icon: "🔄", prompt: "Drag new task reward weights w and watch Q(s,a) = ψ(s,a)ᵀw adapt in 0 episodes!", formula: "Q^π_w(s,a) = ψ^π(s,a)ᵀ w" },
          { id: "hierarchical-options-smdps", tier: "ms", title: "Hierarchical Options & SMDPs", icon: "🏛️", prompt: "Switch primitive steps vs Room-Exit Macro Options to slash planning horizon!", formula: "V(s) = max_ω [R(s,ω) + E[γ^k V(s′)]]" },
          { id: "meta-rl-adaptation", tier: "phd", title: "Meta-RL Fast Adaptation", icon: "⚡", prompt: "Drop a Meta-RL agent vs scratch Q-learner onto a mystery task and watch 3-step adaptation!", formula: "θ* = argmax_θ E_{T~p(T)}[J_T(Adapt(θ, D_T))]" },
          { id: "pomdp-belief-simplex", tier: "phd", title: "POMDP Belief State Simplex", icon: "🐯", prompt: "Listen or open doors in the Tiger POMDP! Drag belief b(Left) across convex V*(b)!", formula: "b′(s′) ∝ O(o|s′,a) ∑_s T(s′|s,a) b(s)" },
        ],
      },
      {
        id: "u7-phd-theory-marl",
        level: "phd",
        course: "Doctoral RL Theory & MARL",
        title: "Unit 7 · Regret, Safety, MARL & Spectra",
        shortTitle: "Unit 7 · PhD Theory",
        icon: "🔬",
        script: "units/u7-phd-theory-marl.js",
        chapters: [
          { id: "regret-ucb1-lower-bound", tier: "phd", title: "Lai-Robbins & UCB1 Regret Bounds", icon: "📈", prompt: "Drag arm gap Δ and horizon T to compare empirical regret against ln(T)/Δ bounds!", formula: "liminf R_T / ln T ≥ ∑ Δ_k / KL(p_k || p*)" },
          { id: "fitted-q-bellman-completeness", tier: "phd", title: "Fitted Q & Bellman Completeness", icon: "📐", prompt: "Toggle expressive vs misspecified basis φ and inspect projection error ||TQ − ΠTQ||!", formula: "ε_FQI ≤ C / (1−γ)² · sup_f inf_g ||g − Tf||" },
          { id: "safe-cmdp-lagrangian", tier: "phd", title: "Safe CMDP & Primal-Dual", icon: "🛡️", prompt: "Drag cost limit d_max and step dual multiplier λ to keep risk inside the safety budget!", formula: "min_{λ≥0} max_π V_r(π) − λ(V_c(π) − d_max)" },
          { id: "nash-q-multiagent-selfplay", tier: "phd", title: "Nash-Q & Two-Player Self-Play", icon: "⚔️", prompt: "Tap payoff matrices or run fictitious self-play to watch mixed policies spiral to Nash!", formula: "u₁(π₁*, π₂*) ≥ u₁(π₁, π₂*) ∀π₁" },
          { id: "mean-field-marl-swarms", tier: "phd", title: "Mean-Field MARL Swarms", icon: "🐝", prompt: "Drag congestion aversion on a 24-buddy swarm crossing two bridges to balance traffic!", formula: "Q_i(s, a_i, ā_i) ≈ ∑_j Q_i(s, a_i, a_j)/N" },
          { id: "wasserstein-distributional-rl", tier: "phd", title: "Wasserstein Quantile Regression", icon: "🚚", prompt: "Drag quantile knots τ_i of Z_θ to minimize smooth W₁ distance vs infinite KL!", formula: "W₁(Z, Z′) = ∫₀¹ |F_Z⁻¹(τ) − F_{Z′}⁻¹(τ)| dτ" },
          { id: "spectral-proto-value-funcs", tier: "phd", title: "Spectral Proto-Value Functions", icon: "🌈", prompt: "Inspect graph Laplacian eigenvectors φ₁, φ₂, φ₃ slicing a two-room maze doorway!", formula: "L = D − A,  L φ_k = λ_k φ_k" },
          { id: "bandit-linear-contextual-linucb", tier: "phd", title: "Contextual Bandits & LinUCB", icon: "🔭", prompt: "Click context vectors x_t and watch the ridge ellipsoid √(xᵀ A⁻¹ x) steer choices!", formula: "a_t = argmax (θ̂ᵀ x_a + α √(x_aᵀ A⁻¹ x_a))" },
        ],
      },
      {
        id: "u8-extra-frontiers",
        level: "ug",
        isExtra: true,
        course: "Extra Material · Case Studies & Challenge Labs",
        title: "Unit 8 · MCTS, Games, Drones & Challenges",
        shortTitle: "Unit 8 · Extra",
        icon: "🌟",
        script: "units/u8-extra-frontiers.js",
        chapters: [
          { id: "extra-alphago-mcts-uct", tier: "ug", isExtra: true, title: "AlphaGo MCTS & PUCT Search", icon: "⚫", prompt: "Step Select, Expand, Rollout, and Backprop on a search tree and tune c_puct!", formula: "PUCT = Q(s,a) + c_puct P(s,a) √N / (1 + N(s,a))" },
          { id: "extra-atari-sparse-shaping", tier: "hs", isExtra: true, title: "Sparse Atari Key-Door Shaping", icon: "🗝️", prompt: "Watch ε-greedy fail a 0-reward room until Key→Door potential subgoals unlock it!", formula: "F(s,s′) = γ Φ_subgoal(s′) − Φ_subgoal(s)" },
          { id: "extra-drone-sim2real-wind", tier: "ms", isExtra: true, title: "Quadrotor Drone Sim-to-Real", icon: "🚁", prompt: "Drag training wind range and test real-world gust survival on a hovering quadrotor!", formula: "θ* = argmax E_{ξ~p(ξ)}[J(π_θ; ξ)]" },
          { id: "extra-challenge-break-deadly-triad", tier: "phd", isExtra: true, title: "Challenge: Break & Cure the Triad", icon: "🧩", prompt: "Break Baird's ring with off-policy TD(0), then stabilize using Gradient-TD!", formula: "GTD2: w_{t+1} = w_t + α(φ − γφ′)φᵀ u_t" },
          { id: "extra-llm-rlhf-goodhart-hack", tier: "phd", isExtra: true, title: "LLM RLHF & Goodhart's Law", icon: "📜", prompt: "Drag KL penalty β toward 0: watch proxy score soar while true quality collapses!", formula: "TrueQuality(π) drops when β → 0 (Goodhart)" },
          { id: "extra-dynamic-pricing-mdp", tier: "ug", isExtra: true, title: "Dynamic Inventory Pricing MDP", icon: "🏷️", prompt: "Drag remaining stock and solve backward DP for optimal hold vs clearance prices!", formula: "V_t(n) = max_p [p·P_buy(p) + V_{t−1}(n − buy)]" },
          { id: "extra-traffic-signal-marl", tier: "7-12", isExtra: true, title: "Smart Traffic Light MARL", icon: "🚦", prompt: "Compare Fixed Timers vs Coordinated Green-Wave RL to clear intersection queues!", formula: "Reward = −(Queue_N + Queue_E)" },
          { id: "extra-robot-grasp-curriculum", tier: "3-6", isExtra: true, title: "Robot Claw Curriculum Learning", icon: "🦾", prompt: "Start Buddy on an easy big block, then slide the block farther as skill grows!", formula: "Curriculum: d_1 < d_2 < d_3 as Success > 80%" },
          { id: "extra-grid-world-reward-hacking", tier: "7-12", isExtra: true, title: "Case Study: CoastRunners Boat", icon: "🚤", prompt: "Watch a boat spin in circles farming green turbo buoys—then fix the finish bonus!", formula: "Fix: terminal lap bonus > loop buoy sum" },
        ],
      },
    ],
  });

  document.title = "RL Buddy Lab · Baby Apps";
})();
