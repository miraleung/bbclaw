// Search the small model before each round. A solution is a replayable list
// of operations from the displayed start, including any intermediate states.
// Diagnostic error hooks keep tricky actions clickable so learners see *why* mistakes fail.
(() => {
  const key = JSON.stringify;
  function solve(start, actions, goal) {
    const queue = [{ state: start, path: [] }],
      seen = new Set([key(start)]);
    for (let head = 0; head < queue.length; head++) {
      const { state, path } = queue[head];
      if (goal(state)) return path;
      for (let i = 0; i < actions.length; i++) {
        const next = actions[i].run(state);
        if (!next || seen.has(key(next))) continue;
        seen.add(key(next));
        queue.push({ state: next, path: [...path, i] });
      }
    }
    throw Error("No path to the chapter goal");
  }

  function chapter(id, name, tier, make) {
    (Experiments[id] ||= []).push({
      name,
      tier,
      play: ({ B, E, stage, solution, feedback }, round) => {
        const { start, actions, goal, prompt, view, idea } = make(round);
        const path = solve(start, actions, goal);
        let state = start,
          history = [];
        const display = E("div", {
            class: "model-state",
            "aria-live": "polite",
          }),
          tray = E("div", { class: "choices model-actors" });
        const buttons = actions.map((action) =>
          E(
            "button",
            {
              onclick: () => {
                if (goal(state)) return;
                const next = action.run(state);
                if (!next) {
                  if (action.failMsg) {
                    B.sfx?.boing();
                    feedback.textContent = action.failMsg(state);
                  }
                  return;
                }
                history.push(state);
                state = next;
                paint();
                if (goal(state)) B.sfx?.win();
                else B.sfx?.pop();
              },
            },
            [
              E("span", { text: action.icon }),
              E("small", { text: action.name }),
            ],
          ),
        );
        tray.append(...buttons);
        const undo = E("button", {
          text: "↶ One step back",
          onclick: () => {
            if (history.length) {
              state = history.pop();
              B.sfx?.whoosh();
              paint();
            }
          },
        });
        const restart = E("button", {
          text: "↺ Start over",
          onclick: () => {
            state = start;
            history = [];
            B.sfx?.whoosh();
            paint();
          },
        });
        function paint() {
          display.replaceChildren(
            ...view(state).map(([label, value]) =>
              E("div", {}, [
                E("small", { text: label }),
                E("strong", { text: String(value) }),
              ]),
            ),
          );
          const success = goal(state);
          buttons.forEach(
            (b, i) =>
              (b.disabled =
                success || (!actions[i].failMsg && !actions[i].run(state))),
          );
          feedback.textContent = success
            ? "★ " + idea
            : buttons.every((b) => b.disabled)
              ? "That path has ended. Go back one step."
              : "Tap an action below to step the state machine.";
          undo.disabled = restart.disabled = !history.length;
        }
        stage.append(
          E("h2", { text: prompt }),
          display,
          tray,
          E("div", { class: "controls center" }, [undo, restart]),
        );
        solution(
          path.map((a, i) => i + 1 + ". " + actions[a].name).join("\n") +
            "\n" +
            idea,
        );
        paint();
      },
    });
  }

  const act = (icon, name, run, failMsg) => ({ icon, name, run, failMsg });

  chapter("distributed", "Mail with a memory", "hs", (round) => {
    const writes = 1 + (round % 3);
    return {
      start: [0, 0, 0],
      prompt: "Put version " + writes + " at both houses. Carry it by letter.",
      actions: [
        act(
          "🦊",
          "Draw at Fox",
          ([a, b, m]) => a < writes && [a + 1, b, m],
          () => `Fox already has version ${writes}! Send a copy to Owl next.`,
        ),
        act(
          "✉️",
          "Send a copy",
          ([a, b, m]) => a > 0 && m === 0 && [a, b, a],
          ([a, , m]) =>
            a === 0
              ? "Nothing new at Fox yet — tap Draw at Fox first!"
              : `Version ${m} is already in flight! Tap Open at Owl to deliver it.`,
        ),
        act(
          "🦉",
          "Open at Owl",
          ([a, b, m]) => m > 0 && [a, m, 0],
          () => "No letter in the mailbox yet — draw at Fox, then tap Send a copy!",
        ),
      ],
      view: ([a, b, m]) => [
        ["🦊 Fox", a],
        ["✉️ In flight", m || "—"],
        ["🦉 Owl", b],
      ],
      goal: ([a, b, m]) => a === writes && b === a && !m,
      idea: "The envelope freezes the version at send time. Later edits must travel in another envelope.",
    };
  });

  chapter("distributed", "A consistent snapshot", "ms", () => ({
    start: [2, 0, 0, null, null],
    prompt: "Send a token, then take a picture with one token still in flight.",
    actions: [
      act(
        "📮",
        "Send token",
        ([a, b, m, s, t]) => a > 0 && s === null && [a - 1, b, m + 1, s, t],
      ),
      act(
        "📥",
        "Deliver token",
        ([a, b, m, s, t]) => m > 0 && s === null && [a, b + 1, m - 1, s, t],
      ),
      act(
        "📷",
        "Record the houses",
        ([a, b, m, s, t]) => s === null && [a, b, m, [a, b], t],
      ),
      act(
        "✉️",
        "Record the channel",
        ([a, b, m, s, t]) => s !== null && t === null && [a, b, m, s, m],
      ),
    ],
    view: ([a, b, m, s, t]) => [
      ["House A", a],
      ["In flight", m],
      ["House B", b],
      ["Photo", s ? `${s.join(" + ")} + ${t ?? "?"}` : "—"],
    ],
    goal: ([a, b, m, s, t]) => s !== null && t === 1 && s[0] + s[1] + t === 2,
    idea: "The houses alone can miss a token. This frozen snapshot includes the messages between them.",
  }));

  chapter("backend", "Retry without paying twice", "ug", (round) => {
    const amount = 1 + (round % 3);
    return {
      start: [0, false, false, 0],
      prompt:
        "Deliver the same order twice. Charge exactly " + amount + " coins.",
      actions: [
        act(
          "🎫",
          "Send ticket",
          ([c, p, seen, n]) => !p && n < 2 && [c, true, seen, n],
          ([, p]) =>
            p ? "Ticket already in flight! Serve it or return its receipt." : "Both deliveries already finished!",
        ),
        act(
          "📋",
          "Record and serve",
          ([c, p, seen, n]) => p && !seen && [c + amount, false, true, n + 1],
          ([, p, seen]) =>
            !p
              ? "Send a ticket first!"
              : seen
                ? "⚠️ Already charged! Charging again would double-charge — tap Return saved receipt!"
                : "",
        ),
        act(
          "🧾",
          "Return saved receipt",
          ([c, p, seen, n]) => p && seen && [c, false, seen, n + 1],
          ([, p, seen]) =>
            !p
              ? "Send a ticket first!"
              : !seen
                ? "No saved receipt yet — tap Record and serve first!"
                : "",
        ),
      ],
      view: ([c, p, seen, n]) => [
        ["Coins", c],
        ["Ticket", p ? "📨" : "—"],
        ["Ledger", seen ? "✓" : "—"],
        ["Replies", n],
      ],
      goal: ([c, , , n]) => c === amount && n === 2,
      idea: "A stable request ID lets a retry find the first result. Recording the charge and its receipt together matters.",
    };
  });

  chapter("systems", "A safe lock order", "ug", () => ({
    start: [0, 0],
    prompt: "Help both cooks finish. Each needs the spoon first, then the pan.",
    actions: [0, 1].map((who) =>
      act(
        who ? "🐼" : "🦊",
        who ? "Advance Panda" : "Advance Fox",
        (state) => {
          const n = state[who],
            other = state[1 - who];
          if (n === 3 || (n === 0 && [1, 2].includes(other))) return null;
          const next = [...state];
          next[who]++;
          return next;
        },
        (state) => {
          const n = state[who];
          if (n === 3) return (who ? "Panda" : "Fox") + " is already served!";
          return `Blocked safely! The spoon is held by ${who ? "Fox" : "Panda"} — waiting here avoids deadlock!`;
        },
      ),
    ),
    view: (s) =>
      s.map((v, i) => [
        i ? "🐼 Panda" : "🦊 Fox",
        ["Waiting", "🥄 Spoon", "🥄 🍳 Both", "✓ Served"][v],
      ]),
    goal: (s) => s.every((v) => v === 3),
    idea: "Both tasks acquire resources in the same order. Neither can hold the pan while waiting for the spoon.",
  }));

  chapter("systems", "Copy the page on its first write", "ms", (round) => {
    const target = 2 + (round % 2);
    return {
      start: [1, 1, true],
      prompt:
        "Let Panda change its page to " +
        target +
        ". Fox must keep page value 1.",
      actions: [
        act("📄", "Copy page", ([a, b, s]) => s && [a, b, false]),
        act(
          "🖍️",
          "Edit Panda page",
          ([a, b, s]) => b < target && [s ? a + 1 : a, b + 1, s],
        ),
      ],
      view: ([a, b, s]) => [
        ["🦊 Fox", a],
        ["Memory", s ? "One shared page" : "Two pages"],
        ["🐼 Panda", b],
      ],
      goal: ([a, b, s]) => a === 1 && b === target && !s,
      idea: "Sharing saves space until the first write. Copy before that write so the other reader keeps its original value.",
    };
  });

  chapter("linux", "Follow the file tree", "7-12", (round) => {
    const names = ["/", "home", "pictures", "fox.png", "school", "notes.txt"],
      parent = [-1, 0, 1, 2, 0, 4],
      target = round % 2 ? 3 : 5,
      start = round % 2 ? 5 : 3;
    return {
      start: [start],
      prompt:
        "Walk from " +
        names[start] +
        " to " +
        names[target] +
        " through the tree.",
      actions: [
        act("⬆️", "Parent", ([i]) => (parent[i] >= 0 ? [parent[i]] : null)),
        ...names
          .slice(1)
          .map((n, k) =>
            act(k === 2 || k === 4 ? "📄" : "📂", n, ([i]) =>
              parent[k + 1] === i ? [k + 1] : null,
            ),
          ),
      ],
      view: ([i]) => {
        let p = i,
          path = [];
        while (p > 0) {
          path.unshift(names[p]);
          p = parent[p];
        }
        return [
          ["Here", "/" + path.join("/")],
          ["Find", names[target]],
        ];
      },
      goal: ([i]) => i === target,
      idea: "A path is a sequence of directory entries. Moving to a parent removes the final component.",
    };
  });

  chapter("computation", "Parenthesis machine", "hs", (round) => {
    const input = ["(())", "()()", "(()())"][round % 3];
    return {
      start: [0, 0],
      prompt:
        "Read " + input + " from left to right. Finish with an empty stack.",
      actions: [
        act(
          "📥",
          "Push for (",
          ([i, s]) => input[i] === "(" && [i + 1, s + 1],
          ([i]) =>
            `Next symbol is '${input[i] || "end"}' — you can't Push for ( right now!`,
        ),
        act(
          "📤",
          "Pop for )",
          ([i, s]) => input[i] === ")" && s > 0 && [i + 1, s - 1],
          ([i, s]) =>
            s === 0
              ? "⚠️ Pop on empty stack → Rejected! Push '(' first."
              : `Next symbol is '${input[i] || "end"}' — match it with Push (!`,
        ),
      ],
      view: ([i, s]) => [
        ["Read", input.slice(0, i) || "—"],
        ["Next", input.slice(i) || "✓"],
        ["Stack", "🟨".repeat(s) || "Empty"],
      ],
      goal: ([i, s]) => i === input.length && s === 0,
      idea: "The stack counts unmatched openings. Reject on an empty pop or a nonempty stack at the end.",
    };
  });

  chapter("computation", "Build a word for two rules", "ug", (round) => {
    const length = 3 + (round % 3);
    return {
      start: [""],
      prompt:
        "Make " +
        length +
        " beads. End in blue. Use red beads in pairs, with at least one pair.",
      actions: ["🔴", "🔵"].map((s, i) =>
        act(
          s,
          i ? "Blue bead" : "Red bead",
          ([word]) => word.length < length && [word + (i ? "B" : "R")],
        ),
      ),
      view: ([word]) => [
        ["Beads", word.replaceAll("B", "🔵").replaceAll("R", "🔴") || "—"],
        ["Red count", (word.match(/R/g) || []).length],
        ["Last bead", word.at(-1) || "—"],
      ],
      goal: ([w]) =>
        w.length === length &&
        w.endsWith("B") &&
        (w.match(/R/g) || []).length % 2 === 0 &&
        w.includes("R"),
      idea: "Two small machines can read the same word. Their pair of states remembers red parity and the final color. Use at least one red pair in this game.",
    };
  });

  chapter("boolean", "Trace a family rule", "7-12", (round) => {
    const names = ["Owl", "Kit", "Pip", "Dot", "Ash", "Bee"],
      steps = 2 + (round % 3);
    return {
      start: [0, 0],
      prompt:
        "Starting at Owl, prove that " + names[steps] + " is a descendant.",
      actions: [
        act(
          "🐣",
          "Follow one child",
          ([i, n]) => i < 5 && [i + 1, n + 1],
          () => "Reached the end of the family chain!",
        ),
        act(
          "🔙",
          "Try from Owl",
          ([i]) => i > 0 && [0, 0],
          () => "Already at Owl (root)!",
        ),
      ],
      view: ([i, n]) => [
        ["Parent facts", names.join(" → ")],
        ["Current", names[i]],
        ["Links used", n],
      ],
      goal: ([i]) => i === steps,
      idea: "Descendant is recursive. One parent fact proves a child link. Chaining a proved link with another parent fact extends the proof.",
    };
  });

  chapter("algorithms", "A tiny Hanoi tower", "7-12", (round) => {
    const n = round % 2 ? 3 : 2,
      start = Array(n).fill(0);
    const actions = [];
    for (let a = 0; a < 3; a++)
      for (let b = 0; b < 3; b++)
        if (a !== b)
          actions.push(
            act("🟣", "ABC"[a] + " → " + "ABC"[b], (state) => {
              const top = state.indexOf(a),
                dest = state.indexOf(b);
              if (top < 0 || (dest >= 0 && dest < top)) return null;
              const next = [...state];
              next[top] = b;
              return next;
            }),
          );
    return {
      start,
      actions,
      prompt:
        "Move the whole tower to C. Only smaller rings can land on bigger rings.",
      view: (s) =>
        [0, 1, 2].map((post) => [
          "Post " + "ABC"[post],
          s
            .map((at, i) => (at === post ? "●".repeat(i + 1) : ""))
            .filter(Boolean)
            .reverse()
            .join("\n") || "·",
        ]),
      goal: (s) => s.every((p) => p === 2),
      idea: "Park the smaller tower, move the big ring, then bring the smaller tower back. Each extra ring doubles the previous move count and adds one.",
    };
  });

  chapter("geometry_lab", "Measure with two jugs", "7-12", (round) => {
    const target = [1, 2, 4][round % 3];
    return {
      start: [0, 0],
      prompt:
        "Measure exactly " +
        target +
        " cups in one jug. The jugs hold three and five.",
      actions: [
        act("🚰", "Fill small", ([a, b]) => a !== 3 && [3, b]),
        act("🚰", "Fill big", ([a, b]) => b !== 5 && [a, 5]),
        act("💧", "Empty small", ([a, b]) => a !== 0 && [0, b]),
        act("💧", "Empty big", ([a, b]) => b !== 0 && [a, 0]),
        act("→", "Small to big", ([a, b]) => {
          const k = Math.min(a, 5 - b);
          return k > 0 && [a - k, b + k];
        }),
        act("←", "Big to small", ([a, b]) => {
          const k = Math.min(b, 3 - a);
          return k > 0 && [a + k, b - k];
        }),
      ],
      view: ([a, b]) => [
        ["Three-cup jug", "💧".repeat(a) || "Empty"],
        ["Five-cup jug", "💧".repeat(b) || "Empty"],
      ],
      goal: (s) => s.includes(target),
      idea: "Each fill, empty or pour changes a pair of integer coordinates. A shortest move sequence is a shortest path through these states.",
    };
  });
})();
