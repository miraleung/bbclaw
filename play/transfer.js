// Each edge moves one token. Live SVG pipe diagram visualizes capacities,
// bottlenecks, and progress while keeping the tile board intact.
(() => {
  const { shape } = LessonKit;
  const models = [
    {
      id: "algorithms",
      name: "Path capacities and a cut",
      tier: "hs",
      icon: "💧",
      names: ["Source", "Upper pipe", "Lower pipe", "Sink"],
      initial: [5, 0, 0, 0],
      limits: [5, 2, 3, 5],
      edges: [
        [0, 1, 2],
        [0, 2, 3],
        [1, 3, 2],
        [2, 3, 3],
      ],
      goal: (s) => s[3] === 5,
      prompt: "Deliver all five drops without exceeding a pipe’s limit.",
      idea: "Parallel path capacities add. The two paths carry at most two and three units.",
    },
    {
      id: "internet",
      name: "Queue at a bottleneck",
      tier: "hs",
      icon: "✉️",
      names: ["Sender", "Small router", "Spare route", "Receiver"],
      initial: [4, 0, 0, 0],
      limits: [4, 1, 2, 4],
      edges: [
        [0, 1, 4],
        [0, 2, 2],
        [1, 3, 4],
        [2, 3, 2],
      ],
      goal: (s) => s[3] === 4,
      prompt: "Deliver the letters. The small router has room for only one.",
      idea: "A link can carry several packets over time while its input queue holds just one at a time.",
    },
    {
      id: "distributed",
      name: "Credit for work in flight",
      tier: "ug",
      icon: "🟡",
      names: ["Fox", "Outbox", "Owl", "Returned"],
      initial: [4, 0, 0, 0],
      limits: [4, 2, 2, 4],
      edges: [
        [0, 1, 4],
        [1, 2, 4],
        [2, 3, 4],
      ],
      goal: (s) => s[3] === 4,
      prompt: "Send four jobs and collect four completion tokens.",
      idea: "The jobs can be at a worker or on the way. The returned credits certify all four are finished in this model.",
    },
    {
      id: "systems",
      name: "Bounded buffer",
      tier: "ug",
      icon: "🟣",
      names: ["Producer", "Queue", "Consumer", "Done"],
      initial: [4, 0, 0, 0],
      limits: [4, 2, 1, 4],
      edges: [
        [0, 1, 4],
        [1, 2, 4],
        [2, 3, 4],
      ],
      goal: (s) => s[3] === 4,
      prompt: "Carry four items through a queue with two spaces.",
      idea: "The producer must wait when the queue is full. The consumer must wait when its input is empty.",
    },
    {
      id: "computers",
      name: "Stage a direct memory transfer",
      tier: "hs",
      icon: "🟦",
      names: ["Device", "Buffer", "CPU inbox"],
      initial: [4, 0, 0],
      limits: [4, 2, 4],
      edges: [
        [0, 1, 4],
        [1, 2, 4],
      ],
      goal: (s) => s[2] === 4,
      prompt: "Pass all four pieces from the device into the CPU inbox.",
      idea: "A device can write into a buffer before the processor reads it. This model tracks completed chunks.",
    },
    {
      id: "backend",
      name: "A staged order ledger",
      tier: "ug",
      icon: "🎟️",
      names: ["New orders", "Reserved", "Committed", "Confirmed"],
      initial: [3, 0, 0, 0],
      limits: [3, 1, 2, 3],
      edges: [
        [0, 1, 3],
        [1, 2, 3],
        [2, 3, 3],
      ],
      goal: (s) => s[3] === 3,
      prompt: "Confirm three tickets after reserving and committing each one.",
      idea: "The rules ensure every confirmation follows a durable commit, even while earlier or later orders are at other stages.",
    },
    {
      id: "linux",
      name: "Reference counting with open files",
      tier: "ug",
      icon: "📄",
      names: [
        "Directory entries",
        "Open handles",
        "Closed links",
        "Closed handles",
      ],
      initial: [2, 1, 0, 0],
      limits: [2, 1, 2, 1],
      edges: [
        [0, 2, 2],
        [1, 3, 1],
      ],
      goal: (s) => s[0] + s[1] === 0,
      prompt: "Release this toy file by dropping every remaining reference.",
      idea: "An unlinked file may still be held open. Its contents can be reclaimed after the last directory link and open reference are gone.",
    },
    {
      id: "civil",
      name: "Reservoir and spillway",
      tier: "7-12",
      icon: "💧",
      names: ["Runoff", "Reservoir", "Spillway", "Basin"],
      initial: [6, 0, 0, 0],
      limits: [6, 3, 3, 6],
      edges: [
        [0, 1, 6],
        [0, 2, 3],
        [1, 3, 4],
        [2, 3, 3],
      ],
      goal: (s) => s[0] === 0 && s[1] === 2 && s[3] === 4,
      prompt: "Leave two drops in reserve and collect four downstream.",
      idea: "Mass balance tracks water stored and discharged. Storage capacity limits how much can be held at once.",
    },
    {
      id: "biology",
      name: "Trace matter through a plant",
      tier: "7-12",
      icon: "🟢",
      names: [
        "Carbon in air",
        "Leaf sugars",
        "Growing tissue",
        "Stored sugars",
      ],
      initial: [6, 0, 0, 0],
      limits: [6, 3, 6, 6],
      edges: [
        [0, 1, 6],
        [1, 2, 6],
        [1, 3, 6],
      ],
      goal: (s) => s[2] === 4 && s[3] === 2,
      prompt: "Trace four carbon tokens into growth and two into storage.",
      idea: "Photosynthesis incorporates carbon from carbon dioxide into sugars. Some carbon becomes tissue and some stays in stored carbohydrates.",
    },
    {
      id: "physical",
      name: "Account for energy after a drop",
      tier: "7-12",
      icon: "🟠",
      names: ["Gravitational", "Motion", "Warm surface", "Spring"],
      initial: [6, 0, 0, 0],
      limits: [6, 6, 6, 6],
      edges: [
        [0, 1, 6],
        [1, 2, 6],
        [1, 3, 6],
      ],
      goal: (s) => s[2] === 2 && s[3] === 4,
      prompt:
        "Track six units of energy. Two warm the surface and four stretch the spring.",
      idea: "The internal transfers change the stores while the total stays constant in this closed model.",
    },
    {
      id: "electricity",
      name: "Charge balance at a junction",
      tier: "hs",
      icon: "🔵",
      names: ["Incoming", "Junction", "Upper wire", "Lower wire"],
      initial: [5, 0, 0, 0],
      limits: [5, 2, 5, 5],
      edges: [
        [0, 1, 5],
        [1, 2, 3],
        [1, 3, 2],
      ],
      goal: (s) => s[2] === 3 && s[3] === 2,
      prompt:
        "Route five charges. Three take the upper branch and two take the lower branch.",
      idea: "With no accumulation at the junction, incoming charge equals the sum outgoing. The branch counts are given in this model.",
    },
    {
      id: "statistics",
      name: "Stratified sampling trays",
      tier: "hs",
      icon: "🔎",
      names: [
        "Blue sample pool",
        "Gold sample pool",
        "Blue sample",
        "Gold sample",
      ],
      initial: [5, 3, 0, 0],
      limits: [5, 3, 3, 3],
      edges: [
        [0, 2, 5],
        [1, 3, 3],
      ],
      goal: (s) => s[2] === 2 && s[3] === 2,
      prompt: "Take two observations from each group.",
      idea: "Sampling within each group guarantees representation. An equal-size sample from unequal groups needs weights to estimate a population average.",
    },
    {
      id: "learning",
      name: "Partition data for model selection",
      tier: "hs",
      icon: "🧩",
      names: ["Examples", "Train", "Validate", "Test"],
      initial: [8, 0, 0, 0],
      limits: [8, 4, 2, 2],
      edges: [
        [0, 1, 4],
        [0, 2, 2],
        [0, 3, 2],
      ],
      goal: (s) => s[0] === 0,
      prompt:
        "Fill the practice, model-choice, and final test trays with separate examples.",
      idea: "Train on one set, use another to choose settings, and reserve the final set for evaluating the selected model.",
    },
    {
      id: "boolean",
      name: "Conservation in a Petri net",
      tier: "ug",
      icon: "🔴",
      names: ["Ready", "Running", "Paused", "Done"],
      initial: [3, 0, 0, 0],
      limits: [3, 1, 2, 3],
      edges: [
        [0, 1, 3],
        [1, 2, 1],
        [2, 1, 1],
        [1, 3, 3],
      ],
      goal: (s, used) => s[3] === 3 && used[2] === 1,
      prompt: "Finish every job. Send one through the pause station first.",
      idea: "Tokens represent tasks. A transition moves a token without creating another, and Running allows at most one.",
    },
  ];

  function step(model, counts, used, index) {
    const [from, to, capacity] = model.edges[index];
    if (
      !counts[from] ||
      counts[to] >= model.limits[to] ||
      used[index] >= capacity
    )
      return;
    const next = counts.slice(),
      passes = used.slice();
    next[from]--;
    next[to]++;
    passes[index]++;
    return [next, passes];
  }

  function shortest(model, initial, passes) {
    const queue = [{ counts: initial, used: passes, path: [] }],
      seen = new Set();
    for (let cursor = 0; cursor < queue.length; cursor++) {
      const { counts, used, path } = queue[cursor];
      if (model.goal(counts, used)) return path;
      for (let i = 0; i < model.edges.length; i++) {
        const result = step(model, counts, used, i);
        if (!result) continue;
        const key = String(result);
        if (seen.has(key)) continue;
        seen.add(key);
        queue.push({ counts: result[0], used: result[1], path: [...path, i] });
      }
    }
    return null;
  }

  for (const model of models) {
    (Experiments[model.id] ||= []).push({
      name: model.name,
      tier: model.tier,
      play: ({ B, E, stage, solution, feedback }) => {
        const { names, edges, prompt, idea, icon, initial } = model;
        let counts = initial.slice(),
          used = edges.map(() => 0),
          selected = -1;

        const pipeSvg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
        pipeSvg.setAttribute("viewBox", "0 0 600 118");
        pipeSvg.setAttribute("role", "img");
        pipeSvg.setAttribute("aria-label", "Directed flow pipe diagram");
        pipeSvg.style.width = "100%";
        pipeSvg.style.height = "min(14.5dvh, 98px)";

        const flow = E("div", { class: "transfer-board" });
        const checklist = E("p", {
          style: "margin:0;font-size:13px;font-weight:700;color:var(--muted)",
        });
        const tiles = names.map((name, index) =>
          E("button", { onclick: () => move(index) }, [
            E("strong", { text: name }),
            E("span", { class: "transfer-tokens", "aria-hidden": "true" }),
            E("small", {}),
          ]),
        );
        flow.append(...tiles);

        function paintPipes() {
          pipeSvg.replaceChildren();
          const coords =
            names.length === 3
              ? [[100, 54], [300, 54], [500, 54]]
              : model.id === "learning"
                ? [[95, 54], [295, 20], [500, 54], [295, 84]]
                : model.id === "electricity"
                  ? [[85, 54], [255, 54], [465, 22], [465, 84]]
                  : [
                      [90, 54],
                      [285, 22],
                      [285, 84],
                      [500, 54],
                    ];
          if (model.id === "distributed" || model.id === "systems" || model.id === "backend") {
            coords[0] = [75, 54];
            coords[1] = [225, 54];
            coords[2] = [375, 54];
            coords[3] = [525, 54];
          }
          edges.forEach(([a, b, cap], j) => {
            const [x1, y1] = coords[a],
              [x2, y2] = coords[b];
            const full = used[j] >= cap;
            const active = selected === a && !full;
            const isVert = Math.abs(x1 - x2) < 1;
            const curveX = isVert ? (a > b ? -108 : 108) : 0;
            const cx = (x1 + x2) / 2 + curveX,
              cy = (y1 + y2) / 2;
            const bx = (x1 + x2) / 2 + curveX / 2,
              by = (y1 + y2) / 2;
            shape(pipeSvg, "path", {
              d: `M ${x1} ${y1} Q ${cx} ${cy} ${x2} ${y2}`,
              fill: "none",
              stroke: full ? "#cbd5e1" : active ? "#d97706" : "#0284c7",
              "stroke-width": active ? 5 : 3.5,
              "stroke-dasharray": full ? "4 4" : "none",
            });
            shape(pipeSvg, "rect", { x: bx - 20, y: by - 10, width: 40, height: 20, rx: 8, fill: full ? "#fee2e2" : "var(--surface-lowest)", stroke: full ? "#dc2626" : "var(--line-strong)" });
            shape(pipeSvg, "text", { x: bx, y: by + 4, "text-anchor": "middle", "font-size": 11, "font-weight": 800, fill: full ? "#991b1b" : "var(--ink)" }, `${used[j]}/${cap}`);
          });
          names.forEach((n, i) => {
            const [cx, cy] = coords[i];
            const isSel = i === selected;
            shape(pipeSvg, "circle", { cx, cy, r: 15, fill: isSel ? "#FDE9C6" : "var(--surface-lowest)", stroke: isSel ? "#d97706" : "var(--accent)", "stroke-width": 2.5 });
            shape(pipeSvg, "text", { x: cx, y: cy + 5, "text-anchor": "middle", "font-size": 13, "font-weight": 900, fill: "var(--ink)" }, String(counts[i]));
            shape(pipeSvg, "rect", { x: cx - 28, y: cy + 16, width: 56, height: 14, rx: 6, fill: "var(--surface-low)" });
            shape(pipeSvg, "text", { x: cx, y: cy + 26, "text-anchor": "middle", "font-size": 10, "font-weight": 700, fill: "var(--muted)" }, n.split(" ")[0]);
          });
        }

        function reset() {
          counts = initial.slice();
          used = edges.map(() => 0);
          selected = -1;
          B.sfx?.whoosh();
          paint();
        }

        function move(to) {
          if (model.goal(counts, used)) return;
          if (selected === -1 || selected === to) {
            selected = selected === to ? -1 : counts[to] ? to : -1;
            if (selected >= 0) B.sfx?.pop();
            paint();
            return;
          }
          const idx = edges.findIndex(
            ([from, dest]) => from === selected && dest === to,
          );
          const next = idx < 0 ? null : step(model, counts, used, idx);
          if (next) {
            [counts, used] = next;
            selected = counts[selected] ? selected : -1;
            paint();
            if (model.goal(counts, used)) B.sfx?.win();
            else B.sfx?.whoosh();
            return;
          }
          if (idx < 0 && counts[to]) {
            selected = to;
            B.sfx?.pop();
            paint();
            return;
          }
          B.sfx?.boing();
          feedback.textContent =
            idx < 0
              ? "Follow an arrow shown in the pipe diagram!"
              : "That pipe or station is full right now.";
        }

        function paint() {
          const won = model.goal(counts, used);
          paintPipes();
          tiles.forEach((tile, i) => {
            tile.setAttribute("aria-pressed", String(i === selected));
            tile.classList.toggle(
              "transfer-destination",
              edges.some(
                ([a, b], j) =>
                  a === selected && b === i && step(model, counts, used, j),
              ),
            );
            tile.children[1].textContent = icon.repeat(counts[i]);
            tile.children[2].textContent = counts[i] + " / " + model.limits[i];
          });
          const path = shortest(model, counts, used);
          const nextMove = path?.length ? edges[path[0]] : null;
          const hint = nextMove
            ? names[nextMove[0]] +
              " → " +
              names[nextMove[1]] +
              " · " +
              path.length +
              " moves left"
            : "Restart and try a different route.";
          checklist.textContent =
            model.id === "boolean"
              ? `Done: ${counts[3]}/3 · Visited Paused: ${used[2]}/1`
              : edges
                  .map(([a, b, c], j) => `${names[a].split(" ")[0]}→${names[b].split(" ")[0]} ${used[j]}/${c}`)
                  .join(" · ");
          solution(won ? idea : hint + "\n" + idea);
          feedback.textContent = won
            ? "★ " + idea
            : !path
              ? "Dead end! No valid route left — tap ↺ Start over."
              : selected === -1
                ? "Tap a station with tokens to pick one up."
                : "Tap a highlighted destination station to send one token.";
        }

        stage.append(
          E("h2", { text: prompt }),
          pipeSvg,
          flow,
          checklist,
          E("button", { text: "↺ Start over", onclick: reset }),
        );
        paint();
      },
    });
  }
})();
