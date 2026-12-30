// The board is an ideal DC network. Currents drive both the drawing and the
// checks. The bridge's two unknown node voltages satisfy conservation at A
// and B, expressed as a two-by-two linear system in conductances.
(() => {
  const { svg, shape } = LessonKit;
  const coordinates = [
    [45, 136],
    [226, 50],
    [226, 224],
    [448, 136],
  ];
  const edges = [
    [0, 1],
    [0, 2],
    [1, 3],
    [2, 3],
    [1, 2],
  ];
  const source = 12;
  const ohms = [1, 2, 3, 4, 6, 8];
  function analyse([sa, sb, ag, bg, ab]) {
    const cross = 1 / ab;
    const aa = 1 / sa + 1 / ag + cross;
    const bb = 1 / sb + 1 / bg + cross;
    const total = aa * bb - cross * cross;
    const a = ((source / sa) * bb + (cross * source) / sb) / total;
    const b = ((aa * source) / sb + (cross * source) / sa) / total;
    const volts = [source, a, b, 0];
    const currents = edges.map(
      ([from, to], i) => (volts[from] - volts[to]) / [sa, sb, ag, bg, ab][i],
    );
    return { a, b, currents };
  }
  const fmt = (n) => (Math.abs(n) < 0.0001 ? "0.00" : n.toFixed(2));
  function activate(node, label, action) {
    node.setAttribute("role", "button");
    node.setAttribute("tabindex", "0");
    node.setAttribute("aria-label", label);
    node.onclick = action;
    node.onkeydown = (e) => {
      if (["Enter", " "].includes(e.key)) {
        e.preventDefault();
        action();
      }
    };
  }
  for (const [id, name, kind, tier] of [
    ["electricity", "Balance a resistor bridge", "bridge", "hs"],
    ["electricity", "Match two node voltages", "volts", "ug"],
    ["electricity", "Send current up the middle wire", "reverse", "ug"],
    ["physical", "Conserve charge at a circuit junction", "conserve", "hs"],
  ]) {
    (Experiments[id] ||= []).push({
      name,
      tier,
      play: ({ E, stage, solution, feedback }, round) => {
        const shown =
          kind === "conserve"
            ? "Match the flow leaving junction A."
            : kind === "volts"
              ? "Match the two voltage readings."
              : kind === "reverse"
                ? "Make the middle current flow from B to A."
                : "Balance the bridge. The middle wire should carry no current.";
        const witness =
          kind === "bridge"
            ? [2, 4, 3, 6, 2]
            : kind === "reverse"
              ? [6, 2, 1, 4, 2]
              : [2 + (round % 2), 3, 6, 2, 4];
        const goal = analyse(witness);
        const values = [1, 3, 6, 2, 2];
        const drawing = svg("Tap a resistor to cycle its value");
        drawing.classList.add("circuit-diagram");
        drawing.setAttribute("viewBox", "0 0 495 272");
        const wires = shape(drawing, "g", { "aria-hidden": "true" });
        const bits = shape(drawing, "g", {});
        const results = E("output", { class: "circuit-result" });
        const explain = E("p", { class: "circuit-target" });
        coordinates.forEach(([x, y], i) => {
          const label = shape(drawing, "g", { style: "pointer-events:none" });
          shape(label, "circle", {
            cx: x,
            cy: y,
            r: 24,
            fill: "#e2e5d0",
            stroke: "#6d8b7b",
            "stroke-width": 3,
          });
          shape(
            label,
            "text",
            { x, y: y + 6, "text-anchor": "middle", style: "fill:#294239" },
            ["12 V", "A", "B", "0 V"][i],
          );
        });
        const lockedSet = new Set(
          kind === "volts" || kind === "conserve" ? [1, 2, 3] : [],
        );
        const components = edges.map(([a, b], index) => {
          const [x, y] = coordinates[a],
            [nx, ny] = coordinates[b];
          const mx = (x + nx) / 2,
            my = (y + ny) / 2;
          const isLocked = lockedSet.has(index);
          shape(wires, "line", {
            x1: x,
            y1: y,
            x2: nx,
            y2: ny,
            stroke: "#598276",
            "stroke-width": 5,
          });
          const r = shape(bits, "g", {});
          activate(r, "Resistor " + (index + 1), () => {
            if (isLocked) {
              LessonKit.B.sfx?.boing();
              return;
            }
            values[index] =
              ohms[(ohms.indexOf(values[index]) + 1) % ohms.length];
            paint();
          });
          shape(r, "rect", {
            x: mx - 34,
            y: my - 25,
            width: 68,
            height: 50,
            fill: "transparent",
            class: "resistor-hit",
          });
          shape(r, "rect", {
            x: mx - 33,
            y: my - 19,
            width: 66,
            height: 38,
            rx: 9,
            fill: isLocked ? "#e2e8f0" : "#ffd88f",
            stroke: isLocked ? "#64748b" : "#ad7d42",
            "stroke-width": 3,
          });
          shape(
            r,
            "text",
            {
              x: mx,
              y: my - 22,
              "text-anchor": "middle",
              "font-size": 11,
              "font-weight": "bold",
              style: "fill:#294239;pointer-events:none",
            },
            "R" + (index + 1) + (isLocked ? " 🔒" : ""),
          );
          const label = shape(r, "text", {
            x: mx,
            y: my + 5,
            "text-anchor": "middle",
            style: "fill:#364c39;pointer-events:none",
            "font-size": 15,
          });
          const meter = shape(bits, "text", {
            x: mx,
            y: my + 34,
            "text-anchor": "middle",
            "font-size": 13,
            style: "pointer-events:none",
          });
          return { label, meter };
        });
        function paint(silent) {
          const observed = analyse(values);
          components.forEach(({ label, meter }, i) => {
            const cur = observed.currents[i];
            const arrow = Math.abs(cur) < 1e-4 ? "•" : i === 4 ? (cur > 0 ? "↓" : "↑") : cur > 0 ? "→" : "←";
            label.textContent = values[i] + " Ω";
            meter.textContent = arrow + " " + fmt(cur) + " A";
          });
          results.textContent =
            "A " +
            fmt(observed.a) +
            " V · B " +
            fmt(observed.b) +
            " V · Middle " +
            fmt(observed.currents[4]) +
            " A";
          const succeeded =
            kind === "bridge"
              ? Math.abs(observed.currents[4]) < 1e-7
              : kind === "reverse"
                ? observed.currents[4] < -1e-7
                : kind === "volts"
                  ? Math.abs(observed.a - goal.a) < 1e-7 &&
                    Math.abs(observed.b - goal.b) < 1e-7
                  : Math.abs(observed.currents[0] - goal.currents[0]) < 1e-7;
          explain.textContent =
            kind === "volts"
              ? "Goal A " + fmt(goal.a) + " V · B " + fmt(goal.b) + " V"
              : kind === "conserve"
                ? "Into A " +
                  fmt(observed.currents[0]) +
                  " A · Out " +
                  fmt(observed.currents[2] + observed.currents[4]) +
                  " A · Goal " +
                  fmt(goal.currents[0]) +
                  " A"
                : "";
          if (!silent) {
            if (succeeded) LessonKit.B.sfx?.win();
            else LessonKit.B.sfx?.pop();
          }
          feedback.textContent = succeeded
            ? "★ The circuit matches."
            : "Tap an unlocked resistor to try a different value.";
          solution(
            "Set resistors 1–5 to " +
              witness.join(", ") +
              " Ω.\n" +
              (kind === "bridge"
                ? "The two dividers give equal midpoint voltages. There is no voltage drop across the middle resistor, so there is no current there."
                : kind === "reverse"
                  ? "B has the higher voltage, so the current in the middle resistor goes toward A. The negative meter sign shows that direction."
                  : "At each junction the current entering equals the current leaving. The current through each resistor is its voltage drop divided by its resistance."),
          );
        }
        stage.append(E("h2", { text: shown }), drawing, results, explain);
        paint(true);
      },
    });
  }

  for (const [id, name, kind, tier] of [
    ["electricity", "Match a two-terminal circuit", "equivalent", "ug"],
    ["electricity", "Find the load that gets the most power", "power", "ug"],
    ["physical", "Measure two loads at one output", "equivalent", "hs"],
  ]) {
    (Experiments[id] ||= []).push({
      name,
      tier,
      play: ({ E, stage, feedback, solution }, round) => {
        const power = kind === "power",
          rth = [2, 4, 6][round % 3],
          vth = 4;
        let volts = 2,
          resistance = 1,
          load = 1,
          checks = new Set();
        const flow = (v, r, l) => [(v * l) / (r + l), v / (r + l)];
        const readings = E("div", { class: "choices load-readings" });
        const sourceCard = E("button", {
          onclick: () => {
            volts = [2, 4, 8][([2, 4, 8].indexOf(volts) + 1) % 3];
            checks.clear();
            paint();
          },
        });
        const resistorCard = E("button", {
          onclick: () => {
            resistance = [1, 2, 4, 6][
              ([1, 2, 4, 6].indexOf(resistance) + 1) % 4
            ];
            checks.clear();
            paint();
          },
        });
        const loads = [1, 2, 4, 6, 8].map((l) =>
          E("button", {
            text: l + " Ω",
            onclick: () => {
              load = l;
              paint();
            },
          }),
        );
        const loadCards = E("div", { class: "choices load-tray" }, loads);
        function paint(silent) {
          const actual = flow(
            power ? vth : volts,
            power ? rth : resistance,
            load,
          );
          const target = flow(vth, rth, load);
          const watts = actual[0] * actual[1],
            same = actual.every((n, i) => Math.abs(n - target[i]) < 1e-9);
          if (same) checks.add(load);
          sourceCard.textContent = "🔋 " + volts + " V";
          resistorCard.textContent = "🟧 " + resistance + " Ω";
          loads.forEach((b, i) =>
            b.setAttribute("aria-pressed", String([1, 2, 4, 6, 8][i] === load)),
          );
          readings.replaceChildren(
            E("p", {
              class: "case-note",
              text: power
                ? "Output power " + fmt(watts) + " W"
                : "Your box · " +
                  fmt(actual[0]) +
                  " V · " +
                  fmt(actual[1]) +
                  " A",
            }),
            E("p", {
              class: "case-note",
              text: power
                ? "Internal resistance " + rth + " Ω"
                : "Original box · " +
                  fmt(target[0]) +
                  " V · " +
                  fmt(target[1]) +
                  " A",
            }),
          );
          const won = power ? load === rth : checks.has(1) && checks.has(8);
          if (!silent) {
            if (won) LessonKit.B.sfx?.win();
            else LessonKit.B.sfx?.pop();
          }
          feedback.textContent = power
            ? won
              ? "★ The load gets the most power."
              : "Tap a load to compare its power."
            : won
              ? "★ Both loads get the same readings from the two boxes."
              : `Test both loads: 1 Ω ${checks.has(1) ? "✓" : "⬜"} · 8 Ω ${checks.has(8) ? "✓" : "⬜"}`;
          solution(
            power
              ? "Tap " +
                  rth +
                  " Ω.\nThe load gets maximum power when its resistance equals the source's internal resistance. Higher resistance gives less current. Lower resistance gives the load less voltage."
              : "Set the source to 4 V and the resistance to " +
                  rth +
                  " Ω. Tap both 1 Ω and 8 Ω.\nThe original voltage divider can be replaced by its open-circuit voltage in series with its equivalent output resistance.",
          );
        }
        stage.append(
          E("h2", {
            text: power
              ? "Which load gets the most power?"
              : "Make a simple box behave like the original.",
          }),
          ...(power
            ? []
            : [
                E("div", { class: "choices equivalent-box" }, [
                  sourceCard,
                  resistorCard,
                ]),
              ]),
          loadCards,
          readings,
        );
        paint(true);
      },
    });
  }
})();
