// Enumerate all packs in a six-piece instance. Live SVG Capacity Bar + Value Meter
// + coverage checklist make knapsack tradeoffs immediately visible.
(() => {
  const { shape } = LessonKit;
  const models = [
    [
      "algorithms",
      "Pack the most useful bag",
      "🎒",
      "Pack the most stars that a small backpack can carry.",
      "Weight",
      "Stars",
      7,
      [
        [1, 1],
        [3, 5],
        [4, 6],
        [2, 3],
        [5, 7],
        [3, 4],
      ],
      "Knapsack: the best feasible combination can beat taking the most valuable object first.",
      undefined,
      "7-12",
    ],
    [
      "algorithms",
      "Compare greedy and optimal choices",
      "🧺",
      "Fill the basket with the most points. Try the biggest piece first and compare.",
      "Space",
      "Points",
      6,
      [
        [4, 9],
        [3, 7],
        [3, 7],
        [2, 4],
        [1, 1],
        [2, 2],
      ],
      "The two size-three pieces together score fourteen. Selecting by individual value first can miss that combination.",
      undefined,
      "7-12",
    ],
    [
      "computers",
      "Instruction memory budget",
      "💾",
      "Keep instructions for as many tasks as you can in a tiny memory.",
      "Slots",
      "Tasks",
      8,
      [
        [3, 5],
        [2, 3],
        [4, 6],
        [5, 10],
        [2, 2],
        [3, 6],
      ],
      "Memory is limited. Selecting routines is a tradeoff between footprint and the work they enable.",
      undefined,
      "hs",
    ],
    [
      "systems",
      "Memory admission",
      "🍳",
      "Fit the most kitchen work in the available memory.",
      "Memory",
      "Work",
      7,
      [
        [2, 4],
        [2, 2],
        [3, 7],
        [6, 10],
        [4, 8],
        [3, 5],
      ],
      "An admission rule can compare bundles of jobs against the sum of their memory reservations.",
      undefined,
      "hs",
    ],
    [
      "distributed",
      "Place replicas in different rooms",
      "🏘️",
      "Keep the most copies while using two different rooms.",
      "Space",
      "Copies",
      7,
      [
        [2, 5],
        [3, 6],
        [2, 4],
        [4, 7],
        [3, 5],
        [4, 5],
      ],
      "A placement constraint can represent two failure domains. Plenty of copies in one room still share that room’s risk.",
      ["Room 1", "Room 2"],
      "hs",
    ],
    [
      "internet",
      "Share bandwidth between streams",
      "📡",
      "Fit useful streams into the link. At least one stream must serve each room.",
      "Data",
      "Stars",
      8,
      [
        [2, 4],
        [5, 9],
        [2, 3],
        [3, 5],
        [1, 1],
        [3, 8],
      ],
      "A throughput budget limits total streaming rate. A coverage requirement can rule out a high-scoring plan that leaves a room out.",
      ["Room 1", "Room 2"],
      "hs",
    ],
    [
      "learning",
      "Spend a label budget",
      "🐾",
      "Gather useful labels and include both kinds of examples.",
      "Effort",
      "Stars",
      8,
      [
        [2, 5],
        [3, 8],
        [2, 4],
        [3, 5],
        [4, 6],
        [1, 2],
      ],
      "In this model the usefulness scores are given. Diversity constraints prevent choosing only one kind of training example.",
      ["Kind A", "Kind B"],
      "hs",
    ],
    [
      "civil",
      "Share a material budget",
      "🌉",
      "Pick model parts for both ends of a bridge.",
      "Material",
      "Strength points",
      8,
      [
        [2, 3],
        [3, 5],
        [3, 6],
        [5, 8],
        [2, 4],
        [1, 1],
      ],
      "The game models a design budget and two required locations. The strength scores are given for this toy design.",
      ["West End", "East End"],
      "7-12",
    ],
    [
      "graphics",
      "Spend a frame budget",
      "🎨",
      "Pick the most detailed objects you can afford to draw.",
      "Work",
      "Details",
      7,
      [
        [4, 9],
        [2, 3],
        [3, 5],
        [1, 2],
        [5, 8],
        [3, 6],
      ],
      "A renderer can choose detail levels to stay within a frame budget. This simple model assumes costs add.",
      undefined,
      "7-12",
    ],
    [
      "vision",
      "Budget for regions of interest",
      "🔍",
      "Choose areas to inspect. Keep at least one area from each side of the picture.",
      "Checks",
      "Clues",
      7,
      [
        [1, 2],
        [4, 8],
        [3, 4],
        [3, 7],
        [2, 4],
        [2, 3],
      ],
      "A search budget determines which areas can be analyzed at full detail. Coverage requirements can protect less obvious regions.",
      ["Left Side", "Right Side"],
      "7-12",
    ],
    [
      "cad",
      "Choose material pieces for a prototype",
      "🧱",
      "Build a trial design from the tagged pieces within the material limit.",
      "Units",
      "Strength points",
      8,
      [
        [2, 5],
        [4, 7],
        [3, 6],
        [4, 8],
        [1, 2],
        [2, 3],
      ],
      "An optimization model makes the objective and constraints explicit. Here the parts have given scores and do not interact.",
      undefined,
      "7-12",
    ],
    [
      "web",
      "Fit assets into a page budget",
      "🖼️",
      "Pick illustrations and text without exceeding the page limit.",
      "Bytes",
      "Details",
      8,
      [
        [2, 4],
        [3, 6],
        [2, 3],
        [4, 8],
        [3, 5],
        [1, 1],
      ],
      "A page budget counts assets across the whole page. A small text cost can protect basic content alongside images.",
      ["Text", "Image"],
      "7-12",
    ],
    [
      "backend",
      "Select work for the next batch",
      "☕",
      "Serve orders within the processing budget and serve both counters.",
      "Time",
      "Orders",
      8,
      [
        [3, 6],
        [1, 1],
        [2, 4],
        [2, 3],
        [5, 9],
        [3, 7],
      ],
      "Batching can improve total work. A constraint for each counter makes sure both types of order are served.",
      ["Counter 1", "Counter 2"],
      "hs",
    ],
    [
      "linear_algebra",
      "Choose a basis under a budget",
      "🟪",
      "Choose the highest score while using at least one horizontal and one vertical arrow.",
      "Cost",
      "Score",
      7,
      [
        [1, 1],
        [4, 7],
        [2, 4],
        [3, 6],
        [2, 3],
        [3, 5],
      ],
      "Two nonzero coordinate directions span the plane. Any number of arrows along only one axis spans a line.",
      ["Horizontal →", "Vertical ↑"],
      "ug",
    ],
    [
      "writing",
      "Choose evidence for both sides",
      "📚",
      "Fit evidence for both views in a short paragraph.",
      "Words used",
      "Evidence points",
      7,
      [
        [2, 4],
        [4, 7],
        [1, 1],
        [3, 6],
        [2, 3],
        [3, 5],
      ],
      "The toy points reward relevance and the word budget limits length. A fair comparison includes evidence about both views.",
      ["View A", "View B"],
      "7-12",
    ],
  ];

  function score(pieces, mask, max, needsBoth) {
    let used = 0,
      value = 0,
      groups = 0;
    pieces.forEach(([cost, points], i) => {
      if (mask & (1 << i)) {
        used += cost;
        value += points;
        groups |= 1 << (i % 2);
      }
    });
    return {
      used,
      value,
      groups,
      valid: used <= max && (!needsBoth || groups === 3),
    };
  }

  const named = ["A", "B", "C", "D", "E", "F"];
  for (const [
    id,
    name,
    icon,
    prompt,
    costName,
    pointName,
    max,
    pieces,
    idea,
    group,
    tier,
  ] of models) {
    (Experiments[id] ||= []).push({
      name,
      tier,
      play: ({ B, E, stage, solution, feedback, shuffle }) => {
        const masks = Array.from(
          { length: 1 << pieces.length },
          (_, mask) => mask,
        );
        const values = masks.map((mask) => score(pieces, mask, max, group));
        const best = values.reduce(
          (winner, s, i) =>
            s.valid && (!values[winner].valid || s.value > values[winner].value)
              ? i
              : winner,
          0,
        );
        const target = values[best];
        let mask = 0;

        const meterSvg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
        meterSvg.setAttribute("viewBox", "0 0 600 72");
        meterSvg.setAttribute("role", "img");
        meterSvg.setAttribute("aria-label", "Capacity and score meter");
        meterSvg.style.width = "100%";
        meterSvg.style.height = "min(10.5dvh, 72px)";

        const tray = E("div", { class: "budget-tray" });
        const pack = E("p", { class: "budget-pack", "aria-live": "polite" });
        const buttons = pieces.map(([cost, points], i) =>
          E(
            "button",
            {
              onclick: () => {
                mask ^= 1 << i;
                const r = values[mask];
                paint();
                if (r.valid && r.value === target.value) B.sfx?.win();
                else if (r.used > max) B.sfx?.boing();
                else B.sfx?.pop();
              },
            },
            [
              E("span", { class: "budget-token", text: icon + " " + named[i] }),
              E("small", {
                text: costName + " " + cost + " · " + pointName + " " + points,
              }),
              ...(group
                ? [
                    E("small", {
                      class: i % 2 ? "group-b" : "group-a",
                      text: (i % 2 ? "🔷 " : "🟠 ") + group[i % 2],
                      "aria-label": group[i % 2],
                    }),
                  ]
                : []),
            ],
          ),
        );
        tray.append(...shuffle(buttons));

        function paintMeter(result) {
          meterSvg.replaceChildren();
          const over = result.used > max;
          const capW = Math.min(240, (240 * result.used) / max);
          shape(meterSvg, "text", { x: 24, y: 22, "font-size": 12.5, "font-weight": 800, fill: "var(--ink)" }, `${costName}: ${result.used} / ${max}`);
          shape(meterSvg, "rect", { x: 24, y: 30, width: 240, height: 20, rx: 10, fill: "var(--surface-low)", stroke: "var(--line)" });
          if (result.used > 0) {
            shape(meterSvg, "rect", { x: 24, y: 30, width: capW, height: 20, rx: 10, fill: over ? "#dc2626" : "#0284c7" });
          }
          const scoreW = Math.min(240, (240 * result.value) / Math.max(1, target.value));
          shape(meterSvg, "text", { x: 336, y: 22, "font-size": 12.5, "font-weight": 800, fill: "var(--ink)" }, `${pointName}: ${result.value} (Goal: ${target.value})`);
          shape(meterSvg, "rect", { x: 336, y: 30, width: 240, height: 20, rx: 10, fill: "var(--surface-low)", stroke: "var(--line)" });
          if (result.value > 0) {
            shape(meterSvg, "rect", { x: 336, y: 30, width: scoreW, height: 20, rx: 10, fill: result.valid && result.value === target.value ? "#15803d" : "#eab308" });
          }
          if (group) {
            const g1 = !!(result.groups & 1),
              g2 = !!(result.groups & 2);
            shape(
              meterSvg,
              "text",
              { x: 300, y: 66, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--muted)" },
              `${g1 ? "✓" : "⬜"} ${group[0]}   ·   ${g2 ? "✓" : "⬜"} ${group[1]}`,
            );
          }
        }

        function paint() {
          const result = values[mask];
          paintMeter(result);
          buttons.forEach((b, i) =>
            b.setAttribute("aria-pressed", String(!!(mask & (1 << i)))),
          );
          pack.textContent =
            costName +
            " " +
            result.used +
            " / " +
            max +
            " · " +
            pointName +
            " " +
            result.value +
            " (Goal: " +
            target.value +
            ")";
          pack.classList.toggle("over-budget", result.used > max);
          feedback.textContent =
            result.valid && result.value === target.value
              ? "★ " + idea
              : result.used > max
                ? "Over budget! Tap a selected piece to drop it."
                : group && result.groups !== 3
                  ? `Include at least one ${group[0]} and one ${group[1]} piece!`
                  : `Pack pieces up to ${max} ${costName.toLowerCase()} to reach ${target.value} ${pointName.toLowerCase()}!`;
        }

        stage.append(E("h2", { text: prompt }), meterSvg, tray, pack);
        solution(
          "Take " +
            named.filter((_, i) => best & (1 << i)).join(", ") +
            " · " +
            costName +
            " " +
            target.used +
            " · " +
            pointName +
            " " +
            target.value +
            ".\n" +
            idea,
        );
        paint();
      },
    });
  }
})();
