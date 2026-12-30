(() => {
  const { svg, shape } = LessonKit;
  function tap(node, action) {
    node.setAttribute("role", "button");
    node.setAttribute("tabindex", "0");
    node.onclick = action;
    node.onkeydown = (e) => {
      if (e.key !== "Enter" && e.key !== " ") return;
      e.preventDefault();
      action();
    };
  }

  const breathLessons = [
    [
      "medicine",
      "Pull the diaphragm down",
      "Pull down and let air flow in.",
      "inhale",
      "3-6",
    ],
    [
      "medicine",
      "Follow the air back out",
      "Let the chest get smaller and send air out.",
      "exhale",
      "3-6",
    ],
    [
      "medicine",
      "Pressure before air moves",
      "Raise the pressure while the model airway is closed. Then open it.",
      "closed",
      "7-12",
    ],
    [
      "physical",
      "Compare two airway widths",
      "Count how many model beats narrow and wide airways take.",
      "compare",
      "7-12",
    ],
  ];
  for (const [id, name, prompt, kind, tier] of breathLessons) {
    (Experiments[id] ||= []).push({
      name,
      tier,
      play: ({ E, stage, solution, feedback }) => {
        const compare = kind === "compare",
          exhaling = kind === "exhale" || kind === "closed";
        let volume = exhaling ? 10 : 6,
          air = volume,
          open = kind !== "closed",
          wide = true;
        let cycles = 0,
          firstWidth = null,
          measurements = {};
        let closedPressure = false;
        const board = svg("Lungs, a moving diaphragm, and the airway");
        board.setAttribute("viewBox", "0 0 480 270");
        board.classList.add("respiration-board");
        const chest = shape(board, "path", {
          d: "M85 47 Q95 20 160 24 L320 24 Q385 20 395 47 L407 236 Q400 251 380 251 H100 Q80 250 74 236 Z",
          fill: "#e7e5e9",
          stroke: "#aca3b0",
          "stroke-width": 3,
        });
        shape(board, "path", {
          d: "M240 42 L240 93 M240 93 L197 119 M240 93 L283 119",
          stroke: "#566f77",
          "stroke-width": 15,
          fill: "none",
          "stroke-linecap": "round",
        });
        const lungs = [183, 297].map((x) =>
          shape(board, "ellipse", {
            cx: x,
            cy: 137,
            rx: 38,
            ry: 44,
            fill: "#e499a5",
            stroke: "#955b69",
            "stroke-width": 3,
          }),
        );
        const dots = shape(board, "g", { "aria-hidden": "true" });
        const muscle = shape(board, "g", { "aria-label": "Move diaphragm" });
        const muscleHit = shape(muscle, "rect", {
          x: 109,
          width: 262,
          height: 90,
          fill: "transparent",
        });
        const handle = shape(muscle, "path", {
          fill: "none",
          stroke: "#9b548b",
          "stroke-width": 18,
          "stroke-linecap": "round",
        });
        const leverText = shape(
          muscle,
          "text",
          {
            x: 240,
            "text-anchor": "middle",
            "font-size": 15,
            style: "fill:#3b303a;pointer-events:none",
          },
          "Diaphragm",
        );
        const valve = shape(board, "g", { "aria-label": "Airway width" });
        const valveFace = shape(valve, "rect", {
          x: 205,
          y: 6,
          width: 70,
          height: 48,
          rx: 13,
          fill: "#7d91b1",
          stroke: "#435b80",
          "stroke-width": 3,
        });
        const valveText = shape(
          valve,
          "text",
          {
            x: 240,
            y: 35,
            "text-anchor": "middle",
            "font-size": 14,
            style: "fill:white;pointer-events:none",
          },
          "Wide",
        );
        const flow = shape(board, "g", { "aria-label": "Move air one beat" });
        shape(flow, "circle", {
          cx: 340,
          cy: 37,
          r: 27,
          fill: "#ebbd70",
          stroke: "#85562b",
          "stroke-width": 3,
        });
        shape(
          flow,
          "text",
          {
            x: 340,
            y: 43,
            "text-anchor": "middle",
            "font-size": 20,
            style: "fill:#293d34;pointer-events:none",
          },
          "▶",
        );
        shape(
          flow,
          "text",
          {
            x: 340,
            y: 78,
            "text-anchor": "middle",
            "font-size": 11,
            "font-weight": "bold",
            style: "fill:#475569;pointer-events:none",
          },
          "Move air",
        );
        const stats = E("output", { class: "organ-readout" });
        const steps = E("p", { class: "organ-beats" });
        function move(to) {
          if (compare && cycles) return;
          volume = to;
          if (!open && volume === 6 && air > volume) closedPressure = true;
          paint();
        }
        tap(muscle, () => move(volume === 6 ? 10 : 6));
        muscle.onclick = (event) => {
          if (!event.pointerType && event.detail === 0)
            move(volume === 6 ? 10 : 6);
        };
        let startY = null;
        muscle.onpointerdown = (e) => {
          startY = e.clientY;
          muscle.setPointerCapture(e.pointerId);
        };
        muscle.onpointercancel = () => {
          startY = null;
        };
        muscle.onpointerup = (e) => {
          if (startY === null) return;
          const distance = e.clientY - startY;
          startY = null;
          move(
            Math.abs(distance) < 8
              ? volume === 6
                ? 10
                : 6
              : distance > 0
                ? 10
                : 6,
          );
        };
        tap(valve, () => {
          if (compare) {
            if (!cycles) wide = !wide;
          } else open = !open;
          paint();
        });
        function breathe() {
          if (!open || air === volume) return;
          if (compare && cycles === 0) firstWidth = wide ? "Wide" : "Narrow";
          const change = Math.min(Math.abs(volume - air), wide ? 4 : 1);
          air += Math.sign(volume - air) * change;
          cycles++;
          if (compare && air === volume) measurements[firstWidth] = cycles;
          paint();
        }
        tap(flow, breathe);
        const repeat = E("button", {
          text: "Prepare next trial",
          onclick: () => {
            air = volume = 6;
            cycles = 0;
            wide = measurements.Wide === undefined;
            paint();
          },
        });
        function paint() {
          const down = volume === 10,
            y = down ? 225 : 198;
          muscleHit.setAttribute("y", y - 65);
          handle.setAttribute(
            "d",
            `M119 ${y} Q240 ${y - (down ? 0 : 81)} 361 ${y}`,
          );
          leverText.setAttribute("y", y + 24);
          lungs.forEach((lung) => {
            lung.setAttribute("rx", down ? 53 : 38);
            lung.setAttribute("ry", down ? 64 : 44);
          });
          chest.setAttribute("opacity", down ? 1 : 0.86);
          valveFace.setAttribute("fill", open ? "#526f91" : "#9c5364");
          valveText.textContent = !open ? "Shut" : wide ? "Wide" : "Narrow";
          const pressure =
            air === volume
              ? "even"
              : air < volume
                ? "lower inside"
                : "higher inside";
          dots.replaceChildren();
          for (let i = 0; i < air; i++)
            shape(dots, "circle", {
              cx: (i % 2 ? 284 : 170) + (i % 4 < 2 ? 0 : 22),
              cy: 108 + Math.floor(i / 2) * 13,
              r: 4,
              fill: "#f9eeee",
            });
          stats.textContent =
            "Chest space " +
            volume +
            " · Air " +
            air +
            " · Pressure " +
            pressure;
          steps.textContent = compare
            ? "Wide: " +
              (measurements.Wide ?? "—") +
              " beats · Narrow: " +
              (measurements.Narrow ?? "—") +
              " beats"
            : "";
          repeat.hidden =
            !compare ||
            volume !== air ||
            !cycles ||
            Object.keys(measurements).length === 2;
          const done = compare
            ? Object.keys(measurements).length === 2
            : volume === air &&
              cycles > 0 &&
              (exhaling ? volume === 6 : volume === 10) &&
              (kind !== "closed" || closedPressure);
          if (done) {
            feedback.textContent = compare
              ? "★ The same move needed " +
                measurements.Narrow +
                " beats through the narrow airway and " +
                measurements.Wide +
                " through the wide one."
              : "★ Air moved until the pressures matched.";
          } else {
            feedback.textContent =
              compare && cycles && air === volume
                ? "Prepare the next trial to compare the other width."
                : !open
                  ? "The air stays trapped. Changing the space changes pressure."
                  : volume === air
                    ? "Pull or tap the diaphragm to move it."
                    : "Tap the air arrow. Air moves toward lower pressure.";
          }
          const instruction = compare
            ? "Set the airway to Wide. Lower the diaphragm and tap Move air. Prepare the next trial. Lower the diaphragm and tap Move air until the test finishes."
            : kind === "closed"
              ? "Raise the diaphragm. Open the airway. Tap Move air."
              : (exhaling ? "Raise" : "Lower") +
                " the diaphragm. Tap Move air.";
          solution(
            instruction +
              "\n" +
              (compare
                ? "The toy airway moves four air units per beat when wide and one when narrow."
                : "With the same air amount, making the space larger lowers the pressure. Air moves when the airway opens."),
          );
        }
        stage.append(E("h2", { text: prompt }), board, stats, steps, repeat);
        paint();
      },
    });
  }

  const kidneyLessons = [
    [
      "Filter small molecules",
      "Send small particles into the kidney tube. Keep proteins in the blood.",
      "filter",
      "7-12",
    ],
    [
      "Recover useful molecules",
      "Return the sugar and some water after filtering.",
      "return",
      "7-12",
    ],
    [
      "Compare urine concentration",
      "Keep the waste count the same. Leave less water in the urine tray.",
      "concentrate",
      "hs",
    ],
    [
      "Follow the blood and tube routes",
      "Move small particles, return useful ones, and account for everything.",
      "all",
      "hs",
    ],
  ];
  for (const [name, prompt, kind, tier] of kidneyLessons) {
    (Experiments.medicine ||= []).push({
      name,
      tier,
      play: ({ E, stage, solution, feedback }) => {
        const targetWater = kind === "concentrate" ? 3 : 2;
        const initial = [5, 2, 2, 1];
        const tokens = ["💧", "🍬", "🟤", "🟣"],
          names = ["Water", "Sugar", "Waste", "Protein"];
        let blood = initial.slice(),
          tube = [0, 0, 0, 0],
          out = [0, 0, 0, 0],
          phase = 0,
          selected = null;
        const board = E("div", { class: "nephron-board" });
        const legend = E("p", {
          class: "kidney-legend",
          text: tokens.map((icon, i) => icon + " " + names[i]).join(" · "),
        });
        const rows = ["Blood", "Kidney tube", "Urine tray"].map(
          (label, index) =>
            E("div", { class: "kidney-chamber" }, [
              E("strong", { text: label }),
              E("div", { class: "kidney-pieces" }),
              E("button", {
                text:
                  index === 0
                    ? "↶ Return to blood"
                    : index === 1
                      ? "↓ Filter here"
                      : "↓ Send out",
                onclick: () => send(index),
              }),
            ]),
        );
        board.append(...rows);
        const lock = E("button", {
          text: "Continue along the tube",
          onclick: () => {
            phase = 1;
            selected = null;
            paint();
          },
        });
        const restart = E("button", {
          text: "↺ Start over",
          onclick: () => {
            blood = initial.slice();
            tube = [0, 0, 0, 0];
            out = [0, 0, 0, 0];
            phase = 0;
            selected = null;
            paint();
          },
        });
        const stats = E("output", { class: "organ-readout" });
        function send(to) {
          if (!selected) return;
          const [from, substance] = selected;
          if (phase === 0 && from === 0 && to === 1 && substance !== 3) {
            blood[substance]--;
            tube[substance]++;
          } else if (phase === 1 && from === 1 && to === 0 && substance < 2) {
            tube[substance]--;
            blood[substance]++;
          } else if (phase === 1 && from === 1 && to === 2) {
            tube[substance]--;
            out[substance]++;
          } else {
            feedback.textContent =
              phase === 0
                ? "The filter keeps large proteins in the blood. Water and small molecules fit."
                : "This toy tube returns sugar and water to the blood.";
            return;
          }
          const source = [blood, tube, out][from];
          if (!source[substance]) selected = null;
          paint();
        }
        function paint() {
          const filtered = blood[0] === 0 && blood[1] === 0 && blood[2] === 0;
          const done =
            kind === "filter"
              ? filtered
              : out[0] === 5 - targetWater &&
                out[2] === 2 &&
                out[1] === 0 &&
                tube.every((n) => n === 0);
          rows.forEach((row, index) => {
            const values = [blood, tube, out][index];
            row.children[1].replaceChildren(
              ...values.map((value, i) =>
                E("button", {
                  text: tokens[i] + " " + value,
                  "aria-label":
                    names[i] + " in " + ["blood", "tube", "urine"][index],
                  "aria-pressed": String(
                    selected?.[0] === index && selected?.[1] === i,
                  ),
                  onclick: () => {
                    selected = [index, i];
                    paint();
                  },
                }),
              ),
            );
            [...row.children[1].children].forEach(
              (button, i) =>
                (button.disabled = done || !values[i] || index !== phase),
            );
            row.children[2].disabled = done || !selected;
          });
          lock.hidden = phase !== 0 || kind === "filter";
          lock.disabled = !filtered;
          stats.textContent =
            phase === 0
              ? (kind === "filter" ? "Step 1/1 · " : "Step 1/2 · ") + "Glomerulus · filtering"
              : "Step 2/2 · Tubule · " +
                out[2] +
                " waste in " +
                out[0] +
                " water in the tray" +
                (kind === "concentrate" && out[0] > 0
                  ? " · Waste/water " +
                    (out[2] / out[0]).toFixed(2) +
                    " vs 0.67"
                  : "");
          const intro =
            "Filter all water, sugar, and waste. Keep protein in the blood.";
          const next =
            "Return both sugar pieces and " +
            targetWater +
            " water. Put the remaining water and both waste pieces in the tray.";
          if (done) {
            LessonKit.B.sfx?.win();
            feedback.textContent =
              kind === "filter"
                ? "★ The small pieces crossed the filter."
                : kind === "concentrate"
                  ? "★ Same waste, less water. The waste is more concentrated."
                  : "★ Every piece is accounted for.";
          } else feedback.textContent = phase === 0 ? intro : next;
          solution(
            phase === 0
              ? "Filter water, sugar and waste. Keep protein in the blood.\nSmall molecules pass through the glomerulus."
              : "Return " +
                  targetWater +
                  " water and both sugars to blood. Send the rest out.\nThe tubule returns useful substances to the blood.",
          );
        }
        stage.append(
          E("h2", { text: prompt }),
          legend,
          board,
          stats,
          E("div", { class: "controls center" }, [lock, restart]),
        );
        paint();
      },
    });
  }
})();
