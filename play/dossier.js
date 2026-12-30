// Every test exposes one column of the table of possible explanations.
// Live Elimination Lens SVG narrows possibilities as clues are opened.
(() => {
  const { shape } = LessonKit;
  const cases = [
    [
      "law",
      "Separate the two park questions",
      "🌳",
      "A new sign lets bikes into the park only if they are pushed. An adult writes that a bike was pushed through the gate.",
      [
        "The bike was pushed",
        "The bike was ridden",
        "The object was a scooter",
      ],
      [
        [
          "Read the rule",
          ["Pushing allowed", "Pushing allowed", "Pushing allowed"],
        ],
        ["Look at the object", ["Bike", "Bike", "Scooter"]],
        [
          "Review the gate sketch",
          ["Rider walking", "Rider sitting", "Rider walking"],
        ],
      ],
      "Check which object the rule covers, then check what a witness actually saw. The statement and the gate sketch are distinct pieces of evidence.",
      "hs",
    ],
    [
      "law",
      "Test whether a precedent fits",
      "⚖️",
      "Yesterday’s park decision covered a carried toy with wheels. Today’s record lists changes to the situation.",
      ["Same facts that mattered", "Rode into park", "Toy without wheels"],
      [
        ["Check the color", ["Blue", "Blue", "Blue"]],
        ["Read how it entered", ["Carried", "Ridden", "Carried"]],
        ["Look for wheels", ["Two", "Two", "None"]],
      ],
      "A decision about a toy with wheels can help only after comparing the facts that mattered under that rule.",
      "hs",
    ],
    [
      "writing",
      "Choose a source that resolves a dispute",
      "📚",
      "Two sources disagree about when the seedlings were measured. Find what the notes can establish.",
      [
        "Both measured Monday",
        "One measured Tuesday",
        "The notebook has no date",
      ],
      [
        ["Look at photos", ["Seedlings", "Seedlings", "Seedlings"]],
        [
          "Read the calendar marks",
          ["Monday and Monday", "Monday and Tuesday", "No marks"],
        ],
      ],
      "A date record can resolve when a measurement took place. A photo of seedlings alone does not establish the date.",
      "7-12",
    ],
    [
      "writing",
      "Distinguish plot from motive",
      "🔎",
      "A story ends with the fox closing a gate. Look for a clue that distinguishes the motives.",
      ["Keep the chicks inside", "Keep rain outside", "No motive given"],
      [
        [
          "Read the final action",
          ["Closed the gate", "Closed the gate", "Closed the gate"],
        ],
        [
          "Read the fox’s words",
          [
            "The chicks may wander.",
            "The rain may come in.",
            "The fox says nothing.",
          ],
        ],
      ],
      "An action can fit several interpretations. Quote or paraphrase a detail that supports the particular inference.",
      "7-12",
    ],
    [
      "medicine",
      "Distinguish model functions",
      "🧸",
      "A model lung and a model pump make different changes to toy blood counters. Check both stages.",
      ["Adds oxygen only", "Moves counters only", "Does both"],
      [
        ["Follow the counters", ["Stay", "Move", "Move"]],
        ["Check blue oxygen dots", ["Increase", "Stay", "Increase"]],
      ],
      "Movement and gas exchange are different functions. The observations distinguish which functions the model shows.",
      "7-12",
    ],
    [
      "biology",
      "Separate growth from movement",
      "🌿",
      "A plant reached one grid square higher. Find out what changed.",
      ["Stem grew", "Pot moved up", "Both happened"],
      [
        ["Measure stem length", ["Longer", "Same", "Longer"]],
        ["Measure height of pot", ["Same", "Higher", "Higher"]],
      ],
      "A single height reading mixes the plant’s own growth with movement of the pot. Track both quantities.",
      "3-6",
    ],
    [
      "vision",
      "Disambiguate an object from two views",
      "🔍",
      "A camera sees a shadow. Two solids can look the same in one view.",
      ["Sphere", "Cylinder", "Cube"],
      [
        ["Front silhouette", ["Circle", "Rectangle", "Square"]],
        ["Top silhouette", ["Circle", "Circle", "Square"]],
      ],
      "A view loses depth. Comparing views can rule out shapes that share one silhouette in this model.",
      "7-12",
    ],
    [
      "cad",
      "Identify a solid operation",
      "🧊",
      "A new solid uses two shapes with a shared region. Probe the result at three places.",
      ["Union", "Intersection", "A minus B"],
      [
        ["Probe shared region", ["Solid", "Solid", "Empty"]],
        ["Probe A only", ["Solid", "Empty", "Solid"]],
        ["Probe B only", ["Solid", "Empty", "Empty"]],
      ],
      "Union keeps either shape, intersection keeps their overlap, and difference removes the second shape from the first.",
      "hs",
    ],
    [
      "computation",
      "Distinguish language recognizers",
      "🚦",
      "A hidden machine accepts words using one of three rules. Send short words to learn which rule it uses.",
      ["Ends in A", "Begins in A", "An even number of A’s"],
      [
        ["Send AB", ["Reject", "Accept", "Reject"]],
        ["Send BA", ["Accept", "Reject", "Reject"]],
        ["Send A", ["Accept", "Accept", "Reject"]],
        ["Send AA", ["Accept", "Accept", "Accept"]],
      ],
      "A distinguishing input gives different outputs for two candidate rules. Inputs that all rules agree on teach you nothing about which rule this is.",
      "ug",
    ],
    [
      "learning",
      "Select a revealing validation example",
      "🐾",
      "Three simple classifiers agree on some toys. Find out which rule the hidden model learned.",
      ["Uses stripes", "Uses size", "Uses both"],
      [
        ["Big and striped", ["Yes", "Yes", "Yes"]],
        ["Small and striped", ["Yes", "No", "No"]],
        ["Big without stripes", ["No", "Yes", "No"]],
      ],
      "Examples near a disagreement distinguish models better than repeating examples all three classify alike.",
      "hs",
    ],
    [
      "systems",
      "Diagnose the toy task’s wait",
      "🍳",
      "A kitchen task stopped moving. Check where its wait fits in the diagram.",
      ["Waiting for the oven", "Waiting for a spoon lock", "Ran to completion"],
      [
        ["Task is in the queue", ["Yes", "Yes", "No"]],
        ["Oven finish signal arrived", ["No", "Yes", "Yes"]],
        ["Other task holds the spoon", ["No", "Yes", "No"]],
      ],
      "A completed job and a blocked job both stop running. A resource state can explain a specific blocked wait.",
      "hs",
    ],
    [
      "physics",
      "Distinguish speed from acceleration",
      "🛷",
      "A sled moves to the right. Read two distances measured in equal time intervals.",
      ["Speeding up", "Constant speed", "Slowing down"],
      [
        [
          "First and second trip lengths",
          ["One then two", "Two then two", "Two then one"],
        ],
        ["Direction of travel", ["Right", "Right", "Right"]],
      ],
      "Equal time intervals let you compare distance directly. The same direction does not tell you whether speed changes.",
      "7-12",
    ],
  ];

  for (const [id, name, emoji, prompt, hypotheses, probes, idea, tier] of cases) {
    (Experiments[id] ||= []).push({
      name,
      tier,
      play: ({ B, E, stage, solution, feedback }, round) => {
        const hidden = round % hypotheses.length;
        const findings = new Map();
        const lensSvg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
        lensSvg.setAttribute("viewBox", "0 0 600 72");
        lensSvg.setAttribute("role", "img");
        lensSvg.setAttribute("aria-label", "Suspect elimination lens");
        lensSvg.style.width = "100%";
        lensSvg.style.height = "min(10.5dvh, 72px)";

        const readers = E("div", { class: "choices dossier-clues" });
        const notes = E("p", {
          class: "case-note",
          role: "status",
          text: "1. Open clues above · 2. Pick the only remaining explanation.",
        });
        const choices = E("div", { class: "choices dossier-answers" });
        const possible = (i) =>
          [...findings].every(
            ([probe, value]) => probes[probe][1][i] === value,
          );
        const informativeCount = probes.filter(([, vals]) =>
          vals.some((v) => v !== vals[hidden]),
        ).length;

        function paintLens() {
          lensSvg.replaceChildren();
          hypotheses.forEach((h, i) => {
            const ok = possible(i);
            const x = 32 + i * 186;
            shape(lensSvg, "rect", {
              x,
              y: 12,
              width: 164,
              height: 48,
              rx: 12,
              fill: ok ? "#D4F3E0" : "var(--surface-low)",
              stroke: ok ? "#15803d" : "#cbd5e1",
              "stroke-width": 2,
              "stroke-dasharray": ok ? "none" : "5 4",
              opacity: ok ? 1 : 0.5,
            });
            shape(
              lensSvg,
              "text",
              {
                x: x + 82,
                y: 40,
                "text-anchor": "middle",
                "font-size": 12,
                "font-weight": 800,
                fill: ok ? "#0f4d27" : "var(--muted)",
              },
              (ok ? "✓ " : "✕ ") + (h.length > 18 ? h.slice(0, 17) + "…" : h),
            );
          });
        }

        for (const [i, [label, answers]] of probes.entries()) {
          readers.append(
            E(
              "button",
              {
                onclick: (e) => {
                  findings.set(i, answers[hidden]);
                  e.currentTarget.setAttribute("aria-pressed", "true");
                  B.sfx?.pop();
                  notes.textContent = [...findings]
                    .map(([j, value]) => probes[j][0] + " → " + value)
                    .join(" · ");
                  paint();
                },
              },
              [
                E("span", { "aria-hidden": "true", text: emoji }),
                E("small", { text: label }),
              ],
            ),
          );
        }

        function paint() {
          paintLens();
          const remaining = hypotheses.filter((_, i) => possible(i));
          for (const [i, button] of [...choices.children].entries()) {
            button.classList.toggle("eliminated", !possible(i));
            button.setAttribute(
              "aria-label",
              hypotheses[i] + (possible(i) ? "" : " · ruled out"),
            );
          }
          feedback.textContent =
            remaining.length === 1
              ? "One explanation survives! Tap it below."
              : remaining.length + " explanations still fit — open another clue.";
        }

        hypotheses.forEach((hypothesis, i) =>
          choices.append(
            E("button", {
              text: hypothesis,
              onclick: (e) => {
                if (
                  possible(i) &&
                  hypotheses.filter((_, j) => possible(j)).length === 1
                ) {
                  e.currentTarget.classList.add("won");
                  const bonus =
                    findings.size <= informativeCount ? " (Minimal probes!) " : " ";
                  feedback.textContent = "★" + bonus + idea;
                  B.sfx?.win();
                } else {
                  B.sfx?.boing();
                  feedback.textContent = possible(i)
                    ? "Open a clue that rules out the other explanations first!"
                    : "One of the clues already ruled that out.";
                }
              },
            }),
          ),
        );

        stage.append(E("h2", { text: prompt }), lensSvg, readers, notes, choices);
        solution(
          hypotheses[hidden] +
            "\n" +
            probes
              .filter(([, values]) => values.some((v) => v !== values[hidden]))
              .map(([label, values]) => label + " · " + values[hidden])
              .join("\n") +
            "\n" +
            idea,
        );
        paint();
      },
    });
  }
})();
