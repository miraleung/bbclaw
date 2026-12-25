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
    help: "Play together: tap a block to add it to the selected event. For loops repeat a number of times. While loops repeat while their condition is true. If/else chooses a path. Tap Add inside or Else to choose where new blocks go. Variables store numbers. Functions collect reusable blocks; create one below the editor. Run starts your plan. Arrow buttons or arrow keys run their matching events to make games. Stars add to score; reaching the flag wins. Paint walls, stars, and the goal to design your own game. Projects save in this browser and can be exported/imported. Runs stop after 500 blocks to catch endless loops. The three challenge worlds begin with an empty Start plan: reach the flag using movement, then try a turn or a loop. Arrow controls still work for exploring. No hidden shortcuts.",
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
    budget = 0,
    executing = null;
  let robot = project.start,
    direction = 0,
    stars = new Set(project.stars),
    vars = { score: 0, counter: 0 },
    steps = 0;
  const directions = [1, 8, -1, -8],
    arrows = ["→", "↓", "←", "↑"];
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
    E("div", { class: "controls center" }, [
      runButton,
      stopButton,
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
    challengeSteps: "🌱 Challenge · three steps",
    challengeTurn: "🌻 Challenge · turn a corner",
    challengeLoop: "🌟 Challenge · collect four stars",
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
  const editorPanel = E("section", { class: "panel plan-panel" }, [
    E("div", { class: "section-heading" }, [
      E("h2", { text: "My robot plan" }),
      clearProgram,
    ]),
    tabs,
    code,
    E("div", { class: "controls" }, [template]),
    E("div", { class: "controls" }, [
      functionName,
      E("button", { text: "+ Function", onclick: addFunction }),
    ]),
    E("details", { class: "program-files" }, [
      E("summary", { text: "Save, share, and start fresh" }),
      E("div", { class: "controls" }, [
        E("button", { text: "↓ Export project", onclick: exportProject }),
        E("button", {
          text: "Restore original map",
          onclick: () => {
            const { start, goal, walls, stars } = initial();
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
  worldPanel.append(targetCaption, palette);
  settings.append(
    functionName.parentElement,
    editorPanel.querySelector(".program-files"),
  );
  main.append(
    E("div", { class: "workshop" }, [worldPanel, editorPanel]),
    status,
  );
  function persist() {
    B.save("robotProject", project);
  }
  function ahead() {
    const next = robot + directions[direction];
    if (next < 0 || next >= 64) return -1;
    if (
      (direction === 0 && robot % 8 === 7) ||
      (direction === 2 && robot % 8 === 0)
    )
      return -1;
    return project.walls.includes(next) ? -1 : next;
  }
  function draw() {
    score.textContent = "⭐ " + vars.score + " · Counter " + vars.counter;
    position.textContent = "Steps " + steps;
    grid.replaceChildren(
      ...Array.from({ length: 64 }, (_, i) => {
        const wall = project.walls.includes(i),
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
                    : i === project.goal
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
                    : i === project.goal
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
    if (running || paint.value === "none") return;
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
    robot = project.start;
    direction = 0;
    vars = { score: 0, counter: 0 };
    stars = new Set(project.stars);
    steps = 0;
    bubble.textContent = "Ready for an adventure!";
    draw();
  }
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
    score: "Score ≥ number",
    counter: "Counter < number",
    coin: "Coin flip",
    always: "Always true",
  };
  const flow = ["repeat", "while", "if"];
  for (const [type, [icon, label]] of Object.entries(types))
    palette.append(
      E(
        "button",
        {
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
        const node = E("div", {
          class:
            "code-block" +
            (flow.includes(block.type) ? " flow" : "") +
            (executing === block ? " executing" : ""),
        });
        const row = E("div", { class: "block-row" }, [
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
  function condition(block) {
    switch (block.condition) {
      case "clear":
        return ahead() !== -1;
      case "blocked":
        return ahead() === -1;
      case "star":
        return project.stars.includes(robot);
      case "goal":
        return robot === project.goal;
      case "score":
        return vars.score >= Number(block.value);
      case "counter":
        return vars.counter < Number(block.value);
      case "coin":
        return Math.random() < 0.5;
      case "always":
        return true;
      default:
        return false;
    }
  }
  const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  async function execute(list, id, depth = 0) {
    if (depth > 24)
      throw Error("Too many nested function calls. Try a smaller plan.");
    for (const block of list) {
      if (id !== runId) throw Error("stopped");
      if (++budget > 500)
        throw Error(
          "We reached 500 blocks. Check for a loop that never finishes.",
        );
      executing = block;
      renderCode();
      await sleep(Number(speed.value));
      if (id !== runId) throw Error("stopped");
      if (block.type === "repeat") {
        for (
          let i = 0;
          i < Math.max(0, Math.min(100, Number(block.value) || 0));
          i++
        )
          await execute(block.children || [], id, depth + 1);
      } else if (block.type === "while") {
        let turns = 0;
        while (condition(block)) {
          if (++turns > 100)
            throw Error(
              "This while loop repeated 100 times. Check its condition.",
            );
          await execute(block.children || [], id, depth + 1);
          if (id !== runId) throw Error("stopped");
        }
      } else if (block.type === "if")
        await execute(
          condition(block) ? block.children || [] : block.otherwise || [],
          id,
          depth + 1,
        );
      else if (block.type === "call") {
        if (!block.fn?.startsWith("fn_") || !project.code[block.fn])
          throw Error("Add a function and choose it in the Call block.");
        await execute(project.code[block.fn], id, depth + 1);
      } else if (block.type === "set" || block.type === "change") {
        const key = block.variable === "score" ? "score" : "counter";
        vars[key] = Math.max(
          -999,
          Math.min(
            999,
            (block.type === "change" ? vars[key] : 0) +
              (Number(block.value) || 0),
          ),
        );
      } else if (block.type === "say") {
        bubble.textContent = String(block.value);
        B.speak(String(block.value), "en-CA");
      } else if (block.type === "wait")
        await sleep(Math.max(0, Math.min(3, Number(block.value) || 0)) * 1000);
      else if (block.type === "sound") B.speak("Ding!", "en-CA");
      else if (["right", "left"].includes(block.type))
        direction = (direction + (block.type === "right" ? 1 : 3)) % 4;
      else if (
        ["move", "north", "south", "west", "east"].includes(block.type)
      ) {
        const absolute = { east: 0, south: 1, west: 2, north: 3 };
        if (block.type in absolute) direction = absolute[block.type];
        const next = ahead();
        if (next === -1) {
          bubble.textContent = "Oops, a wall! Try another way.";
          await execute(project.code.bump, id, depth + 1);
        } else {
          robot = next;
          steps++;
          if (stars.has(robot)) {
            stars.delete(robot);
            vars.score++;
            bubble.textContent = "A star! Well done!";
            await execute(project.code.star, id, depth + 1);
          }
          if (robot === project.goal)
            bubble.textContent = "🏁 You made it! Your robot reached the flag!";
        }
      }
      draw();
    }
  }
  async function runEvent(event, fresh = false) {
    if (running) return;
    if (fresh) reset();
    running = true;
    runButton.disabled = true;
    const id = ++runId;
    budget = 0;
    try {
      await execute(project.code[event] || [], id);
      if (id === runId) B.status("Plan finished. Try your next adventure!");
    } catch (error) {
      if (error.message !== "stopped") B.status(error.message);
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
    template.value = "none";
    selectEvent("start");
    persist();
    reset();
  };
  document.addEventListener("keydown", (event) => {
    if (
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
  });
  selectEvent("start");
  draw();
  B.status("Your project saves automatically on this device.");
})();
