// Each actor takes its steps in order. The player controls only which actor
// moves next. Exhaustive replay counts distinct schedules and supplies a hint.
(() => {
  const action = (text, change) => ({ text, change });
  const models = [
    {
      id: "distributed",
      name: "Find the lost update",
      tier: "ug",
      story:
        "Fox and Owl each want to add a berry. Make a schedule that loses one.",
      initial: { basket: 0, fox: null, owl: null },
      actors: [
        [
          action("Read basket", (s) => ({ ...s, fox: s.basket })),
          action("Write fox count", (s) => ({ ...s, basket: s.fox + 1 })),
        ],
        [
          action("Read basket", (s) => ({ ...s, owl: s.basket })),
          action("Write owl count", (s) => ({ ...s, basket: s.owl + 1 })),
        ],
      ],
      goal: (s) => s.basket === 1,
      show: (s) => [
        ["🍒 Shared basket", s.basket],
        ["🦊 Fox copy", s.fox ?? "—"],
        ["🦉 Owl copy", s.owl ?? "—"],
      ],
      idea: "Reading and writing separately gives both workers time to copy zero. Each then writes one, so the second write overwrites the first.",
    },
    {
      id: "systems",
      name: "Test an atomic increment",
      tier: "ug",
      story:
        "Each cook adds one plate in a single action. Schedule both cooks.",
      initial: { plate: 0 },
      actors: [
        ["Add one plate", "Add another plate"],
        ["Add one plate", "Add another plate"],
      ].map((list) =>
        list.map((text) => action(text, (s) => ({ plate: s.plate + 1 }))),
      ),
      goal: (s) => s.plate === 4,
      show: (s) => [["🍽️ Plates", s.plate]],
      idea: "Each increment is indivisible in this model. Any order of the four steps produces the same total.",
    },
    {
      id: "computers",
      name: "Observe a shared word",
      tier: "ug",
      story:
        "One worker writes red, then blue. Order the steps so the other worker sees red.",
      initial: { word: "White", seen: null },
      actors: [
        [
          action("Write red", (s) => ({ ...s, word: "Red" })),
          action("Write blue", (s) => ({ ...s, word: "Blue" })),
        ],
        [action("Read word", (s) => ({ ...s, seen: s.word }))],
      ],
      goal: (s) => s.seen === "Red",
      show: (s) => [
        ["📦 Shared word", s.word],
        ["👀 Read value", s.seen ?? "—"],
      ],
      idea: "The read sees the most recent write in this simple shared-memory model. Moving the read changes which write it follows.",
    },
    {
      id: "distributed",
      name: "Make a read stale after a write",
      tier: "ug",
      story: "Make Owl read an old copy after Fox has finished a write.",
      initial: { primary: 0, copy: 0, read: null, when: null },
      actors: [
        [
          action("Finish write", (s) => ({ ...s, primary: 1 })),
          action("Send new copy", (s) => ({ ...s, copy: s.primary })),
        ],
        [
          action("Read local copy", (s) => ({
            ...s,
            read: s.copy,
            when: s.primary,
          })),
        ],
      ],
      goal: (s) => s.when === 1 && s.read === 0,
      show: (s) => [
        ["🦊 Primary", s.primary],
        ["🦉 Replica", s.copy],
        ["👀 Read value", s.read ?? "—"],
      ],
      idea: "The read happens after the write finishes but before the new copy arrives. Fast local reads can be stale under asynchronous replication.",
    },
    {
      id: "internet",
      name: "Deliver a notice before its data",
      tier: "hs",
      story: "Make the receiver see the bell while its shelf is still empty.",
      initial: { data: false, noticed: null },
      actors: [
        [action("Deliver the box", (s) => ({ ...s, data: true }))],
        [action("Deliver the bell", (s) => ({ ...s, noticed: s.data }))],
      ],
      goal: (s) => s.noticed === false,
      show: (s) => [
        ["📦 Box at receiver", s.data ? "Yes" : "No"],
        [
          "🔔 Box when bell rang",
          s.noticed === null ? "—" : s.noticed ? "Yes" : "No",
        ],
      ],
      idea: "Two independent deliveries can arrive in either order. A receiver may have to wait for related data after the notice arrives.",
    },
    {
      id: "backend",
      name: "Stop duplicate work with one decision",
      tier: "ug",
      story:
        "Handle two attempts for one ticket. Make sure it gets exactly one stamp.",
      initial: { stamps: 0 },
      actors: [["Finish first attempt"], ["Finish repeated attempt"]].map(
        (list) =>
          list.map((text) => action(text, (s) => ({ stamps: s.stamps || 1 }))),
      ),
      goal: (s) => s.stamps === 1,
      show: (s) => [["🎟️ Order stamps", s.stamps]],
      idea: "In the model the operation checks the ticket and records completion as one indivisible step. Repeating it leaves the same result.",
    },
    {
      id: "web",
      name: "When old search results arrive late",
      tier: "hs",
      story: "Show how the page can end up showing an old search.",
      initial: { visible: "Waiting", sent1: false, sent2: false },
      actors: [
        [
          action("Reach service", (s) => ({ ...s, sent1: true })),
          action("Reply: hats", (s) => ({ ...s, visible: "Hats", sent1: false })),
        ],
        [
          action("Reach service", (s) => ({ ...s, sent2: true })),
          action("Reply: shoes", (s) => ({ ...s, visible: "Shoes", sent2: false })),
        ],
      ],
      goal: (s) => s.visible === "Hats",
      show: (s) => [
        ["🔍 Latest search", "Shoes"],
        ["📡 In flight", [s.sent1 && "Hats", s.sent2 && "Shoes"].filter(Boolean).join(", ") || "None"],
        ["🖼️ Visible results", s.visible],
      ],
      labels: ["Earlier search", "Latest search"],
      idea: "Both queries were started in order, but their replies can arrive out of order. Applying every reply can replace the newest results with old ones.",
    },
  ];

  function completions(model, state, at) {
    if (model.actors.every((list, i) => at[i] === list.length)) {
      return {
        total: 1,
        hits: Number(model.goal(state)),
        example: model.goal(state) ? [] : null,
      };
    }
    let total = 0,
      hits = 0,
      example = null;
    for (let i = 0; i < model.actors.length; i++) {
      const next = model.actors[i][at[i]];
      if (!next) continue;
      const positions = at.slice();
      positions[i]++;
      const branch = completions(model, next.change(state), positions);
      total += branch.total;
      hits += branch.hits;
      if (!example && branch.example) example = [i, ...branch.example];
    }
    return { total, hits, example };
  }

  for (const model of models) {
    (Experiments[model.id] ||= []).push({
      name: model.name,
      tier: model.tier,
      play: ({ E, stage, solution, feedback }) => {
        const labels = model.labels || ["Fox", "Owl"];
        const emojis = ["🦊", "🦉"];
        let state = model.initial,
          at = [0, 0],
          trace = [];
        const props = E("div", { class: "model-state" });
        const line = E("p", {
          class: "schedule-trace",
          "aria-label": "Step history",
        });
        const stats = E("output", { class: "schedule-counts" });
        const cards = labels.map((label, i) =>
          E(
            "button",
            {
              class: "schedule-actor",
              onclick: () => {
                const next = model.actors[i][at[i]];
                if (!next) return;
                state = next.change(state);
                at[i]++;
                trace.push(emojis[i]);
                paint();
              },
            },
            [
              E("span", { text: emojis[i] }),
              E("strong", { text: label }),
              E("small"),
            ],
          ),
        );
        function paint(silent) {
          props.replaceChildren(
            ...model
              .show(state)
              .map(([key, value]) =>
                E("div", {}, [
                  E("small", { text: key }),
                  E("strong", { text: String(value) }),
                ]),
              ),
          );
          line.textContent = trace.length
            ? trace.join(" → ")
            : "Pick who moves first.";
          cards.forEach((card, i) => {
            const next = model.actors[i][at[i]];
            card.disabled = !next;
            card.lastChild.textContent = next?.text || "Finished";
          });
          const { total, hits, example } = completions(model, state, at);
          const won = cards.every((card) => card.disabled) && model.goal(state);
          if (!silent) {
            if (won) LessonKit.B.sfx?.win();
            else if (!example) LessonKit.B.sfx?.boing();
            else LessonKit.B.sfx?.pop();
          }
          stats.textContent =
            hits + " of " + total + " possible endings reach the goal";
          feedback.textContent = won
            ? "★ " + model.idea
            : example
              ? "Tap an actor to take its next step."
              : "This order can no longer reach the goal. Start over to try another.";
          solution(
            won
              ? model.idea
              : example
                ? example.map((i) => labels[i]).join(" → ") + "\n" + model.idea
                : "Start over to try a different order.\n" + model.idea,
          );
        }
        stage.append(
          E("h2", { text: model.story }),
          props,
          E("div", { class: "choices schedule-actors" }, cards),
          line,
          stats,
          E("button", {
            text: "↺ Replay",
            onclick: () => {
              state = model.initial;
              at = [0, 0];
              trace = [];
              paint();
            },
          }),
        );
        paint(true);
      },
    });
  }
})();
