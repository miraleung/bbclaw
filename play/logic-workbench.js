// All eight inputs are evaluated. A solution must match every row, so a
// circuit built just for the currently displayed row cannot pass.
(() => {
  const gate = {
    AND: (a, b) => a & b,
    OR: (a, b) => a | b,
    XOR: (a, b) => a ^ b,
    NAND: (a, b) => 1 - (a & b),
    NOR: (a, b) => 1 - (a | b),
    XNOR: (a, b) => 1 - (a ^ b),
  };
  const missions = [
    [
      "boolean",
      "Build an equivalent circuit",
      "Make the lamp light only when all three switches are on.",
      (a, b, c) => a & b & c,
      "AND is associative. Testing the eight inputs covers every possible three-switch combination.",
      "7-12",
    ],
    [
      "boolean",
      "Combine two parity gates",
      "Turn on the lamp for an odd number of green switches.",
      (a, b, c) => a ^ b ^ c,
      "XOR is addition modulo two. Two cascaded XOR gates report the parity of three inputs.",
      "hs",
    ],
    [
      "computers",
      "Three-bit equality check",
      "Light the lamp when A and B match and C is on.",
      (a, b, c) => (1 - (a ^ b)) & c,
      "Comparing bits and enabling the result are separate operations. XNOR detects equality.",
      "hs",
    ],
    [
      "computers",
      "Pipeline a decision",
      "Light the lamp if A is on or B and C disagree.",
      (a, b, c) => a | (b ^ c),
      "The second gate accepts a direct input and the first gate’s output. Logic flows through two stages.",
      "hs",
    ],
    [
      "computation",
      "Test language membership by features",
      "Accept when neither of the first two marks appears, and the third mark is present.",
      (a, b, c) => (1 - (a | b)) & c,
      "The three switches are features of a word. The circuit implements a Boolean membership test over these features.",
      "hs",
    ],
    [
      "electricity",
      "Two inversions",
      "Light the lamp when A and B are on, or C is off.",
      (a, b, c) => (a & b) | (1 - c),
      "NAND followed by NAND gives the desired OR of the inverted inputs.",
      "hs",
    ],
    [
      "logic",
      "Draw the truth table",
      "Light the lamp when A and B agree and C is off.",
      (a, b, c) => (1 - (a ^ b)) & (1 - c),
      "This combines XNOR and a negation. NOR can enforce two false inputs.",
      "7-12",
    ],
    [
      "electricity",
      "Parallel signal branches",
      "Light the lamp if both A and B are on, or if C is on.",
      (a, b, c) => (a & b) | c,
      "Two series switches need both closed. A parallel branch creates another route.",
      "7-12",
    ],
    [
      "terminals",
      "Detect an even card parity",
      "Light the lamp when the punched card has an even number of holes.",
      (a, b, c) => 1 - (a ^ b ^ c),
      "Even parity includes zero and two holes. It checks the row while leaving the data bits in place.",
      "hs",
    ],
    [
      "vision",
      "Combine masks",
      "Keep a picture tile only when the two masks agree and a window contains it.",
      (a, b, c) => (1 - (a ^ b)) & c,
      "Bitwise XOR marks mask disagreement. Equality plus a window test gives the final mask.",
      "hs",
    ],
    [
      "web",
      "Apply two style selectors",
      "Highlight a tile when it matches both A and B, or matches C.",
      (a, b, c) => (a & b) | c,
      "Intersection represents matching both conditions. Union represents matching either branch.",
      "7-12",
    ],
    [
      "backend",
      "Model a three-input validation rule",
      "Accept when at least one of A and B is true and C is true.",
      (a, b, c) => (a | b) & c,
      "A validation rule should give the correct result for every input, including empty or conflicting cases.",
      "hs",
    ],
  ];
  const settings = Object.keys(gate);
  const variants = settings.flatMap((first) =>
    settings.map((second) => [first, second]),
  );
  const states = Array.from({ length: 8 }, (_, i) => [
    i >> 2,
    (i >> 1) & 1,
    i & 1,
  ]);
  for (const [subject, name, prompt, target, idea, tier] of missions) {
    // A rare chapter may require a different wiring order. Search all three
    // choices of the wire that enters the second gate directly.
    const solutions = [2, 0, 1].flatMap((direct) =>
      variants.map((parts) => ({ direct, parts })),
    );
    function run({ direct, parts }, bits) {
      const pair = bits.filter((_, index) => index !== direct);
      const first = gate[parts[0]](...pair);
      return [first, gate[parts[1]](first, bits[direct])];
    }
    const witness = solutions.find((config) =>
      states.every((bits) => run(config, bits)[1] === target(...bits)),
    );
    if (!witness) throw Error("Unsolvable circuit " + name);
    (Experiments[subject] ||= []).push({
      name,
      tier,
      play: ({ B, E, stage, solution, feedback }, round) => {
        const letters = ["A", "B", "C"];
        const config = { direct: witness.direct, parts: ["OR", "OR"] };
        let bits = states[round % states.length].slice();
        const wireSvg = LessonKit.svg("Live logic gate wiring diagram");
        wireSvg.setAttribute("viewBox", "0 0 540 86");
        wireSvg.style.cssText = "width:100%;height:min(12dvh,84px);display:block";
        const inputs = letters.map((letter, i) =>
          E("button", {
            onclick: () => {
              bits[i] ^= 1;
              paint();
            },
          }),
        );
        const gates = config.parts.map((_, i) =>
          E("button", {
            onclick: () => {
              config.parts[i] =
                settings[
                  (settings.indexOf(config.parts[i]) + 1) % settings.length
                ];
              paint();
            },
          }),
        );
        const output = E("output", { class: "circuit-lamp" });
        const table = E("div", {
          class: "truth-tiles",
          "aria-label": "Test every switch setting",
        });
        function paint(silent) {
          const [signal, value] = run(config, bits),
            wanted = target(...bits);
          wireSvg.replaceChildren();
          const wireCol = (on) => (on ? "#16a34a" : "#94a3b8");
          const pairIdx = [0, 1, 2].filter((i) => i !== config.direct);
          const s = LessonKit.shape;
          // Draw A, B, C -> Gate 1 -> Signal -> Gate 2 -> Lamp
          const ys = [20, 44, 68];
          letters.forEach((l, i) => {
            const on = bits[i];
            s(wireSvg, "circle", { cx: 36, cy: ys[i], r: 11, fill: on ? "#bbf7d0" : "#e2e8f0", stroke: wireCol(on), "stroke-width": 2 });
            s(wireSvg, "text", { x: 36, y: ys[i] + 4, "text-anchor": "middle", "font-size": 11, "font-weight": "bold", fill: "#1e293b" }, l);
          });
          s(wireSvg, "line", { x1: 47, y1: ys[pairIdx[0]], x2: 170, y2: 32, stroke: wireCol(bits[pairIdx[0]]), "stroke-width": 3 });
          s(wireSvg, "line", { x1: 47, y1: ys[pairIdx[1]], x2: 170, y2: 38, stroke: wireCol(bits[pairIdx[1]]), "stroke-width": 3 });
          s(wireSvg, "rect", { x: 170, y: 16, width: 88, height: 34, rx: 10, fill: "#fde9c6", stroke: "#b45309", "stroke-width": 2 });
          s(wireSvg, "text", { x: 214, y: 37, "text-anchor": "middle", "font-size": 12, "font-weight": "bold", fill: "#1e293b" }, config.parts[0]);
          s(wireSvg, "line", { x1: 258, y1: 33, x2: 338, y2: 42, stroke: wireCol(signal), "stroke-width": 3.5 });
          s(wireSvg, "line", { x1: 47, y1: ys[config.direct], x2: 338, y2: 52, stroke: wireCol(bits[config.direct]), "stroke-width": 3 });
          s(wireSvg, "rect", { x: 338, y: 28, width: 88, height: 34, rx: 10, fill: "#d9effd", stroke: "#0369a1", "stroke-width": 2 });
          s(wireSvg, "text", { x: 382, y: 49, "text-anchor": "middle", "font-size": 12, "font-weight": "bold", fill: "#1e293b" }, config.parts[1]);
          s(wireSvg, "line", { x1: 426, y1: 45, x2: 486, y2: 45, stroke: wireCol(value), "stroke-width": 4 });
          s(wireSvg, "circle", { cx: 500, cy: 45, r: 16, fill: value ? "#fde047" : "#e2e8f0", stroke: value ? "#ca8a04" : "#64748b", "stroke-width": 2.5 });
          s(wireSvg, "text", { x: 500, y: 50, "text-anchor": "middle", "font-size": 14 }, value ? "💡" : "⚪");

          inputs.forEach((node, i) => {
            node.textContent = letters[i] + " " + (bits[i] ? "🟢" : "⚪");
            node.setAttribute("aria-pressed", String(!!bits[i]));
          });
          const pair = letters
            .filter((_, i) => i !== config.direct)
            .join(" & ");
          gates[0].textContent =
            pair + " → " + config.parts[0] + " · " + signal;
          gates[1].textContent =
            "Signal & " + letters[config.direct] + " → " + config.parts[1];
          output.textContent =
            (value ? "💡 On" : "⚪ Off") + " · Goal " + (wanted ? "on" : "off");
          const results = states.map(
            (row) => run(config, row)[1] === target(...row),
          );
          table.replaceChildren(
            ...states.map((row, i) =>
              E("button", {
                text: row.join("") + " " + (results[i] ? "✓" : "·"),
                "aria-pressed": String(row.join("") === bits.join("")),
                onclick: () => {
                  bits = row.slice();
                  paint();
                },
              }),
            ),
          );
          const allMatch = results.every(Boolean);
          if (!silent) {
            if (allMatch) B.sfx?.win();
            else B.sfx?.pop();
          }
          feedback.textContent = allMatch
            ? "★ All eight switch settings match."
            : "Tap the gates to change their rules. Checked " +
              results.filter(Boolean).length +
              " of 8.";
        }
        stage.append(
          E("h2", { text: prompt }),
          wireSvg,
          E("div", { class: "circuit-workbench" }, [
            E("div", { class: "choices" }, inputs),
            ...gates,
            output,
          ]),
          E("small", { text: "XOR = different · NAND = not both · NOR = neither · XNOR = same" }),
          table,
        );
        solution(
          letters.filter((_, i) => i !== witness.direct).join(" and ") +
            " → " +
            witness.parts[0] +
            "\nCombine that signal with " +
            letters[witness.direct] +
            " using " +
            witness.parts[1] +
            ".\n" +
            idea,
        );
        paint(true);
      },
    });
  }
})();
