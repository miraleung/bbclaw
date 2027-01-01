// Graded 50-mission challenge bank and multi-map project tests for Block Workshop.
window.RobotProjects = (() => {
  function corridor(label, path, stars = []) {
    const route = new Set(path);
    return {
      label,
      start: path[0],
      goal: path.at(-1),
      stars,
      walls: Array.from({ length: 64 }, (_, i) => i).filter(
        (i) => !route.has(i),
      ),
    };
  }

  const turnMaps = [
    corridor("Two corners", [9, 10, 11, 19, 27, 26, 25], [11, 27]),
    corridor("Turn first", [17, 25, 33, 32], [25]),
    corridor(
      "Turn twice, then continue",
      [10, 11, 12, 13, 21, 29, 37, 36, 35],
      [12, 29, 35],
    ),
  ];

  const projects = [
    {
      name: "One loop for every hallway",
      prompt:
        "Reach the flag without hitting a wall. Run the same plan on three hallway lengths.",
      maps: [
        corridor("Short hallway", [16, 17, 18]),
        corridor("Long hallway", [40, 41, 42, 43, 44, 45]),
        corridor("Already at the flag", [31]),
      ],
      walkthrough:
        "Add a While loop. Choose Flag not reached. Put Move forward inside. Check the map where the robot starts at the flag. The loop body should run zero times.",
    },
    {
      name: "Follow a turning path",
      prompt:
        "A list of fixed moves works on one map. Use the wall sensor to make one plan work on all three.",
      maps: turnMaps,
      walkthrough:
        "While the flag has not been reached, use If / else with Path ahead is clear. Move forward inside If. Put Turn right inside Else. The turn does not count as a collision.",
    },
    {
      name: "Collect every star with one reusable step",
      prompt:
        "Reach each flag, collect every star, and call one reusable function more than once.",
      maps: turnMaps,
      stars: true,
      reuse: true,
      walkthrough:
        "Create a function for one step. If the path ahead is clear, move forward. Otherwise turn right. From Start, keep calling the function in a While loop until the flag is reached.",
    },
  ];

  // -------------------------------------------------------------------------
  // 50 Graded Block-Coding Missions (ExerciseKit 1..50)
  // Mission #1 preserves the exact default initial() world!
  // -------------------------------------------------------------------------
  const MISSION_SPECS = [
    {
      name: "Starter Meadow (Default Map)",
      category: "Sandbox",
      prompt: "Guide your robot from row 8 to the flag at row 1, collecting stars along the way.",
      hint: "Use arrows or build a Start plan with Move forward & Turn left.",
      map: { start: 56, goal: 7, walls: [11, 19, 27, 35], stars: [5, 22, 41] },
      requireStars: false,
    },
    {
      name: "Two-Step Hop",
      category: "Motion",
      prompt: "Move 2 squares east to collect the star and reach the flag.",
      hint: "Add two Move forward blocks to Start.",
      map: corridor("Two-Step Hop", [24, 25, 26], [25]),
      requireStars: true,
    },
    {
      name: "Hallway Sprint (4 steps)",
      category: "Motion",
      prompt: "Walk straight across 4 squares to grab both stars and reach the flag.",
      hint: "Try four Move forward blocks—or a For loop with 4!",
      map: corridor("Hallway Sprint", [32, 33, 34, 35, 36], [33, 35]),
      requireStars: true,
    },
    {
      name: "Right-Turn Corner",
      category: "Motion",
      prompt: "Go 2 steps forward, turn right, then go 2 steps down to the flag.",
      hint: "Move forward ×2, Turn right, Move forward ×2.",
      map: corridor("Right-Turn Corner", [17, 18, 19, 27, 35], [19, 27]),
      requireStars: true,
    },
    {
      name: "Left-Turn Shortcut",
      category: "Motion",
      prompt: "Head east 3 steps, turn left, and climb 2 steps north to the flag.",
      hint: "Move forward ×3, Turn left, Move forward ×2.",
      map: corridor("Left-Turn Shortcut", [41, 42, 43, 44, 36, 28], [43, 36]),
      requireStars: true,
    },
    {
      name: "Zigzag Bridge",
      category: "Motion",
      prompt: "Cross the zigzag bridge without bumping any walls.",
      hint: "Alternate Move forward with Turn left / Turn right.",
      map: corridor("Zigzag Bridge", [40, 41, 33, 34, 26, 27], [33, 34, 26]),
      requireStars: true,
    },
    {
      name: "U-Turn Canyon",
      category: "Motion",
      prompt: "Follow the U-shaped canyon around the barrier to collect all stars.",
      hint: "Walk east, turn right twice around the bend, and head back west.",
      map: corridor("U-Turn Canyon", [17, 18, 19, 27, 35, 34, 33], [19, 27, 34]),
      requireStars: true,
    },
    {
      name: "Long Avenue (6 steps)",
      category: "Loop",
      prompt: "Reach the far end of row 6 in 6 clean moves.",
      hint: "Use a For loop (6) with Move forward inside.",
      map: corridor("Long Avenue", [40, 41, 42, 43, 44, 45, 46], [42, 44, 46]),
      requireStars: true,
    },
    {
      name: "Staircase Climb",
      category: "Loop",
      prompt: "Climb 3 identical right-up steps to the rooftop flag.",
      hint: "Repeat 3×: Move forward, Turn left, Move forward, Turn right.",
      map: corridor("Staircase Climb", [48, 49, 41, 42, 34, 35, 27], [41, 34, 27]),
      requireStars: true,
    },
    {
      name: "Greeting Beacon",
      category: "Looks",
      prompt: "Say hello at the start and reach the flag safely.",
      hint: "Add a Say block, then Move forward ×3.",
      map: corridor("Greeting Beacon", [25, 26, 27, 28], [27]),
      requireStars: true,
    },
  ];

  function createMissionBank(ExerciseKitRef) {
    return ExerciseKitRef.createBank({
      seed: "robot-workshop-missions-v1",
      count: 50,
      makeExercise: (idx, rng, tier) => {
        if (idx < MISSION_SPECS.length) {
          const spec = MISSION_SPECS[idx];
          return {
            key: `bp-m-${idx}`,
            index: idx,
            tier,
            ...spec,
          };
        }

        // Generate 40 distinct deterministic grid puzzles for indices 10..49
        if (idx < 25) {
          // Foundation / Early Explorer: L-shapes, S-bends, and Staircase runs
          const startRow = rng.int(1, 6);
          const startCol = rng.int(0, 2);
          const runEast = rng.int(2, 5);
          const turnDir = startRow >= 4 ? -1 : 1; // up or down
          const runVert = rng.int(2, 4);
          const path = [];
          for (let c = 0; c <= runEast; c++) {
            path.push(startRow * 8 + startCol + c);
          }
          const cornerCol = startCol + runEast;
          for (let r = 1; r <= runVert; r++) {
            const rr = Math.max(0, Math.min(7, startRow + r * turnDir));
            const cell = rr * 8 + cornerCol;
            if (!path.includes(cell)) path.push(cell);
          }
          const stars = path.filter((_, i) => i > 0 && i % 2 === 1);
          return {
            key: `bp-l-${idx}-${path.join("-")}`,
            index: idx,
            tier,
            name: `Pathfinder #${idx + 1}`,
            category: idx < 15 ? "Motion" : "Loop",
            prompt: `Navigate ${path.length - 1} steps around the bend and collect all ${stars.length} stars.`,
            hint: "Use For loops for straight runs and Turn left/right at the corner.",
            map: corridor(`Pathfinder #${idx + 1}`, path, stars),
            requireStars: true,
          };
        }

        if (idx < 38) {
          // Explorer: Sensor-guided turning paths (While Flag not reached + If clear)
          const r0 = rng.int(1, 2);
          const c0 = rng.int(1, 2);
          const w = rng.int(3, 4);
          const h = rng.int(2, 4);
          const path = [];
          for (let c = 0; c <= w; c++) path.push(r0 * 8 + c0 + c);
          for (let r = 1; r <= h; r++) path.push((r0 + r) * 8 + (c0 + w));
          for (let c = 1; c <= w - 1; c++) path.push((r0 + h) * 8 + (c0 + w - c));
          const stars = [path[2], path[Math.floor(path.length / 2)], path.at(-2)].filter(
            (v, i, a) => v !== undefined && a.indexOf(v) === i,
          );
          return {
            key: `bp-sensor-${idx}-${path.join("-")}`,
            index: idx,
            tier,
            name: `Sensor Maze #${idx + 1}`,
            category: "Control",
            prompt: "Use While (Flag not reached) + If/Else (Path clear) to steer cleanly without bumping.",
            hint: "Inside While: If Path clear → Move forward, Else → Turn right.",
            map: corridor(`Sensor Maze #${idx + 1}`, path, stars),
            requireStars: true,
          };
        }

        // Mastery 38..49: Multi-turn Function & Open-Room Obstacle Sweeps
        const walls = [];
        const baseWallRow = rng.int(2, 5);
        for (let c = 1; c <= 5; c++) {
          if (c !== rng.int(2, 4)) walls.push(baseWallRow * 8 + c);
        }
        const extraWall = ((baseWallRow + 1) % 6 + 1) * 8 + rng.int(2, 5);
        if (!walls.includes(extraWall)) walls.push(extraWall);
        const start = 56;
        const goal = rng.int(4, 7);
        const candStars = [49, 43, 29, 14, 6].filter((s) => !walls.includes(s) && s !== start && s !== goal);
        const stars = candStars.slice(0, 3);
        const reuseFn = idx % 2 === 1;
        return {
          key: `bp-master-${idx}-${goal}-${walls.join("-")}`,
          index: idx,
          tier,
          name: reuseFn ? `Function Sweep #${idx + 1}` : `Open Arena #${idx + 1}`,
          category: reuseFn ? "Function" : "Control",
          prompt: reuseFn
            ? "Reach the flag, collect every star, and call a reusable function at least twice."
            : "Route around the arena barriers to gather every star and reach the flag with 0 bumps.",
          hint: reuseFn
            ? "Create a helper function (e.g. fn_step) and call it inside a Repeat/While loop."
            : "Combine absolute moves or wall sensors + variables to avoid barriers.",
          map: { label: `Mission #${idx + 1}`, start, goal, walls, stars },
          requireStars: true,
          requireReuse: reuseFn,
        };
      },
    });
  }

  function evaluateMission(mission, code) {
    const world = { ...mission.map, code };
    const res = RobotEngine.summarize(world, "start");
    if (res.error) return { pass: false, detail: res.error, res };
    if (!res.reachedGoal) return { pass: false, detail: `Stopped after ${res.steps} steps before the flag.`, res };
    if (res.bumps > 0) return { pass: false, detail: `Bumped a wall ${res.bumps}× — steer cleanly!`, res };
    if (mission.requireStars && res.starsLeft > 0) {
      return { pass: false, detail: `${res.starsLeft} star(s) still uncollected.`, res };
    }
    if (mission.requireReuse && !Object.values(res.routineCalls).some((c) => c >= 2)) {
      return { pass: false, detail: "Call a reusable function at least 2×.", res };
    }
    return {
      pass: true,
      detail: `★ Passed! ${res.steps} steps · ${res.blocks} blocks · ${res.score} stars`,
      res,
    };
  }

  function open(E, getCode, preview, hasPreview) {
    let active = 0,
      results = [],
      revealed = true;
    const dialog = E("dialog", {
      class: "settings-dialog robot-projects",
      "aria-label": "Robot project checks",
    });
    const variants = E("select", { "aria-label": "Robot project" });
    projects.forEach((p, i) =>
      variants.append(E("option", { value: i, text: p.name })),
    );
    variants.onchange = () => {
      active = Number(variants.value);
      results = [];
      paint();
    };
    const description = E("p");
    const maps = E("div", { class: "robot-test-maps" });
    const result = E("p", { role: "status" });
    const hint = E("button", {
      class: "robot-project-hint",
      onclick: () => {
        revealed = !revealed;
        paint();
      },
    });
    const home = E("button", {
      text: "Back to my map",
      onclick: () => {
        preview(null);
        dialog.close();
      },
    });
    function check() {
      const project = projects[active],
        code = getCode();
      results = project.maps.map((map) => {
        const world = { ...map, code };
        const { state, blocks, error, routineCalls } = RobotEngine.check(world);
        if (error) return { pass: false, detail: error };
        if (state.robot !== map.goal)
          return { pass: false, detail: "Stopped before the flag." };
        if (state.bumps)
          return {
            pass: false,
            detail: "Reached the flag with " + state.bumps + " wall bumps.",
          };
        if (project.stars && state.stars.size)
          return {
            pass: false,
            detail: "Still on the board: " + state.stars.size + " stars.",
          };
        if (
          project.reuse &&
          !Object.values(routineCalls).some((count) => count >= 2)
        )
          return {
            pass: false,
            detail: "Call the same function at least twice.",
          };
        return {
          pass: true,
          detail: state.steps + " moves · " + blocks + " blocks run",
        };
      });
      paint();
    }
    function paint() {
      const project = projects[active];
      description.textContent = project.prompt;
      home.hidden = !hasPreview();
      maps.replaceChildren(
        ...project.maps.map((map, i) => {
          const found = results[i];
          const tile = E(
            "button",
            {
              "aria-label": "Try " + map.label,
              onclick: () => {
                preview(map);
                dialog.close();
              },
            },
            [
              E("strong", { text: map.label }),
              E("small", {
                text: found
                  ? (found.pass ? "✓ " : "• ") + found.detail
                  : map.stars.length + " stars · tap to try",
              }),
            ],
          );
          if (found)
            tile.classList.add(found.pass ? "test-passed" : "test-retry");
          return tile;
        }),
      );
      result.textContent = results.length
        ? results.filter((r) => r.pass).length +
          " of " +
          results.length +
          " maps passed."
        : "Choose a map or check all three.";
      hint.textContent = revealed
        ? project.walkthrough
        : "Show the worked plan ↻";
      hint.setAttribute("aria-expanded", String(revealed));
    }
    dialog.append(
      E("div", { class: "section-heading" }, [
        E("h2", { text: "Test your plan" }),
        E("button", { text: "Close", onclick: () => dialog.close() }),
      ]),
      variants,
      description,
      maps,
      E("div", { class: "controls" }, [
        E("button", {
          class: "primary",
          text: "Run all three tests",
          onclick: check,
        }),
        home,
      ]),
      result,
      hint,
    );
    document.body.append(dialog);
    return {
      show() {
        results = [];
        paint();
        dialog.showModal();
      },
    };
  }
  return { open, createMissionBank, evaluateMission };
})();
