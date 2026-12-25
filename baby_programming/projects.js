// These are test inputs for the ordinary block engine. A preview uses a test
// map while keeping the learner's saved world and program separate.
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
  return { open };
})();
