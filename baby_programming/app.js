(() => {
  const B = BabyApps,
    E = B.el;
  const speed = E("input", {
    id: "robotSpeed",
    type: "range",
    min: 80,
    max: 1000,
    step: 20,
    value: B.load("robotSpeed", 350),
  });
  speed.oninput = () => B.save("robotSpeed", Number(speed.value));
  const settings = E("div", {}, [
    E("label", {
      for: "robotSpeed",
      text: "Time per block (faster ← → slower)",
    }),
    speed,
  ]);
  const { main } = B.shell({
    title: "Robot Workshop",
    icon: "🤖",
    subtitle: "Little blocks of code. Big robot adventures.",
    settings,
    help: "Play together: tap a block to add it to the selected event. For loops repeat a number of times. While loops repeat while their condition is true. If/else chooses a path. Tap Add inside or Else to choose where new blocks go. Variables store numbers. Functions collect reusable blocks; create one below the editor. Run starts your plan. Arrow buttons or arrow keys run their matching events to make games. Stars add to score; reaching the flag wins. Paint walls, stars, and the goal to design your own game. Projects save in this browser and can be exported/imported. Runs stop after 500 blocks to catch endless loops. Use Test plan to check one program across several maps. Try a loop with the Flag not reached condition. Arrow controls still work for exploring. No hidden shortcuts.",
  });
  const events = {
    start: "▶ Start",
    up: "⬆ Up",
    down: "⬇ Down",
    left: "⬅ Left",
    right: "➡ Right",
    star: "⭐ Star collected",
    bump: "🧱 Bumped",
  };
  const initial = () => ({
    version: 1,
    code: {
      start: [],
      up: [{ type: "north" }],
      down: [{ type: "south" }],
      left: [{ type: "west" }],
      right: [{ type: "east" }],
      star: [],
      bump: [],
    },
    walls: [11, 19, 27, 35],
    stars: [5, 22, 41],
    goal: 7,
    start: 56,
  });
  function valid(project) {
    let total = 0;
    function nodes(list, depth = 0) {
      if (!Array.isArray(list) || depth > 12) return false;
      return list.every((n) => {
        if (
          !n ||
          ![
            "move",
            "right",
            "left",
            "north",
            "south",
            "west",
            "east",
            "say",
            "wait",
            "sound",
            "repeat",
            "while",
            "if",
            "set",
            "change",
            "call",
          ].includes(n.type) ||
          ++total > 400
        )
          return false;
        return (
          (!n.children || nodes(n.children, depth + 1)) &&
          (!n.otherwise || nodes(n.otherwise, depth + 1))
        );
      });
    }
    return (
      project?.version === 1 &&
      project.code &&
      typeof project.code === "object" &&
      Object.entries(project.code).every(
        ([k, v]) =>
          /^(start|up|down|left|right|star|bump|fn_[a-zA-Z0-9_]{1,30})$/.test(
            k,
          ) && nodes(v),
      ) &&
      Object.keys(events).every((k) => Array.isArray(project.code[k])) &&
      ["walls", "stars"].every(
        (k) =>
          Array.isArray(project[k]) &&
          project[k].every((n) => Number.isInteger(n) && n >= 0 && n < 64),
      ) &&
      [project.goal, project.start].every(
        (n) => Number.isInteger(n) && n >= 0 && n < 64,
      )
    );
  }
  const stored = B.load("robotProject");
  let project = valid(stored) ? stored : initial(),
    activeEvent = "start",
    target = project.code.start,
    targetLabel = "Start",
    running = false,
    runId = 0,
    executing = null;
  let simulation = RobotEngine.stateFor(project),
    testMap = null;
  const currentWorld = () => (testMap ? { ...project, ...testMap } : project);
  const arrows = ["→", "↓", "←", "↑"];
  const grid = E("div", { class: "robot-world", "aria-label": "Robot world" }),
    score = E("span"),
    position = E("span"),
    bubble = E("div", {
      class: "robot-bubble",
      role: "status",
      text: "Hello! What shall we build?",
    }),
    status = E("p", { id: "status", class: "status", role: "status" }),
    code = E("div", { class: "code-container" }),
    tabs = E("div", { class: "event-tabs" }),
    palette = E("div", { class: "block-palette" }),
    targetCaption = E("p", { class: "palette-caption" });
  const paint = E("select", { "aria-label": "World paint tool" });
  for (const [value, text] of Object.entries({
    none: "🖐 Explore",
    wall: "🧱 Wall",
    star: "⭐ Star",
    goal: "🏁 Goal",
    start: "🤖 Start",
    erase: "🧽 Erase",
  }))
    paint.append(E("option", { value, text }));
  const runButton = E("button", {
      class: "primary",
      text: "▶ Run",
      onclick: () => runEvent("start", true),
    }),
    stopButton = E("button", { text: "■ Stop", onclick: stop });
  const worldPanel = E("section", { class: "panel" }, [
    E("div", { class: "world-score" }, [score, position]),
    grid,
    bubble,
    E("div", { class: "controls world-actions" }, [
      runButton,
      stopButton,
      E("button", { text: "Test plan", onclick: () => projectTests.show() }),
      E("button", {
        text: "↺ Reset world",
        onclick: () => {
          reset();
          B.status("Back at the start. Stars restored.");
        },
      }),
    ]),
    E("div", { class: "controls" }, [paint]),
    E("p", {
      class: "workspace-caption",
      text: "Tap the robot to run. Tap a neighboring square to try an arrow event.",
    }),
  ]);
  const arrowsBox = E("div", {
    class: "robot-controls",
    "aria-label": "Game controller",
  });
  for (const [key, label] of Object.entries({
    up: "⬆",
    left: "⬅",
    down: "⬇",
    right: "➡",
  }))
    arrowsBox.append(
      E("button", {
        class: key,
        "aria-label": "Move " + key,
        text: label,
        onclick: () => runEvent(key),
      }),
    );
  worldPanel.append(arrowsBox);
  const template = E("select", {
    class: "template-select",
    "aria-label": "Example project",
  });
  for (const [value, text] of Object.entries({
    none: "Load example (replaces plan)…",
    dance: "💃 Dancing robot · loops + functions",
    maze: "⭐ Star collector · playable game",
    count: "🔢 Counting robot · while + variables",
    choose: "🔀 Careful robot · if / else",
    square: "🟦 Challenge · draw a square",
    challengeSteps: "🌱 Challenge · three steps",
    challengeTurn: "🌻 Challenge · turn a corner",
    challengeLoop: "🌟 Challenge · collect four stars",
    "wall-follower": "🧱 Robotics · Wall follower (right-hand rule)",
    "beacon-sweep": "⭐ Robotics · Beacon sweep",
  }))
    template.append(E("option", { value, text }));
  const functionName = E("input", {
    type: "text",
    placeholder: "Function name",
    "aria-label": "New function name",
    maxlength: 30,
  });
  const projectInput = E("input", {
    type: "file",
    accept: ".json,application/json",
    "aria-label": "Import robot project",
  });
  const clearProgram = E("button", {
    text: "Clear program",
    onclick: () => {
      stop();
      project.code = Object.fromEntries(
        Object.keys(events).map((key) => [key, []]),
      );
      selectEvent("start");
      persist();
      reset();
      B.status("Program cleared.");
    },
  });
  // 50 Graded Block-Coding Missions & Collapsed CS Explanation Drawer
  const BP_STORAGE = "baby_programming_missions";
  const missionBank =
    window.ExerciseKit && RobotProjects.createMissionBank
      ? RobotProjects.createMissionBank(ExerciseKit)
      : null;
  let activeMissionIdx = 0;
  const missionStepperHost = E("div");
  const missionPromptEl = E("p", { class: "bp-mission-prompt" });
  const missionStatusEl = E("p", { class: "bp-mission-status" });
  const loadMissionBtn = E("button", {
    type: "button",
    text: "🗺 Load map",
    onclick: () => {
      if (!missionBank) return;
      const m = missionBank.get(activeMissionIdx);
      testMap = null;
      paint.disabled = false;
      paint.value = "none";
      project.start = m.map.start;
      project.goal = m.map.goal;
      project.walls = [...m.map.walls];
      project.stars = [...m.map.stars];
      persist();
      reset();
      missionStatusEl.className = "bp-mission-status";
      missionStatusEl.textContent = `Map loaded: ${m.name}. Hint: ${m.hint}`;
    },
  });
  const checkMissionBtn = E("button", {
    type: "button",
    class: "primary",
    text: "✓ Check mission",
    onclick: () => {
      if (!missionBank) return;
      const m = missionBank.get(activeMissionIdx);
      const outcome = RobotProjects.evaluateMission(m, project.code);
      missionStatusEl.className = "bp-mission-status" + (outcome.pass ? " is-pass" : "");
      missionStatusEl.textContent = outcome.detail;
      if (outcome.pass) {
        ExerciseKit.markSolved(BP_STORAGE, activeMissionIdx);
        missionStepper?.refresh();
      }
      B.status(outcome.detail);
    },
  });

  function renderMissionBar() {
    if (!missionBank) return;
    const m = missionBank.get(activeMissionIdx);
    missionPromptEl.textContent = `Mission ${activeMissionIdx + 1} (${m.category}): ${m.name} — ${m.prompt}`;
    if (!missionStatusEl.textContent) {
      missionStatusEl.textContent = `Hint: ${m.hint}`;
    }
  }

  const missionStepper = missionBank
    ? ExerciseKit.mountStepper(missionStepperHost, {
        total: 50,
        current: 0,
        labelPrefix: "Mission",
        storageKey: BP_STORAGE,
        onSelect: (idx) => {
          activeMissionIdx = idx;
          missionStatusEl.className = "bp-mission-status";
          missionStatusEl.textContent = `Hint: ${missionBank.get(idx).hint}`;
          renderMissionBar();
        },
      })
    : null;

  const missionBar = E("div", { class: "bp-mission-bar", "aria-label": "Graded coding missions" }, [
    E("div", { class: "bp-mission-top" }, [
      missionStepperHost,
      E("div", { class: "bp-mission-actions" }, [loadMissionBtn, checkMissionBtn]),
    ]),
    missionPromptEl,
    missionStatusEl,
  ]);
  renderMissionBar();

  const bpSummary = E("p", { class: "stem-idea-summary" });
  const bpFormula = E("div", { class: "stem-idea-formula" });
  const bpNote = E("p", { class: "stem-idea-note" });
  const bpBody = E("div", { class: "play-bigger-idea-body" }, [bpSummary, bpFormula, bpNote]);
  const bpDetails = E("details", { class: "play-bigger-idea" }, [
    E("summary", { text: "💡 Bigger Idea · Loops, Conditionals & Functions (7–12 / HS)" }),
    bpBody,
  ]);

  if (window.ExplanationKit) {
    ExplanationKit.mount(
      bpDetails,
      {
        summary: {
          paragraphs: [
            "Every block program combines three fundamental building blocks: Sequence (step after step), Selection (If/Else sensor checks), and Iteration (For/While loops that repeat without copying blocks).",
            "Packaging repeated steps into a named Function (fn_step) lets a tiny program solve mazes of any size—one of the biggest ideas in computer science!",
          ],
          formula: "Program = Sequence + Selection (if/else) + Iteration (for/while) + Abstraction (fn)",
          note: "Check sensors before moving: Path ahead is clear prevents wall bumps across unknown maps.",
        },
        comic: {
          pages: [
            {
              title: "Page 1 · Loops & Sensor Branches",
              panels: [
                {
                  title: "While + If/Else Maze Runner",
                  caption: "One 4-block loop adapts to any hallway length without hardcoding step counts!",
                  svgHtml: `<svg viewBox="0 0 280 150" role="img" aria-label="While loop and if-else sensor flowchart" xmlns="http://www.w3.org/2000/svg" style="width:100%;height:auto;display:block">
                    <rect x="4" y="4" width="272" height="142" rx="12" fill="var(--surface,#fff)" stroke="var(--line-strong,#bfb39d)" stroke-width="1.5"/>
                    <text x="14" y="21" font-size="11" font-weight="800" fill="var(--ink,#19221f)">Control Flow: While + If / Else</text>
                    <rect x="76" y="30" width="128" height="24" rx="8" fill="var(--violet-soft,#ede6fe)" stroke="var(--violet,#6d28d9)"/>
                    <text x="140" y="46" text-anchor="middle" font-size="10" font-weight="800" fill="var(--violet,#6d28d9)">while (!atGoal)</text>
                    <line x1="140" y1="54" x2="140" y2="66" stroke="var(--ink,#19221f)" stroke-width="2"/>
                    <polygon points="140,66 188,84 140,102 92,84" fill="var(--yellow-soft,#fdecc8)" stroke="var(--yellow,#e5a018)" stroke-width="1.5"/>
                    <text x="140" y="87" text-anchor="middle" font-size="9.5" font-weight="800" fill="var(--cat-words-ink,#662d04)">clear?</text>
                    <line x1="92" y1="84" x2="54" y2="84" stroke="var(--success,#15803d)" stroke-width="2"/>
                    <rect x="14" y="106" width="84" height="26" rx="7" fill="var(--sky-soft,#d9effd)" stroke="var(--sky,#0284c7)"/>
                    <text x="56" y="123" text-anchor="middle" font-size="9.5" font-weight="800" fill="var(--cat-numbers-ink,#0b4166)">True → Move</text>
                    <line x1="188" y1="84" x2="226" y2="84" stroke="var(--coral,#dc5434)" stroke-width="2"/>
                    <rect x="182" y="106" width="84" height="26" rx="7" fill="var(--warn-soft,#ffe4d6)" stroke="var(--coral,#dc5434)"/>
                    <text x="224" y="123" text-anchor="middle" font-size="9.5" font-weight="800" fill="var(--warn-ink,#842b0b)">False → Turn</text>
                  </svg>`,
                },
              ],
            },
            {
              title: "Page 2 · Reusable Functions & Call Stacks",
              panels: [
                {
                  title: "Call One Helper Many Times",
                  caption: "Defining fn_step once keeps Start clean and shrinks bugs to one place.",
                  svgHtml: `<svg viewBox="0 0 280 150" role="img" aria-label="Function abstraction and call reuse" xmlns="http://www.w3.org/2000/svg" style="width:100%;height:auto;display:block">
                    <rect x="4" y="4" width="272" height="142" rx="12" fill="var(--surface,#fff)" stroke="var(--line-strong,#bfb39d)" stroke-width="1.5"/>
                    <text x="14" y="21" font-size="11" font-weight="800" fill="var(--ink,#19221f)">Function Abstraction (fn_step)</text>
                    <rect x="18" y="38" width="106" height="62" rx="9" fill="var(--soft,#dcf2ea)" stroke="var(--accent,#0f6e56)"/>
                    <text x="71" y="56" text-anchor="middle" font-size="10.5" font-weight="800" fill="var(--ink,#19221f)">Start Plan</text>
                    <text x="71" y="74" text-anchor="middle" font-size="9.5" font-weight="700" fill="var(--violet,#6d28d9)">repeat 4:</text>
                    <text x="71" y="89" text-anchor="middle" font-size="9.5" font-weight="800" fill="var(--coral,#dc5434)">call fn_step()</text>
                    <line x1="126" y1="69" x2="152" y2="69" stroke="var(--coral,#dc5434)" stroke-width="2.5"/>
                    <polygon points="156,69 148,64 148,74" fill="var(--coral,#dc5434)"/>
                    <rect x="158" y="38" width="104" height="62" rx="9" fill="var(--warn-soft,#ffe4d6)" stroke="var(--coral,#dc5434)"/>
                    <text x="210" y="56" text-anchor="middle" font-size="10.5" font-weight="800" fill="var(--warn-ink,#842b0b)">🧩 fn_step</text>
                    <text x="210" y="74" text-anchor="middle" font-size="9.5" font-weight="700" fill="var(--ink,#19221f)">if clear → move</text>
                    <text x="210" y="89" text-anchor="middle" font-size="9.5" font-weight="700" fill="var(--ink,#19221f)">else → turn right</text>
                    <text x="140" y="126" text-anchor="middle" font-size="9.5" font-weight="800" fill="var(--muted,#4e5c57)">1 definition · ∞ reusable calls · 500-block safety guard</text>
                  </svg>`,
                },
              ],
            },
          ],
        },
        textbook: {
          sections: [
            {
              heading: "1. Core Intuition",
              body: "A block program is a real Abstract Syntax Tree (AST): sequence nodes execute top-to-bottom, conditional nodes branch on live sensor predicates, and loop nodes repeat until a termination condition holds.",
            },
            {
              heading: "2. State Variables & Termination",
              body: "Always pair a While loop with a state change (such as moving forward or incrementing counter) so the loop makes progress toward termination. RobotEngine enforces a 500-block guard to catch infinite loops safely.",
              formula: "Loop Invariant + Progress Variant ⇒ Guaranteed Termination",
            },
            {
              heading: "3. Multi-Map Generalization",
              body: "Hardcoding 3 moves works on only 1 map; using 'Path ahead is clear' with 'Flag not reached' generalizes across short corridors, long hallways, and multi-corner mazes.",
            },
          ],
        },
      },
      { title: "Block Workshop · Loops, Branching & Functions" },
    );
  }

  const editorPanel = E("section", { class: "panel plan-panel" }, [
    E("div", { class: "section-heading" }, [
      E("h2", { text: "My robot plan" }),
      clearProgram,
    ]),
    missionBar,
    tabs,
    targetCaption,
    palette,
    code,
    E("div", { class: "controls" }, [template]),
    E("div", { class: "controls" }, [
      functionName,
      E("button", { text: "+ Function", onclick: addFunction }),
    ]),
    bpDetails,
    E("details", { class: "program-files" }, [
      E("summary", { text: "Save, share, and start fresh" }),
      E("div", { class: "controls" }, [
        E("button", { text: "↓ Export project", onclick: exportProject }),
        E("button", {
          text: "Restore original map",
          onclick: () => {
            const { start, goal, walls, stars } = initial();
            testMap = null;
            paint.disabled = false;
            Object.assign(project, { start, goal, walls, stars });
            paint.value = "none";
            persist();
            reset();
            B.status("Original map restored.");
          },
        }),
        E("button", {
          text: "Clear this event",
          onclick: () => {
            stop();
            project.code[activeEvent] = [];
            selectEvent(activeEvent);
            persist();
          },
        }),
      ]),
      E("label", { text: "Import a saved project" }),
      projectInput,
    ]),
  ]);
  settings.append(
    functionName.parentElement,
    editorPanel.querySelector(".program-files"),
  );
  const workshopEl = E("div", { class: "workshop" }, [worldPanel, editorPanel]);
  const roboticsPane = E("div", { class: "robotics-pane", hidden: true });
  let currentMode = "workshop";
  let roboticsHandle = null;

  const workshopModeBtn = E("button", {
    type: "button",
    "aria-pressed": "true",
    text: "🤖 Block Workshop",
    onclick: () => switchMode("workshop"),
  });
  const roboticsModeBtn = E("button", {
    type: "button",
    "aria-pressed": "false",
    text: "⚙️ CS & Robotics Lab",
    onclick: () => switchMode("robotics"),
  });
  const modeBar = E("div", { class: "robot-mode-bar", role: "group", "aria-label": "Workspace mode" }, [
    workshopModeBtn,
    roboticsModeBtn,
  ]);

  function switchMode(nextMode) {
    if (nextMode === currentMode && (nextMode === "workshop" || roboticsHandle)) return;
    currentMode = nextMode;
    const isRob = nextMode === "robotics";
    workshopModeBtn.setAttribute("aria-pressed", String(!isRob));
    roboticsModeBtn.setAttribute("aria-pressed", String(isRob));

    if (isRob) {
      stop();
      workshopEl.hidden = true;
      status.hidden = true;
      roboticsPane.hidden = false;
      main.classList.add("is-robotics-mode");
      try {
        const url = new URL(location.href);
        url.searchParams.set("mode", "robotics");
        history.replaceState(history.state, "", url.pathname + url.search + url.hash);
      } catch {}
      if (!roboticsHandle && window.RoboticsLab) {
        roboticsHandle = window.RoboticsLab.mount(roboticsPane);
      }
    } else {
      if (roboticsHandle) {
        roboticsHandle.unmount();
        roboticsHandle = null;
      }
      B.stop();
      roboticsPane.hidden = true;
      main.classList.remove("is-robotics-mode");
      workshopEl.hidden = false;
      status.hidden = false;
      try {
        const url = new URL(location.href);
        url.searchParams.delete("mode");
        url.searchParams.delete("chapter");
        history.replaceState(history.state, "", url.pathname + url.search + url.hash);
      } catch {}
    }
  }

  main.append(modeBar, workshopEl, status, roboticsPane);
  const projectTests = RobotProjects.open(
    E,
    () => project.code,
    (map) => {
      testMap = map;
      paint.value = "none";
      paint.disabled = !!map;
      reset();
      if (map) B.status("Test map ready. Run your plan to see each step.");
    },
    () => Boolean(testMap),
  );
  function persist() {
    B.save("robotProject", project);
  }
  let blocksExecuted = 0;
  function draw() {
    const { robot, direction, stars, vars, steps } = simulation;
    const world = currentWorld();
    score.textContent = "⭐ " + vars.score + " · Counter " + vars.counter;
    position.textContent = "Steps " + steps + " · Blocks " + blocksExecuted;
    grid.replaceChildren(
      ...Array.from({ length: 64 }, (_, i) => {
        const wall = world.walls.includes(i),
          isRobot = robot === i;
        const cell = E(
          "button",
          {
            class:
              "world-cell" + (wall ? " wall" : "") + (isRobot ? " robot" : ""),
            "aria-label":
              "Row " +
              (Math.floor(i / 8) + 1) +
              ", column " +
              ((i % 8) + 1) +
              ": " +
              (isRobot
                ? "robot"
                : wall
                  ? "wall"
                  : stars.has(i)
                    ? "star"
                    : i === world.goal
                      ? "goal"
                      : "empty"),
            onclick: () => interactCell(i),
          },
          [
            E("span", {
              text: isRobot
                ? "🤖"
                : wall
                  ? "🧱"
                  : stars.has(i)
                    ? "⭐"
                    : i === world.goal
                      ? "🏁"
                      : " ",
            }),
          ],
        );
        if (isRobot)
          cell.append(
            E("small", { class: "direction", text: arrows[direction] }),
          );
        return cell;
      }),
    );
  }
  function interactCell(i) {
    const { robot } = simulation;
    if (paint.value !== "none") {
      paintCell(i);
      return;
    }
    if (running) return;
    if (i === robot) {
      runEvent("start", true);
      return;
    }
    const dx = (i % 8) - (robot % 8),
      dy = (i >> 3) - (robot >> 3);
    if (Math.abs(dx) + Math.abs(dy) !== 1) return;
    runEvent(
      dx === 1 ? "right" : dx === -1 ? "left" : dy === 1 ? "down" : "up",
    );
  }
  function paintCell(i) {
    if (running || testMap || paint.value === "none") return;
    project.walls = project.walls.filter((n) => n !== i);
    project.stars = project.stars.filter((n) => n !== i);
    if (paint.value === "wall" && i !== project.start && i !== project.goal)
      project.walls.push(i);
    if (paint.value === "star") project.stars.push(i);
    if (paint.value === "goal") project.goal = i;
    if (paint.value === "start") project.start = i;
    persist();
    reset();
  }
  function stop() {
    runId++;
    running = false;
    executing = null;
    runButton.disabled = false;
    renderCode();
    B.stop();
    B.status("Robot stopped.");
  }
  function reset() {
    stop();
    blocksExecuted = 0;
    simulation = RobotEngine.stateFor(currentWorld());
    bubble.textContent = "Ready for an adventure!";
    draw();
  }
  const categories = {
    move: ["motion", "Motion"],
    right: ["motion", "Motion"],
    left: ["motion", "Motion"],
    north: ["motion", "Motion"],
    south: ["motion", "Motion"],
    west: ["motion", "Motion"],
    east: ["motion", "Motion"],
    say: ["looks", "Looks"],
    wait: ["looks", "Time"],
    sound: ["looks", "Sound"],
    repeat: ["control", "Loop"],
    while: ["control", "Loop"],
    if: ["control", "Logic"],
    set: ["data", "Var"],
    change: ["data", "Var"],
    call: ["fn", "Func"],
  };
  const types = {
    move: ["👣", "Move forward"],
    right: ["↪", "Turn right"],
    left: ["↩", "Turn left"],
    north: ["⬆", "Move up"],
    south: ["⬇", "Move down"],
    west: ["⬅", "Move left"],
    east: ["➡", "Move right"],
    say: ["💬", "Say"],
    wait: ["⏳", "Wait"],
    sound: ["🔔", "Sound"],
    repeat: ["🔁", "For loop"],
    while: ["🔄", "While loop"],
    if: ["🔀", "If / else"],
    set: ["📦", "Set variable"],
    change: ["➕", "Change variable"],
    call: ["🧩", "Call function"],
  };
  const conditions = {
    clear: "Path ahead is clear",
    blocked: "Wall ahead",
    star: "Standing on a star",
    goal: "At the flag",
    untilGoal: "Flag not reached",
    score: "Score ≥ number",
    counter: "Counter < number",
    coin: "Coin flip",
    always: "Always true",
  };
  const flow = ["repeat", "while", "if"];
  for (const [type, [icon, label]] of Object.entries(types)) {
    const [catKey] = categories[type] || ["motion", "Motion"];
    palette.append(
      E(
        "button",
        {
          "data-cat": catKey,
          onclick: () => {
            if (countBlocks() >= 400) {
              B.status(
                "This project has 400 blocks. Remove some before adding more.",
              );
              return;
            }
            stop();
            const block = {
              type,
              value: type === "say" ? "Hello!" : type === "wait" ? 1 : 3,
              condition: "clear",
              variable: "counter",
              fn:
                Object.keys(project.code).find((k) => k.startsWith("fn_")) ||
                "",
              children: [],
              otherwise: [],
            };
            target.push(block);
            persist();
            renderCode();
          },
        },
        [E("span", { text: icon }), document.createTextNode(label)],
      ),
    );
  }
  function countBlocks() {
    let n = 0;
    function count(arr) {
      for (const b of arr) {
        n++;
        count(b.children || []);
        count(b.otherwise || []);
      }
    }
    Object.values(project.code).forEach(count);
    return n;
  }
  function eventName(key) {
    return events[key] || "🧩 " + key.slice(3).replaceAll("_", " ");
  }
  function selectEvent(key) {
    activeEvent = key;
    target = project.code[key];
    targetLabel = eventName(key);
    renderTabs();
    renderCode();
  }
  function renderTabs() {
    tabs.replaceChildren(
      ...Object.keys(project.code).map((key) =>
        E("button", {
          "aria-pressed": key === activeEvent,
          text: eventName(key),
          onclick: () => selectEvent(key),
        }),
      ),
    );
  }
  function inputValue(block, key, attrs) {
    const input = E("input", { ...attrs, value: block[key] ?? "" });
    input.onchange = () => {
      block[key] =
        attrs.type === "number"
          ? Math.max(-100, Math.min(100, Number(input.value) || 0))
          : input.value;
      persist();
    };
    return input;
  }
  function selectValue(block, key, options) {
    const select = E("select", { "aria-label": key });
    for (const [value, text] of Object.entries(options))
      select.append(E("option", { value, text }));
    select.value = block[key] || Object.keys(options)[0];
    select.onchange = () => {
      block[key] = select.value;
      persist();
    };
    return select;
  }
  function insertion(list, label) {
    return E("button", {
      class: "insert-button" + (target === list ? " selected" : ""),
      text: (target === list ? "✓ " : "+ ") + "Add to " + label,
      onclick: () => {
        target = list;
        targetLabel = label;
        renderCode();
      },
    });
  }
  function renderCode() {
    targetCaption.textContent = "Adding blocks to: " + targetLabel;
    function tree(list, label, depth = 0) {
      const box = E("div");
      if (depth > 12) return box;
      box.append(insertion(list, label));
      if (!list.length)
        box.append(
          E("p", { class: "code-empty", text: "Tap a block above to begin." }),
        );
      list.forEach((block, index) => {
        const name = types[block.type] || ["❓", block.type];
        const [catKey, catLabel] = categories[block.type] || ["motion", "Block"];
        const node = E("div", {
          "data-cat": catKey,
          class:
            "code-block" +
            (flow.includes(block.type) ? " flow" : "") +
            (executing === block ? " executing" : ""),
        });
        const row = E("div", { class: "block-row" }, [
          E("span", { class: "block-cat-badge", text: catLabel }),
          E("span", { class: "block-name", text: name.join(" ") }),
        ]);
        if (block.type === "repeat")
          row.append(
            inputValue(block, "value", {
              type: "number",
              min: 0,
              max: 100,
              "aria-label": "Repeat count",
            }),
          );
        if (["while", "if"].includes(block.type))
          row.append(
            selectValue(block, "condition", conditions),
            inputValue(block, "value", {
              type: "number",
              min: -100,
              max: 100,
              "aria-label": "Condition number",
            }),
          );
        if (block.type === "say")
          row.append(
            inputValue(block, "value", {
              type: "text",
              maxlength: 100,
              "aria-label": "Robot speech",
            }),
          );
        if (block.type === "wait")
          row.append(
            inputValue(block, "value", {
              type: "number",
              min: 0,
              max: 3,
              step: ".1",
              "aria-label": "Wait seconds",
            }),
          );
        if (["set", "change"].includes(block.type))
          row.append(
            selectValue(block, "variable", {
              score: "Score",
              counter: "Counter",
            }),
            inputValue(block, "value", {
              type: "number",
              min: -100,
              max: 100,
              "aria-label": "Variable value",
            }),
          );
        if (block.type === "call")
          row.append(
            selectValue(
              block,
              "fn",
              Object.fromEntries(
                Object.keys(project.code)
                  .filter((k) => k.startsWith("fn_"))
                  .map((k) => [k, eventName(k)]),
              ),
            ),
          );
        for (const [icon, delta, label] of [
          ["↑", -1, "Move block up"],
          ["↓", 1, "Move block down"],
        ])
          row.append(
            E("button", {
              "aria-label": label,
              text: icon,
              onclick: () => {
                if (index + delta < 0 || index + delta >= list.length) return;
                stop();
                [list[index], list[index + delta]] = [
                  list[index + delta],
                  list[index],
                ];
                persist();
                renderCode();
              },
            }),
          );
        row.append(
          E("button", {
            "aria-label": "Remove block",
            text: "×",
            onclick: () => {
              stop();
              list.splice(index, 1);
              target = project.code[activeEvent];
              targetLabel = eventName(activeEvent);
              persist();
              renderCode();
            },
          }),
        );
        node.append(row);
        if (flow.includes(block.type)) {
          block.children ||= [];
          node.append(
            E("div", { class: "nested-blocks" }, [
              tree(block.children, name[1] + " inside", depth + 1),
            ]),
          );
          if (block.type === "if") {
            block.otherwise ||= [];
            node.append(
              E("div", { class: "nested-blocks" }, [
                tree(block.otherwise, "Else", depth + 1),
              ]),
            );
          }
        }
        box.append(node);
      });
      return box;
    }
    code.replaceChildren(
      tree(project.code[activeEvent], eventName(activeEvent)),
    );
  }
  const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  async function runEvent(event, fresh = false) {
    if (running) return;
    if (fresh) reset();
    running = true;
    runButton.disabled = true;
    const id = ++runId;
    const random = testMap ? RobotEngine.repeatableRandom() : Math.random;
    try {
      for (const action of RobotEngine.run(
        currentWorld(),
        simulation,
        event,
        random,
      )) {
        switch (action.kind) {
          case "block":
            blocksExecuted++;
            executing = action.block;
            renderCode();
            draw();
            await sleep(Number(speed.value));
            break;
          case "wait":
            await sleep(action.duration);
            break;
          case "say":
            bubble.textContent = action.text;
            if (/\p{Script=Han}/u.test(action.text)) B.speakChinese(action.text);
            else B.speak(action.text, B.speechMode() === "fr" ? "fr-CA" : "en-CA");
            break;
          case "sound":
            B.speak("Ding!", "en-CA");
            break;
          case "notice":
            bubble.textContent = action.text;
            break;
          case "frame":
            draw();
            break;
        }
        if (id !== runId) return;
      }
      B.status("Plan finished. Try your next adventure!");
    } catch (error) {
      if (id === runId) B.status(error.message);
    } finally {
      if (id === runId) {
        running = false;
        executing = null;
        runButton.disabled = false;
        renderCode();
      }
    }
  }
  function addFunction() {
    const name = functionName.value.trim().replace(/\s+/g, "_");
    if (!/^[a-zA-Z0-9_]{1,30}$/.test(name)) {
      B.status(
        "Use a short function name with letters, numbers, or underscores.",
      );
      return;
    }
    const key = "fn_" + name;
    if (project.code[key]) {
      B.status("That function already exists.");
      return;
    }
    stop();
    project.code[key] = [];
    selectEvent(key);
    functionName.value = "";
    persist();
  }
  function exportProject() {
    const url = URL.createObjectURL(
      new Blob([JSON.stringify(project, null, 2)], {
        type: "application/json",
      }),
    );
    const a = E("a", { href: url, download: "my-robot-project.json" });
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  projectInput.onchange = async () => {
    const file = projectInput.files[0];
    if (!file) return;
    try {
      if (file.size > 250000) throw Error();
      const data = JSON.parse(await file.text());
      if (!valid(data)) throw Error();
      stop();
      project = data;
      testMap = null;
      paint.disabled = false;
      selectEvent("start");
      persist();
      reset();
      B.status("Your robot project is ready!");
    } catch {
      B.status(
        "That is not a valid robot project file. Your current project is safe.",
      );
    }
    projectInput.value = "";
  };
  const block = (type, extra = {}) => ({ type, ...extra });
  template.onchange = () => {
    if (template.value === "none") return;
    testMap = null;
    paint.disabled = false;
    stop();
    project = initial();
    if (template.value === "dance") {
      project.code.fn_dance = [
        block("right"),
        block("say", { value: "Wiggle!" }),
        block("left"),
      ];
      project.code.start = [
        block("repeat", {
          value: 3,
          children: [block("call", { fn: "fn_dance" }), block("right")],
        }),
        block("say", { value: "Ta da!" }),
      ];
    }
    if (template.value === "maze")
      project.code.start = [
        block("say", {
          value: "Use the arrows to collect stars and reach the flag!",
        }),
      ];
    if (template.value === "count")
      project.code.start = [
        block("set", { variable: "counter", value: 0 }),
        block("while", {
          condition: "counter",
          value: 4,
          children: [
            block("move"),
            block("change", { variable: "counter", value: 1 }),
          ],
        }),
        block("say", { value: "Four steps!" }),
      ];
    if (template.value === "choose")
      project.code.start = [
        block("repeat", {
          value: 7,
          children: [
            block("if", {
              condition: "clear",
              children: [block("move")],
              otherwise: [block("right")],
            }),
          ],
        }),
      ];
      if (template.value === "square") {
        project = initial();
        project.walls = [];
        project.start = 42;
        project.goal = 42;
        project.stars = [45, 21, 18];
        project.code.start = [
          block("repeat", {
            value: 4,
            children: [
              block("repeat", { value: 3, children: [block("move")] }),
              block("left"),
            ],
          }),
          block("say", { value: "Square complete!" }),
        ];
      }
      if (template.value.startsWith("challenge")) {
      project = initial();
      project.walls = [];
      project.code.start = [];
      if (template.value === "challengeSteps") {
        project.start = 56;
        project.goal = 59;
        project.stars = [57, 58, 59];
      }
      if (template.value === "challengeTurn") {
        project.start = 56;
        project.goal = 42;
        project.walls = [59];
        project.stars = [57, 58, 50, 42];
      }
      if (template.value === "challengeLoop") {
        project.start = 56;
        project.goal = 60;
        project.stars = [57, 58, 59, 60];
      }
    }
    if (template.value === "wall-follower") {
      project.start = 17;
      project.goal = 26;
      project.walls = [9, 10, 11, 12, 13, 14, 22, 30, 38, 46, 53, 52, 51, 50, 49, 41, 33, 25, 16];
      project.stars = [19, 21, 37, 45, 43, 26];
      project.code.fn_step = [
        block("if", {
          condition: "clear",
          children: [block("move")],
          otherwise: [block("right")],
        }),
      ];
      project.code.start = [
        block("while", {
          condition: "untilGoal",
          children: [block("call", { fn: "fn_step" })],
        }),
        block("say", { value: "Maze solved!" }),
      ];
    }
    if (template.value === "beacon-sweep") {
      project.start = 56;
      project.goal = 39;
      project.walls = [48, 49, 50, 51, 52, 53];
      project.stars = [57, 59, 61, 39];
      project.code.start = [
        block("repeat", {
          value: 7,
          children: [block("move")],
        }),
        block("left"),
        block("repeat", {
          value: 3,
          children: [block("move")],
        }),
        block("say", { value: "Beacon swept!" }),
      ];
    }
    template.value = "none";
    selectEvent("start");
    persist();
    reset();
  };
  document.addEventListener("keydown", (event) => {
    if (
      currentMode !== "workshop" ||
      event.target.matches("input,select,textarea") ||
      event.ctrlKey ||
      event.metaKey ||
      event.altKey
    )
      return;
    const key = {
      ArrowUp: "up",
      ArrowDown: "down",
      ArrowLeft: "left",
      ArrowRight: "right",
    }[event.key];
    if (key) {
      event.preventDefault();
      if (!event.repeat) runEvent(key);
    }
  });
  window.addEventListener("pagehide", () => {
    runId++;
    if (roboticsHandle) {
      roboticsHandle.unmount();
      roboticsHandle = null;
    }
  });
  selectEvent("start");
  draw();
  B.status("Your project saves automatically on this device.");
  const initParams = new URLSearchParams(location.search);
  if (
    String(initParams.get("mode") || "").toLowerCase() === "robotics" ||
    initParams.has("chapter")
  ) {
    switchMode("robotics");
  }
})();
