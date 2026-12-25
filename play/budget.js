// Enumerate all packs in a six-piece instance. Scores may depend on the entire
// pack, so the worked solution compares complete feasible choices.
(() => {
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
      "alternate",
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
      "alternate",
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
      "alternate",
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
      "alternate",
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
      "alternate",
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
      "alternate",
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
      "alternate",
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
      "alternate",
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
      "alternate",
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
  ] of models) {
    (Experiments[id] ||= []).push({
      name,
      play: ({ E, stage, solution, feedback, shuffle }) => {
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
        const tray = E("div", { class: "budget-tray" });
        const pack = E("p", { class: "budget-pack", "aria-live": "polite" });
        const buttons = pieces.map(([cost, points], i) =>
          E(
            "button",
            {
              onclick: () => {
                mask ^= 1 << i;
                paint();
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
                      text: i % 2 ? "🔷" : "🟠",
                      "aria-label": i % 2 ? "Blue group" : "Orange group",
                    }),
                  ]
                : []),
            ],
          ),
        );
        tray.append(...shuffle(buttons));
        function paint() {
          const result = values[mask];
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
            result.value;
          pack.classList.toggle("over-budget", result.used > max);
          feedback.textContent =
            result.valid && result.value === target.value
              ? "★ " + idea
              : result.used > max
                ? "That pack is over budget. Tap a selected piece to remove it."
                : group && result.groups !== 3
                  ? "Choose at least one orange and one blue piece."
                  : "Tap pieces to pack them. Can you make a better pack?";
        }
        stage.append(E("h2", { text: prompt }), tray, pack);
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
