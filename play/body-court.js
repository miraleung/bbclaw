(() => {
  const { svg, shape } = LessonKit;
  const organs = [
    {
      name: "Body",
      icon: "🧍",
      xy: [72, 134],
      why: "The tissues take up some oxygen. Blood returns toward the right atrium.",
    },
    {
      name: "Right atrium",
      icon: "🟣",
      xy: [211, 195],
      why: "The right atrium receives blood returning from the body.",
    },
    {
      name: "Right ventricle",
      icon: "🟣",
      xy: [211, 83],
      why: "The right ventricle sends blood to the lungs.",
    },
    {
      name: "Lungs",
      icon: "🫁",
      xy: [353, 40],
      why: "At the lungs, blood picks up oxygen and releases carbon dioxide.",
    },
    {
      name: "Left atrium",
      icon: "🔴",
      xy: [495, 83],
      why: "The left atrium receives blood from the lungs.",
    },
    {
      name: "Left ventricle",
      icon: "🔴",
      xy: [495, 195],
      why: "The left ventricle pumps blood toward the body tissues.",
    },
  ];
  const circulation = [
    ["medicine", "A drop reaches the lungs", 1, 3, "3-6"],
    ["medicine", "From the lungs to the body", 3, 0, "3-6"],
    ["medicine", "Trace one circuit of blood", 0, 0, "7-12"],
    ["biology", "Exchange oxygen at two stops", 2, 0, "7-12"],
  ];
  for (const [id, name, start, target, tier] of circulation) {
    (Experiments[id] ||= []).push({
      name,
      tier,
      play: ({ B, E, stage, solution, feedback }) => {
        let at = start,
          traveled = 0;
        const graph = svg("Tap the next stop to move a drop of blood");
        graph.setAttribute("viewBox", "0 0 580 265");
        graph.classList.add("circulation-map");
        const blood = E("output", {
          class: "circulation-label",
          "aria-live": "polite",
        });
        const graphNodes = [];
        for (const [i, organ] of organs.entries()) {
          const [x, y] = organ.xy,
            [nx, ny] = organs[(i + 1) % organs.length].xy;
          const length = Math.hypot(nx - x, ny - y),
            ux = (nx - x) / length,
            uy = (ny - y) / length;
          const ex = nx - 39 * ux,
            ey = ny - 39 * uy;
          shape(graph, "line", {
            x1: x,
            y1: y,
            x2: ex,
            y2: ey,
            stroke: i >= 3 ? "#bc5e63" : "#8673b0",
            "stroke-width": 6,
            "stroke-linecap": "round",
          });
          shape(graph, "polygon", {
            points: [
              [ex, ey],
              [ex - 14 * ux + 7 * uy, ey - 14 * uy - 7 * ux],
              [ex - 14 * ux - 7 * uy, ey - 14 * uy + 7 * ux],
            ]
              .map((p) => p.join(","))
              .join(" "),
            fill: i >= 3 ? "#bc5e63" : "#8673b0",
          });
        }
        organs.forEach(({ name, icon, xy: [x, y] }, i) => {
          const group = shape(graph, "g", {
            role: "button",
            tabindex: 0,
            "aria-label": name,
            class: "circulation-stop",
          });
          if (i === target) {
            shape(group, "circle", {
              cx: x,
              cy: y,
              r: 40,
              fill: "none",
              stroke: "#d97706",
              "stroke-width": 3,
              "stroke-dasharray": "6 4",
            });
          }
          shape(group, "circle", {
            cx: x,
            cy: y,
            r: 34,
            fill: "#fff0d4",
            stroke: "#ae8176",
            "stroke-width": 2,
          });
          shape(
            group,
            "text",
            { x, y: y + 11, "text-anchor": "middle", "font-size": 30 },
            icon,
          );
          shape(
            group,
            "text",
            { x, y: y + 55, "text-anchor": "middle", "font-size": 14 },
            name,
          );
          const click = () => {
            if (traveled && at === target) return;
            if (i !== (at + 1) % organs.length) {
              B.sfx?.boing();
              feedback.textContent =
                "Follow the arrow out of " +
                organs[at].name.toLowerCase() +
                ".";
              return;
            }
            at = i;
            traveled++;
            paint();
            if (traveled && at === target) B.sfx?.win();
            else B.sfx?.pop();
          };
          group.onclick = click;
          group.onkeydown = (e) => {
            if (["Enter", " "].includes(e.key)) {
              e.preventDefault();
              click();
            }
          };
          graphNodes.push(group);
        });
        function paint() {
          graphNodes.forEach((group, i) =>
            group.classList.toggle("current-stop", i === at),
          );
          blood.textContent =
            "🩸 " +
            organs[at].name +
            " · " +
            (at >= 3 ? "More oxygen" : "Less oxygen");
          feedback.textContent =
            (traveled && at === target ? "★ " : "") + organs[at].why;
        }
        const route = [start];
        do {
          route.push((route.at(-1) + 1) % organs.length);
        } while (route.at(-1) !== target);
        solution(
          route.map((i) => organs[i].name).join(" → ") +
            "\nThe vessels and heart valves keep blood moving in a circuit.",
        );
        stage.append(
          E("h2", {
            text:
              "Move the drop from " +
              organs[start].name.toLowerCase() +
              " " +
              (start === target
                ? "and back again."
                : "to " + organs[target].name.toLowerCase() + "."),
          }),
          graph,
          blood,
          E("button", {
            text: "↺ Start over",
            onclick: () => {
              at = start;
              traveled = 0;
              B.sfx?.whoosh();
              paint();
            },
          }),
        );
        paint();
      },
    });
  }

  const buildings = [
    ["📜", "Congress", "Makes federal laws."],
    [
      "🏛️",
      "District court",
      "Receives evidence, finds facts, and applies law in a federal trial.",
    ],
    [
      "📁",
      "Court of appeals",
      "Reviews claimed errors using the record from the earlier proceedings.",
    ],
    [
      "⚖️",
      "Supreme Court",
      "Decides selected appeals and certain other cases.",
    ],
  ];
  const matters = [
    [
      "Where a federal trial starts",
      "Testimony and photos have to be heard for the first time in a federal civil case.",
      1,
      "A district court conducts the trial and applies the law to the facts.",
      "7-12",
    ],
    [
      "Send the appeal to the right court",
      "After a federal district court trial, one side claims that the judge applied the wrong rule. Where does its ordinary appeal go?",
      2,
      "The court of appeals reviews the record and the legal arguments.",
      "hs",
    ],
    [
      "Make a federal law",
      "A proposal would create a new national rule. Which of these institutions debates and votes on the bill?",
      0,
      "Congress considers and votes on federal bills. A bill typically must pass both chambers and be presented to the president.",
      "7-12",
    ],
    [
      "Ask for review at the top",
      "Two federal appeals courts interpreted a federal rule differently. A party asks the highest federal court to review its case.",
      3,
      "The Supreme Court chooses whether to hear most cases that parties ask it to review.",
      "hs",
    ],
  ];
  for (const [name, prompt, target, idea, tier] of matters) {
    (Experiments.law ||= []).push({
      name,
      tier,
      play: ({ B, E, stage, solution, feedback }) => {
        const flowSvg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
        flowSvg.setAttribute("viewBox", "0 0 600 84");
        flowSvg.setAttribute("role", "img");
        flowSvg.setAttribute("aria-label", "Federal case journey flowchart");
        flowSvg.style.width = "100%";
        flowSvg.style.height = "min(12dvh, 82px)";

        function paintFlow(pickedIdx) {
          flowSvg.replaceChildren();
          const steps = [
            ["📜 Bill", 75],
            ["🏛️ Trial", 225],
            ["📁 Appeal", 375],
            ["⚖️ Top Review", 525],
          ];
          for (let i = 0; i < 3; i++) {
            shape(flowSvg, "line", { x1: steps[i][1] + 45, y1: 42, x2: steps[i + 1][1] - 45, y2: 42, stroke: "var(--line-strong)", "stroke-width": 3 });
          }
          steps.forEach(([lbl, cx], i) => {
            const hit = pickedIdx === i && i === target;
            const miss = pickedIdx === i && i !== target;
            shape(flowSvg, "rect", {
              x: cx - 50,
              y: 18,
              width: 100,
              height: 48,
              rx: 12,
              fill: hit ? "#D4F3E0" : miss ? "#fee2e2" : "var(--surface-low)",
              stroke: hit ? "#15803d" : miss ? "#dc2626" : "var(--line)",
              "stroke-width": 2.2,
            });
            shape(flowSvg, "text", { x: cx, y: 46, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--ink)" }, lbl);
          });
        }

        const scene = E("div", { class: "courthouse-map" });
        buildings.forEach(([symbol, label, clue], i) => {
          scene.append(
            E(
              "button",
              {
                onclick: (e) => {
                  for (const b of scene.children) {
                    b.setAttribute("aria-pressed", String(b === e.currentTarget));
                    b.classList.remove("won");
                  }
                  paintFlow(i);
                  if (i === target) {
                    e.currentTarget.classList.add("won");
                    feedback.textContent = "★ " + idea;
                    B.sfx?.win();
                  } else {
                    feedback.textContent =
                      clue + " Look for the building whose job fits this step!";
                    B.sfx?.boing();
                  }
                },
              },
              [
                E("span", { "aria-hidden": "true", text: symbol }),
                E("strong", { text: label }),
              ],
            ),
          );
        });
        paintFlow(-1);
        stage.append(E("h2", { text: prompt }), flowSvg, scene);
        feedback.textContent = "Tap a building to test its role in the case journey.";
        solution(buildings[target][1] + "\n" + idea);
      },
    });
  }
})();
