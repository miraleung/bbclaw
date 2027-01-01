/* Scratch-Style Snap Block Simulator (Zero eval, tactile 5-10yo friendly) */
window.CodingBlocksSim = (() => {
  const SVG_NS = "http://www.w3.org/2000/svg";

  const BLOCK_DEFS = {
    forward: { cat: "motion", icon: "👣", label: "Forward" },
    right: { cat: "motion", icon: "↪", label: "Turn Right" },
    left: { cat: "motion", icon: "↩", label: "Turn Left" },
    jump: { cat: "motion", icon: "🦘", label: "Jump 2" },
    repeat: { cat: "ctrl", icon: "🔁", label: "Repeat", hasChildren: true },
    ifGem: { cat: "sense", icon: "💎", label: "If Gem", hasChildren: true },
    whileClear: { cat: "ctrl", icon: "🔄", label: "While Clear", hasChildren: true },
    say: { cat: "look", icon: "💬", label: "Say" },
    call: { cat: "sense", icon: "🧩", label: "Helper" },
  };

  const DIRS = [
    { dx: 1, dy: 0, arrow: "→", deg: 0 },
    { dx: 0, dy: 1, arrow: "↓", deg: 90 },
    { dx: -1, dy: 0, arrow: "←", deg: 180 },
    { dx: 0, dy: -1, arrow: "↑", deg: 270 },
  ];

  function cloneBlocks(list) {
    return (list || []).map((b) => ({
      type: b.type,
      count: b.count ?? 3,
      angle: b.angle ?? null,
      text: b.text ?? "Yay!",
      children: b.children ? cloneBlocks(b.children) : [],
    }));
  }

  function countBlocks(list) {
    let n = 0;
    for (const b of list || []) {
      n += 1 + countBlocks(b.children);
    }
    return n;
  }

  function flattenSteps(program, helperFn = [], depth = 0, out = [], guard = { steps: 0 }) {
    if (depth > 8) return out;
    for (const blk of program || []) {
      if (guard.steps > 220) break;
      if (blk.type === "repeat") {
        const times = Math.max(1, Math.min(12, Math.trunc(Number(blk.count) || 2)));
        for (let k = 0; k < times; k++) {
          if (guard.steps > 220) break;
          out.push({ kind: "marker", block: blk, info: `Repeat ${k + 1}/${times}` });
          flattenSteps(blk.children, helperFn, depth + 1, out, guard);
        }
      } else if (blk.type === "ifGem") {
        out.push({ kind: "ifGem", block: blk, children: blk.children, helperFn, depth });
        guard.steps++;
      } else if (blk.type === "whileClear") {
        out.push({ kind: "whileClear", block: blk, children: blk.children, helperFn, depth });
        guard.steps++;
      } else if (blk.type === "call") {
        out.push({ kind: "marker", block: blk, info: "Run Helper" });
        flattenSteps(helperFn, helperFn, depth + 1, out, guard);
      } else {
        out.push({ kind: "action", block: blk });
        guard.steps++;
      }
    }
    return out;
  }

  function createSimState(ex) {
    const cols = ex.cols || 5;
    const rows = ex.rows || 5;
    const turtleMode = Boolean(ex.turtle);
    const startX = turtleMode ? 180 : ex.start?.[0] ?? 0;
    const startY = turtleMode ? 165 : ex.start?.[1] ?? 2;
    const startDir = ex.startDir ?? 0; // 0: right
    return {
      cols,
      rows,
      turtleMode,
      x: startX,
      y: startY,
      dir: startDir,
      angleDeg: ex.startAngle ?? 0,
      turnStepDeg: ex.turnDeg ?? 90,
      stepLen: ex.stepLen ?? 52,
      walls: new Set((ex.walls || []).map(([wx, wy]) => `${wx},${wy}`)),
      puddles: new Set((ex.puddles || []).map(([px, py]) => `${px},${py}`)),
      gems: new Set((ex.gems || []).map(([gx, gy]) => `${gx},${gy}`)),
      collected: new Set(),
      goal: ex.goal ? [...ex.goal] : null,
      trail: [{ x: startX, y: startY }],
      sayText: "",
      steps: 0,
      bumped: false,
      visited: new Set([`${startX},${startY}`]),
      activeBlock: null,
      won: false,
      turnsMade: 0,
      jumpsMade: 0,
      sayCount: 0,
      ifGemTriggered: 0,
      gemFlashKey: "",
    };
  }

  function isBlocked(sim, x, y) {
    if (x < 0 || x >= sim.cols || y < 0 || y >= sim.rows) return true;
    const key = `${x},${y}`;
    return sim.walls.has(key) || sim.puddles.has(key);
  }

  function applyAction(sim, blk) {
    sim.activeBlock = blk;
    if (sim.turtleMode) {
      if (blk.type === "forward") {
        const len = sim.stepLen;
        const rad = (sim.angleDeg * Math.PI) / 180;
        sim.x = Number((sim.x + Math.cos(rad) * len).toFixed(2));
        sim.y = Number((sim.y + Math.sin(rad) * len).toFixed(2));
        sim.trail.push({ x: sim.x, y: sim.y });
        sim.steps++;
      } else if (blk.type === "right") {
        const deg = blk.angle ?? sim.turnStepDeg;
        sim.angleDeg = (sim.angleDeg + deg) % 360;
        sim.turnsMade++;
        sim.steps++;
      } else if (blk.type === "left") {
        const deg = blk.angle ?? sim.turnStepDeg;
        sim.angleDeg = (sim.angleDeg - deg + 360) % 360;
        sim.turnsMade++;
        sim.steps++;
      } else if (blk.type === "say") {
        sim.sayText = blk.text || "Ta-da!";
        sim.sayCount++;
      }
      return "ok";
    }

    const d = DIRS[((sim.dir % 4) + 4) % 4];
    if (blk.type === "forward") {
      const nx = sim.x + d.dx;
      const ny = sim.y + d.dy;
      if (isBlocked(sim, nx, ny)) {
        sim.bumped = true;
        sim.sayText = "Bonk!";
        return "bump";
      }
      sim.x = nx;
      sim.y = ny;
      sim.trail.push({ x: nx, y: ny });
      sim.visited.add(`${nx},${ny}`);
      sim.steps++;
      const key = `${nx},${ny}`;
      if (sim.gems.has(key)) {
        sim.collected.add(key);
        sim.gemFlashKey = key;
        if (!sim.sayText) sim.sayText = "💎 Got gem!";
      } else {
        sim.gemFlashKey = "";
      }
    } else if (blk.type === "jump") {
      const nx = sim.x + d.dx * 2;
      const ny = sim.y + d.dy * 2;
      if (nx < 0 || nx >= sim.cols || ny < 0 || ny >= sim.rows || sim.walls.has(`${nx},${ny}`) || sim.puddles.has(`${nx},${ny}`)) {
        sim.bumped = true;
        sim.sayText = "Careful!";
        return "bump";
      }
      sim.x = nx;
      sim.y = ny;
      sim.trail.push({ x: nx, y: ny });
      sim.visited.add(`${nx},${ny}`);
      sim.jumpsMade++;
      sim.steps++;
      const key = `${nx},${ny}`;
      if (sim.gems.has(key)) {
        sim.collected.add(key);
        sim.gemFlashKey = key;
        if (!sim.sayText) sim.sayText = "💎 Got gem!";
      } else {
        sim.gemFlashKey = "";
      }
    } else if (blk.type === "right") {
      sim.dir = (sim.dir + 1) % 4;
      sim.turnsMade++;
      sim.steps++;
    } else if (blk.type === "left") {
      sim.dir = (sim.dir + 3) % 4;
      sim.turnsMade++;
      sim.steps++;
    } else if (blk.type === "say") {
      sim.sayText = blk.text || "Hello!";
      sim.sayCount++;
    }
    return "ok";
  }

  function buildExecutionFrames(ex, program, helperFn) {
    const sim = createSimState(ex);
    const frames = [];
    const maxOps = 200;
    let ops = 0;

    function snap(eventKind = "step") {
      frames.push({
        x: sim.x,
        y: sim.y,
        dir: sim.dir,
        angleDeg: sim.angleDeg,
        collected: new Set(sim.collected),
        trail: sim.trail.map((p) => ({ ...p })),
        sayText: sim.sayText,
        steps: sim.steps,
        bumped: sim.bumped,
        visited: new Set(sim.visited),
        activeBlock: sim.activeBlock,
        turnsMade: sim.turnsMade,
        jumpsMade: sim.jumpsMade,
        sayCount: sim.sayCount,
        ifGemTriggered: sim.ifGemTriggered,
        gemFlashKey: sim.gemFlashKey,
        eventKind,
      });
    }

    function runList(list, depth = 0) {
      if (depth > 8 || ops >= maxOps) return;
      for (const blk of list || []) {
        if (ops >= maxOps) break;
        if (blk.type === "repeat") {
          const times = Math.max(1, Math.min(12, Math.trunc(Number(blk.count) || 2)));
          for (let k = 0; k < times; k++) {
            if (ops >= maxOps) break;
            sim.activeBlock = blk;
            runList(blk.children, depth + 1);
          }
        } else if (blk.type === "ifGem") {
          sim.activeBlock = blk;
          const d = DIRS[((sim.dir % 4) + 4) % 4];
          const hereKey = `${sim.x},${sim.y}`;
          const aheadKey = `${sim.x + d.dx},${sim.y + d.dy}`;
          const hasHere = sim.gems.has(hereKey);
          const hasAhead = sim.gems.has(aheadKey) && !sim.collected.has(aheadKey);
          const seesGem = hasHere || hasAhead;
          if (seesGem) {
            sim.ifGemTriggered++;
            sim.gemFlashKey = hasHere ? hereKey : aheadKey;
            if (hasHere && !sim.collected.has(hereKey)) sim.collected.add(hereKey);
            snap("ifGem");
            runList(blk.children, depth + 1);
          }
        } else if (blk.type === "whileClear") {
          let guard = 0;
          while (guard < 24 && ops < maxOps) {
            const d = DIRS[((sim.dir % 4) + 4) % 4];
            if (isBlocked(sim, sim.x + d.dx, sim.y + d.dy)) break;
            if (sim.goal && sim.x === sim.goal[0] && sim.y === sim.goal[1]) break;
            sim.activeBlock = blk;
            runList(blk.children, depth + 1);
            guard++;
          }
        } else if (blk.type === "call") {
          sim.activeBlock = blk;
          runList(helperFn, depth + 1);
        } else {
          ops++;
          const res = applyAction(sim, blk);
          snap(res);
          if (res === "bump") return;
        }
      }
    }

    runList(program, 0);
    return { sim, frames };
  }

  function checkWin(ex, finalState, program) {
    if (!finalState) return false;
    if (finalState.bumped && !ex.allowBump) return false;
    if (typeof ex.checkWin === "function") return Boolean(ex.checkWin(finalState, program));
    if (ex.turtle) {
      const minTrail = ex.minTrail ?? 4;
      const minTurns = ex.minTurns ?? 3;
      return finalState.trail.length >= minTrail && finalState.turnsMade >= minTurns;
    }
    const atGoal = !ex.goal || (finalState.x === ex.goal[0] && finalState.y === ex.goal[1]);
    const gotGems = !ex.gems?.length || finalState.collected.size >= ex.gems.length;
    const saidOk = !ex.requireSay || finalState.sayCount >= 1;
    const repeatOk = !ex.requireRepeat || program.some((b) => b.type === "repeat" && b.children?.length);
    return atGoal && gotGems && saidOk && repeatOk;
  }

  function mount(ctx, makeExerciseSpec) {
    const E = ctx.E;
    let exIdx = ctx.exerciseIndex || 0;
    let currentEx = null;
    let program = [];
    let helperProgram = [];
    let targetList = program;
    let targetName = "Main Script";
    let sim = null;
    let animTimer = null;
    let frames = [];
    let framePtr = 0;
    let activeBlockRef = null;

    const initialEx = ctx.exercises(makeExerciseSpec, {
      onSelect: (idx, item) => {
        stopAnim();
        loadExercise(idx, item);
      },
    });

    function stopAnim() {
      if (animTimer) {
        clearInterval(animTimer);
        animTimer = null;
      }
      activeBlockRef = null;
    }
    ctx.onCleanup(stopAnim);

    const shell = E("div", { class: "bc-stage-shell" });
    const visualPane = E("div", { class: "bc-visual-pane" });
    const editorPane = E("div", { class: "bc-editor-pane" });

    const stageTitle = E("span", { class: "bc-pane-title", text: "🦊 Stage" });
    const goalPill = E("span", { class: "bc-goal-pill", text: "Goal" });
    const visualHead = E("div", { class: "bc-pane-head" }, [stageTitle, goalPill]);

    const svgFrame = E("div", { class: "bc-svg-frame" });
    const svg = document.createElementNS(SVG_NS, "svg");
    svg.setAttribute("viewBox", "0 0 360 320");
    svg.setAttribute("role", "img");
    svg.setAttribute("aria-label", "Scratch sprite stage");
    svg.classList.add("bc-stage-svg", "stem-svg");
    svgFrame.append(svg);

    visualPane.append(visualHead, svgFrame);

    const editorTitle = E("span", { class: "bc-pane-title", text: "🧩 Blocks" });
    const targetBadge = E("span", { class: "bc-goal-pill", text: "Adding to: Main" });
    const editorHead = E("div", { class: "bc-pane-head" }, [editorTitle, targetBadge]);

    const paletteEl = E("div", { class: "bc-palette", role: "group", "aria-label": "Block palette" });
    const scriptListEl = E("div", { class: "bc-script-list", "aria-label": "Workspace blocks" });

    editorPane.append(editorHead, paletteEl, scriptListEl);
    shell.append(visualPane, editorPane);
    ctx.stage.append(shell);

    function renderStageSvg() {
      svg.replaceChildren();
      const s = sim;
      if (!s) return;

      if (s.turtleMode) {
        const bg = ctx.shape(svg, "rect", { x: 4, y: 4, width: 352, height: 312, rx: 14, fill: "var(--bc-card)", stroke: "var(--bc-line)", "stroke-width": 1.5 });
        bg.setAttribute("pointer-events", "none");

        // Subtle dot grid
        for (let gx = 40; gx <= 320; gx += 40) {
          for (let gy = 40; gy <= 280; gy += 40) {
            ctx.shape(svg, "circle", { cx: gx, cy: gy, r: 1.8, fill: "var(--bc-line)" });
          }
        }

        // Pen trail
        if (s.trail.length >= 2) {
          const pts = s.trail.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");
          ctx.shape(svg, "polyline", {
            points: pts,
            fill: "none",
            stroke: "var(--bc-motion)",
            "stroke-width": 4,
            "stroke-linecap": "round",
            "stroke-linejoin": "round",
            "pointer-events": "none",
          });
        }

        // Turtle sprite
        const rad = (s.angleDeg * Math.PI) / 180;
        const tx = Math.max(22, Math.min(338, s.x));
        const ty = Math.max(22, Math.min(298, s.y));
        const turtleG = ctx.shape(svg, "g", { class: "bc-clickable", role: "button", tabindex: "0", "aria-label": "Run turtle blocks" });
        ctx.shape(turtleG, "circle", { cx: tx, cy: ty, r: 18, fill: "var(--bc-sense-soft)", stroke: "var(--bc-sense)", "stroke-width": 2.2 });
        ctx.shape(turtleG, "line", {
          x1: tx,
          y1: ty,
          x2: tx + Math.cos(rad) * 20,
          y2: ty + Math.sin(rad) * 20,
          stroke: "var(--bc-ctrl)",
          "stroke-width": 3.5,
          "stroke-linecap": "round",
        });
        ctx.shape(turtleG, "text", { x: tx, y: ty + 6, "text-anchor": "middle", "font-size": 19, fill: "var(--bc-ink)" }, "🐢");
        turtleG.addEventListener("click", () => runProgram());
        if (s.sayText) {
          ctx.shape(svg, "rect", { x: Math.max(12, tx - 52), y: Math.max(8, ty - 46), width: 104, height: 24, rx: 10, fill: "var(--bc-look-soft)", stroke: "var(--bc-look)" });
          ctx.shape(svg, "text", { x: Math.max(64, tx), y: Math.max(24, ty - 30), "text-anchor": "middle", "font-size": 11, "font-weight": 800, fill: "var(--bc-look-ink)" }, s.sayText.slice(0, 14));
        }
        return;
      }

      // Grid stage
      const pad = 16;
      const cellSize = Math.floor(Math.min((360 - pad * 2) / s.cols, (320 - pad * 2) / s.rows));
      const ox = Math.floor((360 - cellSize * s.cols) / 2);
      const oy = Math.floor((320 - cellSize * s.rows) / 2);

      for (let r = 0; r < s.rows; r++) {
        for (let c = 0; c < s.cols; c++) {
          const x = ox + c * cellSize;
          const y = oy + r * cellSize;
          const key = `${c},${r}`;
          const isWall = s.walls.has(key);
          const isPuddle = s.puddles.has(key);
          const isGoal = s.goal && s.goal[0] === c && s.goal[1] === r;
          const hasGem = s.gems.has(key) && !s.collected.has(key);
          const isSprite = s.x === c && s.y === r;

          let fill = (r + c) % 2 === 0 ? "var(--bc-card)" : "var(--bc-panel)";
          if (isWall) fill = "#475569";
          else if (isPuddle) fill = "var(--bc-motion-soft)";
          else if (isGoal) fill = "var(--bc-sense-soft)";

          const cellG = ctx.shape(svg, "g", {
            class: "bc-clickable",
            "data-cell": `${c},${r}`,
            role: "button",
            tabindex: "0",
            "aria-label": `Grid cell ${c + 1},${r + 1}`,
          });
          ctx.shape(cellG, "rect", {
            x: x + 2,
            y: y + 2,
            width: cellSize - 4,
            height: cellSize - 4,
            rx: 10,
            fill,
            stroke: isGoal ? "var(--bc-sense)" : "var(--bc-line)",
            "stroke-width": isGoal ? 2.4 : 1.3,
          });

          if (isWall) {
            ctx.shape(cellG, "text", { x: x + cellSize / 2, y: y + cellSize / 2 + 8, "text-anchor": "middle", "font-size": Math.min(26, cellSize * 0.48), fill: "#ffffff" }, "🧱");
          } else if (isPuddle) {
            ctx.shape(cellG, "text", { x: x + cellSize / 2, y: y + cellSize / 2 + 8, "text-anchor": "middle", "font-size": Math.min(24, cellSize * 0.45), fill: "var(--bc-motion-ink)" }, "🌊");
          } else if (isGoal && !isSprite) {
            ctx.shape(cellG, "text", { x: x + cellSize / 2, y: y + cellSize / 2 + 8, "text-anchor": "middle", "font-size": Math.min(26, cellSize * 0.48), fill: "var(--bc-sense-ink)" }, "🏁");
          }
          if (hasGem && !isSprite) {
            ctx.shape(cellG, "text", { x: x + cellSize / 2, y: y + cellSize / 2 + 8, "text-anchor": "middle", "font-size": Math.min(24, cellSize * 0.44), fill: "var(--bc-look-ink)" }, "💎");
          } else if (s.collected.has(key)) {
            ctx.shape(cellG, "circle", {
              cx: x + cellSize / 2,
              cy: y + cellSize / 2,
              r: Math.min(22, cellSize * 0.39),
              fill: "none",
              stroke: "var(--bc-ctrl)",
              "stroke-width": 2,
              "stroke-dasharray": "5 3",
              opacity: 0.75,
              "pointer-events": "none",
            });
          }
          if (s.gemFlashKey === key) {
            ctx.shape(cellG, "circle", {
              cx: x + cellSize / 2,
              cy: y + cellSize / 2,
              r: Math.min(26, cellSize * 0.46),
              fill: "none",
              stroke: "var(--bc-sense)",
              "stroke-width": 3,
              "pointer-events": "none",
            });
          }

          cellG.addEventListener("click", () => {
            if (isSprite) {
              runProgram();
              return;
            }
            // Interactive kid-friendly tap: clicking adjacent cell snaps a quick step or runs!
            const d = DIRS[((s.dir % 4) + 4) % 4];
            if (c === s.x + d.dx && r === s.y + d.dy) {
              addBlock("forward");
            } else {
              runProgram();
            }
          });
        }
      }

      // Draw trail dots
      for (const pt of s.trail) {
        const px = ox + pt.x * cellSize + cellSize / 2;
        const py = oy + pt.y * cellSize + cellSize / 2;
        ctx.shape(svg, "circle", { cx: px, cy: py, r: 4, fill: "var(--bc-motion)", opacity: 0.45, "pointer-events": "none" });
      }

      // Sprite character
      const sx = ox + s.x * cellSize + cellSize / 2;
      const sy = oy + s.y * cellSize + cellSize / 2;
      const d = DIRS[((s.dir % 4) + 4) % 4];
      const spriteG = ctx.shape(svg, "g", { "pointer-events": "none" });
      ctx.shape(spriteG, "circle", {
        cx: sx,
        cy: sy,
        r: Math.min(23, cellSize * 0.39),
        fill: s.won ? "var(--bc-sense-soft)" : "var(--bc-ctrl-soft)",
        stroke: s.won ? "var(--bc-sense)" : "var(--bc-ctrl)",
        "stroke-width": 2.4,
      });
      ctx.shape(spriteG, "text", { x: sx, y: sy + 7, "text-anchor": "middle", "font-size": Math.min(26, cellSize * 0.46), fill: "var(--bc-ink)" }, currentEx?.sprite || "🦊");
      ctx.shape(spriteG, "text", { x: sx + cellSize * 0.28, y: sy - cellSize * 0.2, "text-anchor": "middle", "font-size": 13, "font-weight": 900, fill: "var(--bc-ink)" }, d.arrow);

      if (s.sayText) {
        const bx = Math.max(10, Math.min(244, sx - 52));
        const by = Math.max(6, sy - cellSize * 0.65);
        ctx.shape(svg, "rect", { x: bx, y: by, width: 104, height: 24, rx: 10, fill: "var(--bc-look-soft)", stroke: "var(--bc-look)", "stroke-width": 1.5, "pointer-events": "none" });
        ctx.shape(svg, "text", { x: bx + 52, y: by + 16, "text-anchor": "middle", "font-size": 11, "font-weight": 800, fill: "var(--bc-look-ink)", "pointer-events": "none" }, s.sayText.slice(0, 14));
      }
    }

    function addBlock(type) {
      stopAnim();
      if (countBlocks(program) + countBlocks(helperProgram) >= 24) {
        ctx.status("Workspace full (24 blocks max). Remove a block to add more!", "warn");
        return;
      }
      const blk = {
        type,
        count: currentEx?.defaultRepeat ?? 3,
        angle: currentEx?.turnDeg ?? null,
        text: currentEx?.sayDefault || "Hello!",
        children: [],
      };
      targetList.push(blk);
      ctx.sfx.pop();
      renderWorkspace();
      resetSim();
    }

    function renderPalette() {
      const allowed = currentEx?.palette || ["forward", "right", "left", "repeat"];
      paletteEl.replaceChildren(
        ...allowed.map((type) => {
          const def = BLOCK_DEFS[type] || BLOCK_DEFS.forward;
          return E("button", {
            type: "button",
            class: "bc-palette-btn",
            "data-cat": def.cat,
            text: `${def.icon} ${def.label}`,
            onclick: () => addBlock(type),
          });
        }),
      );
    }

    function renderBlockList(list, listLabel, depth = 0) {
      const frag = document.createDocumentFragment();
      if (!list.length) {
        frag.append(E("p", { class: "bc-empty-hint", text: depth === 0 ? "Tap a colored block above to snap it here!" : "Tap '+ Inside' then tap a block above." }));
        return frag;
      }
      list.forEach((blk, i) => {
        const def = BLOCK_DEFS[blk.type] || BLOCK_DEFS.forward;
        const card = E("div", {
          class: "bc-snap-block" + (activeBlockRef === blk ? " is-executing" : ""),
          "data-cat": def.cat,
        });
        let labelStr = `${def.icon} ${def.label}`;
        if (blk.type === "repeat") labelStr = `🔁 Repeat ${blk.count}×`;
        if (blk.type === "say") labelStr = `💬 Say "${blk.text}"`;
        const row = E("div", { class: "bc-snap-row" }, [
          E("span", { class: "bc-snap-label", text: labelStr }),
        ]);

        if (blk.type === "repeat") {
          row.append(
            E("button", {
              type: "button",
              class: "bc-mini-btn",
              "aria-label": "Decrease repeat count",
              text: "−",
              onclick: () => {
                blk.count = Math.max(1, (blk.count || 2) - 1);
                ctx.sfx.pop();
                renderWorkspace();
              },
            }),
            E("button", {
              type: "button",
              class: "bc-mini-btn",
              "aria-label": "Increase repeat count",
              text: "+",
              onclick: () => {
                blk.count = Math.min(12, (blk.count || 2) + 1);
                ctx.sfx.pop();
                renderWorkspace();
              },
            }),
          );
        }

        if (def.hasChildren && depth < 2) {
          const isTarget = targetList === blk.children;
          row.append(
            E("button", {
              type: "button",
              class: "bc-mini-btn" + (isTarget ? " is-active" : ""),
              text: isTarget ? "✓ Inside" : "+ Inside",
              onclick: () => {
                targetList = blk.children;
                targetName = `${def.label} Inside`;
                ctx.sfx.pop();
                renderWorkspace();
              },
            }),
          );
        }

        row.append(
          E("button", {
            type: "button",
            class: "bc-mini-btn",
            "aria-label": "Move block up",
            text: "↑",
            onclick: () => {
              if (i === 0) return;
              [list[i - 1], list[i]] = [list[i], list[i - 1]];
              ctx.sfx.pop();
              renderWorkspace();
            },
          }),
          E("button", {
            type: "button",
            class: "bc-mini-btn",
            "aria-label": "Remove block",
            text: "×",
            onclick: () => {
              if (targetList === blk.children) {
                targetList = program;
                targetName = "Main Script";
              }
              list.splice(i, 1);
              ctx.sfx.pop();
              renderWorkspace();
              resetSim();
            },
          }),
        );
        card.append(row);

        if (def.hasChildren) {
          const nested = E("div", { class: "bc-nested-list" }, [
            renderBlockList(blk.children, `${def.label} Inside`, depth + 1),
          ]);
          card.append(nested);
        }
        frag.append(card);
      });
      return frag;
    }

    function renderWorkspace() {
      targetBadge.textContent = `Adding to: ${targetName}`;
      scriptListEl.replaceChildren();

      if (currentEx?.hasHelper) {
        const mainBtn = E("button", {
          type: "button",
          class: "bc-mini-btn" + (targetList === program ? " is-active" : ""),
          text: "Main",
          onclick: () => {
            targetList = program;
            targetName = "Main Script";
            renderWorkspace();
          },
        });
        const helpBtn = E("button", {
          type: "button",
          class: "bc-mini-btn" + (targetList === helperProgram ? " is-active" : ""),
          text: "🧩 Helper",
          onclick: () => {
            targetList = helperProgram;
            targetName = "Helper";
            renderWorkspace();
          },
        });
        scriptListEl.append(E("div", { class: "bc-snap-row" }, [mainBtn, helpBtn]));
      } else if (targetList !== program) {
        scriptListEl.append(
          E("button", {
            type: "button",
            class: "bc-mini-btn",
            text: "↩ Back to Main",
            onclick: () => {
              targetList = program;
              targetName = "Main Script";
              renderWorkspace();
            },
          }),
        );
      }

      scriptListEl.append(renderBlockList(program, "Main Script", 0));
      if (currentEx?.hasHelper) {
        scriptListEl.append(
          E("div", { class: "bc-snap-label", text: "🧩 Helper Definition:" }),
          renderBlockList(helperProgram, "Helper", 0),
        );
      }
    }

    function syncReadout() {
      const s = sim;
      if (!s || !currentEx) return;
      const goalText = currentEx.goalLabel || "Reach 🏁";
      goalPill.textContent = s.won ? `✓ ${goalText}` : goalText;
      goalPill.classList.toggle("is-done", s.won);

      const rows = [
        ["Exercise", `${exIdx + 1} / 50 · ${currentEx.tierLabel || "Play"}`],
        ["Blocks", `${countBlocks(program) + countBlocks(helperProgram)}`],
        ["Steps", `${s.steps}`],
      ];
      if (s.gems.size > 0) rows.push(["Gems", `${s.collected.size} / ${s.gems.size}`]);
      if (s.turtleMode) rows.push(["Turns", `${s.turnsMade} (${Math.round(s.angleDeg)}°)`]);
      ctx.readout.replaceChildren(
        ...rows.map(([k, v]) =>
          E("div", { class: "stem-readout-row" }, [
            E("span", { class: "stem-readout-label", text: k }),
            E("span", { class: "stem-readout-val", text: v }),
          ]),
        ),
      );
    }

    function resetSim() {
      stopAnim();
      sim = createSimState(currentEx);
      frames = [];
      framePtr = 0;
      renderStageSvg();
      renderWorkspace();
      syncReadout();
    }

    function applyFrame(f) {
      if (!f || !sim) return;
      sim.x = f.x;
      sim.y = f.y;
      sim.dir = f.dir;
      sim.angleDeg = f.angleDeg;
      sim.collected = new Set(f.collected);
      sim.trail = f.trail.map((p) => ({ ...p }));
      sim.sayText = f.sayText;
      sim.steps = f.steps;
      sim.bumped = f.bumped;
      sim.visited = new Set(f.visited);
      sim.turnsMade = f.turnsMade;
      sim.jumpsMade = f.jumpsMade;
      sim.sayCount = f.sayCount;
      sim.ifGemTriggered = f.ifGemTriggered || 0;
      sim.gemFlashKey = f.gemFlashKey || "";
      activeBlockRef = f.activeBlock;
    }

    function finishRun() {
      stopAnim();
      const won = checkWin(currentEx, sim, program);
      sim.won = won;
      if (won) {
        ctx.sfx.win();
        ctx.markSolved(exIdx);
        ctx.status(`🎉 Awesome! Exercise ${exIdx + 1} solved in ${sim.steps} steps!`, "good");
      } else if (sim.bumped) {
        ctx.sfx.boing();
        ctx.status("Oops! Bumped a wall or puddle—adjust your blocks and try again!", "warn");
      } else {
        ctx.status("Keep going! Snap more blocks to complete the goal.", "");
      }
      renderStageSvg();
      renderWorkspace();
      syncReadout();
    }

    function stepOnce() {
      if (!program.length && !helperProgram.length) {
        ctx.status("Tap a block to add it first!", "warn");
        return;
      }
      if (!frames.length) {
        sim = createSimState(currentEx);
        const built = buildExecutionFrames(currentEx, program, helperProgram);
        frames = built.frames;
        framePtr = 0;
      }
      if (framePtr < frames.length) {
        applyFrame(frames[framePtr++]);
        ctx.sfx.pop();
        renderStageSvg();
        renderWorkspace();
        syncReadout();
        if (framePtr >= frames.length) finishRun();
      } else {
        finishRun();
      }
    }

    function runProgram() {
      stopAnim();
      if (!program.length) {
        ctx.status("Snap at least one block to run!", "warn");
        return;
      }
      sim = createSimState(currentEx);
      const built = buildExecutionFrames(currentEx, program, helperProgram);
      frames = built.frames;
      framePtr = 0;
      if (!frames.length) {
        finishRun();
        return;
      }
      ctx.status("Running your blocks…");
      applyFrame(frames[framePtr++]);
      renderStageSvg();
      renderWorkspace();
      syncReadout();
      if (framePtr >= frames.length) {
        finishRun();
        return;
      }
      animTimer = setInterval(() => {
        if (framePtr < frames.length) {
          applyFrame(frames[framePtr++]);
          renderStageSvg();
          renderWorkspace();
          syncReadout();
        } else {
          finishRun();
        }
      }, 210);
    }

    function loadExercise(idx, item) {
      exIdx = idx;
      currentEx = item || initialEx;
      program = cloneBlocks(currentEx.starter || []);
      helperProgram = cloneBlocks(currentEx.starterHelper || []);
      targetList = program;
      targetName = "Main Script";
      stageTitle.textContent = `${currentEx.sprite || "🦊"} ${currentEx.stageLabel || "Stage"}`;
      renderPalette();
      resetSim();
      ctx.status(currentEx.hint || `Exercise ${idx + 1}: ${currentEx.goalLabel || "Solve with blocks!"}`);
    }

    const ctrlRow1 = E("div", { class: "bc-ctrl-row" }, [
      ctx.btn("▶ Run", () => runProgram(), { primary: true }),
      ctx.btn("⏭ Step", () => stepOnce()),
      ctx.btn("↺ Reset", () => {
        ctx.sfx.pop();
        resetSim();
        ctx.status("Reset sprite to start.");
      }),
    ]);
    const ctrlRow2 = E("div", { class: "bc-ctrl-row" }, [
      ctx.btn("✨ Starter", () => {
        stopAnim();
        loadExercise(exIdx, currentEx);
        ctx.sfx.whoosh();
      }),
      ctx.btn("🧹 Clear", () => {
        stopAnim();
        program = [];
        helperProgram = [];
        targetList = program;
        targetName = "Main Script";
        ctx.sfx.pop();
        resetSim();
      }),
    ]);
    ctx.controls.append(ctrlRow1, ctrlRow2);

    loadExercise(exIdx, initialEx);
  }

  return { mount, createSimState, buildExecutionFrames, checkWin };
})();
