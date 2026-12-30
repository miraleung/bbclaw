// A controlled comparison changes the studied factor and holds the second
// factor fixed. Each tray renders a reactive domain SVG scene + Fair/Confounded badge.
(() => {
  const { shape } = LessonKit;
  const investigations = [
    [
      "biology",
      "Fair plant growth experiment",
      "🌱",
      "Light",
      "Water",
      "Leaf growth",
      ["Dim", "Bright"],
      ["Small cup", "Big cup"],
      (x, y) => 3 + 2 * x + y,
      "Hold the water ration fixed while testing the effect of light on this model plant.",
      "3-6",
    ],
    [
      "civil",
      "Compare deck stiffness",
      "🌉",
      "Deck",
      "Load",
      "Sag",
      ["Thin", "Thick"],
      ["Light", "Heavy"],
      (x, y) => 5 - 2 * x + 2 * y,
      "Changing the deck and load together would confound the comparison. A stiffer deck sags less for the same load.",
      "7-12",
    ],
    [
      "physical",
      "Isolate the ramp angle",
      "🛷",
      "Slope",
      "Surface",
      "Distance in one tick",
      ["Low", "High"],
      ["Rough", "Smooth"],
      (x, y) => 2 + 2 * x + 2 * y,
      "In this model a steeper ramp increases downhill acceleration. With the same ramp, reduced friction also increases distance.",
      "7-12",
    ],
    [
      "physics",
      "Control resistance on a ramp",
      "🛷",
      "Surface",
      "Slope",
      "Distance in one tick",
      ["Rough", "Smooth"],
      ["Low", "High"],
      (x, y) => 2 + 2 * x + 2 * y,
      "Test only the surface by keeping the angle fixed.",
      "7-12",
    ],
    [
      "electricity",
      "Test resistance with the same source",
      "🔋",
      "Resistance",
      "Supply",
      "Model current",
      ["Two", "Four"],
      ["Four", "Eight"],
      (x, y) => (4 + 4 * y) / (2 + 2 * x),
      "In the simple resistor model, current equals voltage divided by resistance. Compare at the same supply voltage.",
      "7-12",
    ],
    [
      "learning",
      "Compare models on one evaluation set",
      "🐾",
      "Model",
      "Evaluation set",
      "Correct matches",
      ["A", "B"],
      ["Easy", "Mixed"],
      (x, y) => 4 + x * (1 + 2 * y) - 2 * y,
      "A meaningful comparison uses the same examples and score rule for both models.",
      "hs",
    ],
    [
      "vision",
      "Measure contrast sensitivity",
      "🦋",
      "Contrast",
      "Image size",
      "Detected wings",
      ["Faint", "Clear"],
      ["Small", "Large"],
      (x, y) => 2 + 2 * x + y,
      "Keep the image size fixed while changing contrast.",
      "7-12",
    ],
    [
      "graphics",
      "Test the cost of supersampling",
      "🎨",
      "Samples per pixel",
      "Image size",
      "Model work units",
      ["One", "Four"],
      ["Small", "Large"],
      (x, y) => (1 + 3 * x) * (1 + y),
      "For this toy renderer, multiplying by the number of samples increases work at a fixed image size.",
      "hs",
    ],
    [
      "cad",
      "Compare fit and clearance",
      "🧩",
      "Hole size",
      "Peg size",
      "Gap",
      ["Medium", "Large"],
      ["Small", "Medium"],
      (x, y) => 3 + x - y,
      "The gap is hole size minus peg size. Keep the peg fixed to compare hole sizes.",
      "3-6",
    ],
    [
      "medicine",
      "Compare toy examiners on the same tray",
      "🧸",
      "Toy detector",
      "Block tray",
      "True cracks found",
      ["A", "B"],
      ["Tray 1", "Tray 2"],
      (x, y) => 2 + x + 2 * y,
      "Use the same tray and known crack labels to evaluate both toy detectors. A bigger count on a different tray does not establish better detection.",
      "7-12",
    ],
    [
      "statistics",
      "Unconfound the comparison",
      "📊",
      "Treatment",
      "Group",
      "Mean of toy outcomes",
      ["A", "B"],
      ["Group 1", "Group 2"],
      (x, y) => 2 + 2 * x + 3 * y,
      "Within a group, B adds two in this model. Comparing different groups mixes the treatment effect with the group difference.",
      "hs",
    ],
    [
      "algorithms",
      "Compare work at equal input size",
      "🧮",
      "Method",
      "Input",
      "Checked positions",
      ["Scan", "Halve"],
      ["4 items", "8 items"],
      (x, y) => (x ? 3 + y : 4 + 4 * y),
      "These are worst-case checks for two simple searches on sorted input. Compare at the same input length.",
      "hs",
    ],
    [
      "systems",
      "Compare schedulers under equal load",
      "🍳",
      "Scheduler",
      "Load",
      "Toy waiting beats",
      ["A", "B"],
      ["Low", "High"],
      (x, y) => 3 + 4 * y - x,
      "Run both schedulers with the same arrival pattern. Mixing different loads changes waiting time on its own.",
      "hs",
    ],
    [
      "distributed",
      "Separate latency from workload",
      "🏘️",
      "Network delay",
      "Messages",
      "Finish time",
      ["Short", "Long"],
      ["Two", "Four"],
      (x, y) => (1 + x) * (2 + 2 * y),
      "In a sequential messaging model, total time is delay per message multiplied by message count.",
      "7-12",
    ],
    [
      "internet",
      "Hold packet count fixed",
      "📬",
      "Per-packet delay",
      "Packet count",
      "Toy completion ticks",
      ["Fast link", "Slow link"],
      ["Two packets", "Four packets"],
      (x, y) => (2 + 2 * y) * (1 + x),
      "Here the packets go one at a time. Compare links using the same count.",
      "7-12",
    ],
    [
      "backend",
      "Measure cache benefit at a fixed load",
      "☕",
      "Lookup",
      "Requests",
      "Toy long reads",
      ["No cache", "Warm cache"],
      ["Small batch", "Large batch"],
      (x, y) => (4 + 4 * y) / (1 + x),
      "The warm cache model halves slow reads at fixed batch size. A cold cache starts with a different state.",
      "hs",
    ],
    [
      "web",
      "Compare layouts at the same width",
      "🖼️",
      "Layout",
      "Width",
      "Toys fitting in a row",
      ["Wide cards", "Narrow cards"],
      ["Small", "Large"],
      (x, y) => 2 + x + y,
      "Evaluate both styles on the same viewport to see how changing card width affects the row.",
      "3-6",
    ],
    [
      "linux",
      "Compare buffered copy sizes",
      "🐧",
      "Buffer",
      "File",
      "Read calls",
      ["Small", "Large"],
      ["Small file", "Large file"],
      (x, y) => (4 + 4 * y) / (1 + x),
      "A larger buffer reduces the number of reads for this file model. Both copies should handle the same number of bytes.",
      "hs",
    ],
    [
      "terminals",
      "Hold message length fixed",
      "🎟️",
      "Transmission",
      "Message",
      "Toy transfer beats",
      ["Slow", "Fast"],
      ["Short", "Long"],
      (x, y) => (4 + 4 * y) / (1 + x),
      "Message length and link rate both affect transmission time. Hold length constant to compare rates.",
      "7-12",
    ],
    [
      "computers",
      "Separate clock frequency and work",
      "💻",
      "Clock",
      "Instruction count",
      "Toy execution beats",
      ["Half speed", "Full speed"],
      ["Few", "Many"],
      (x, y) => (4 + 4 * y) / (1 + x),
      "With the same instructions and cycles per instruction, doubling the clock frequency halves execution time.",
      "hs",
    ],
    [
      "geometry_lab",
      "Which change affects area?",
      "🔶",
      "Width",
      "Height",
      "Area",
      ["Two", "Three"],
      ["One", "Two"],
      (x, y) => (2 + x) * (1 + y),
      "A rectangle’s area is width times height. An extra unit of width adds a strip as tall as the rectangle.",
      "3-6",
    ],
    [
      "music_theory",
      "Length and tension in a string model",
      "🎸",
      "Length",
      "Tension",
      "Frequency ratio",
      ["Short", "Long"],
      ["Low", "High"],
      (x, y) => (1 + y) / (1 + x),
      "With fixed string density, frequency scales inversely with length and with the square root of tension. Here high tension is four times low tension.",
      "hs",
    ],
  ];

  function paintTrayScene(g, id, emoji, fVal, hVal, result, maxVal) {
    g.replaceChildren();
    if (id === "biology") {
      shape(g, "rect", { x: 0, y: 0, width: 220, height: 84, rx: 10, fill: fVal ? "#fef9c3" : "#e2e8f0" });
      shape(g, "circle", { cx: 184, cy: 22, r: fVal ? 14 : 9, fill: fVal ? "#eab308" : "#94a3b8" });
      shape(g, "rect", { x: 0, y: 66, width: 220, height: 18, fill: "#b45309", "fill-opacity": 0.25 });
      shape(g, "text", { x: 40, y: 58, "font-size": 16 }, hVal ? "💧💧" : "💧");
      shape(g, "text", { x: 112, y: 60, "text-anchor": "middle", "font-size": 24 + result * 2 }, "🌱");
    } else if (id === "civil") {
      shape(g, "rect", { x: 0, y: 0, width: 220, height: 84, rx: 10, fill: "#e0f2fe" });
      const sag = result * 4.2;
      const thick = fVal ? 10 : 4;
      shape(g, "path", { d: `M 24 38 Q 110 ${38 + sag} 196 38`, fill: "none", stroke: "#475569", "stroke-width": thick, "stroke-linecap": "round" });
      shape(g, "rect", { x: 96, y: 20 + sag * 0.4, width: 28, height: hVal ? 22 : 12, rx: 4, fill: "#b45309" });
    } else if (id === "physical" || id === "physics") {
      const steep = id === "physical" ? fVal : hVal;
      const smooth = id === "physical" ? hVal : fVal;
      shape(g, "rect", { x: 0, y: 0, width: 220, height: 84, rx: 10, fill: smooth ? "#e0f2fe" : "#fef3c7" });
      const yTop = steep ? 18 : 38;
      shape(g, "polygon", { points: `20,${yTop} 20,76 196,76`, fill: "#cbd5e1", stroke: "#64748b", "stroke-width": 2 });
      const roll = Math.min(1, result / maxVal);
      shape(g, "text", { x: 34 + roll * 136, y: yTop + 10 + roll * (66 - yTop), "font-size": 22 }, "🛷");
    } else if (id === "electricity") {
      shape(g, "rect", { x: 0, y: 0, width: 220, height: 84, rx: 10, fill: "#f8fafc" });
      shape(g, "rect", { x: 24, y: 22, width: 42, height: 40, rx: 8, fill: hVal ? "#FDE9C6" : "#e2e8f0", stroke: "#b45309" });
      shape(g, "text", { x: 45, y: 47, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "#0f172a" }, hVal ? "8V" : "4V");
      shape(g, "line", { x1: 66, y1: 42, x2: 196, y2: 42, stroke: "#eab308", "stroke-width": 2 + result * 2 });
      shape(g, "rect", { x: 112, y: 28, width: 46, height: 28, rx: 6, fill: "#D9EFFD", stroke: "#0369a1" });
      shape(g, "text", { x: 135, y: 46, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "#0b4166" }, fVal ? "4 Ω" : "2 Ω");
    } else if (id === "music_theory") {
      shape(g, "rect", { x: 0, y: 0, width: 220, height: 84, rx: 10, fill: "#fdf2f8" });
      const len = fVal ? 176 : 112;
      const sx = (220 - len) / 2;
      shape(g, "path", { d: `M ${sx} 42 Q 110 ${42 - (hVal ? 16 : 8)} ${sx + len} 42`, fill: "none", stroke: "#be185d", "stroke-width": 3 });
      shape(g, "line", { x1: sx, y1: 42, x2: sx + len, y2: 42, stroke: "#9d174d", "stroke-width": 1.5, "stroke-dasharray": "3 3" });
      shape(g, "text", { x: 110, y: 70, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "#831843" }, `Pitch ×${result}`);
    } else {
      shape(g, "rect", { x: 0, y: 0, width: 220, height: 84, rx: 10, fill: hVal ? "#EDE6FE" : "#D4F3E0" });
      shape(g, "text", { x: 110, y: 44, "text-anchor": "middle", "font-size": 30 }, emoji);
      shape(g, "rect", { x: 30, y: 60, width: 160, height: 10, rx: 5, fill: "rgba(0,0,0,0.1)" });
      shape(g, "rect", { x: 30, y: 60, width: Math.max(12, (160 * result) / maxVal), height: 10, rx: 5, fill: fVal ? "#2563eb" : "#d97706" });
    }
  }

  for (const [
    id,
    name,
    emoji,
    factor,
    held,
    metric,
    factorNames,
    heldNames,
    measure,
    idea,
    tier,
  ] of investigations) {
    (Experiments[id] ||= []).push({
      name,
      tier,
      play: ({ B, E, stage, solution, feedback }, round) => {
        const setting = [
          [0, round % 2],
          [1, 1 - (round % 2)],
        ];
        const statusBadge = E("p", {
          "aria-live": "polite",
          style:
            "margin:0;padding:4px 10px;border-radius:999px;font-size:13px;font-weight:800;align-self:center",
        });
        const maximum = Math.max(
          ...[0, 1].flatMap((x) => [0, 1].map((y) => measure(x, y))),
        );
        const panels = setting.map((_, i) => {
          const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
          svg.setAttribute("viewBox", "0 0 220 84");
          svg.setAttribute("aria-hidden", "true");
          svg.style.width = "100%";
          svg.style.height = "min(11.5dvh, 80px)";
          const readout = E("output", { "aria-live": "polite" });
          const controls = [factorNames, heldNames].map((names, j) =>
            E("button", {
              onclick: () => {
                setting[i][j] ^= 1;
                if (id === "music_theory") {
                  const freq = 220 * measure(...setting[i]);
                  window.BabySynth?.playChord([freq], 0.35);
                }
                const nowFair =
                  setting[0][0] !== setting[1][0] && setting[0][1] === setting[1][1];
                render(true, nowFair);
              },
            }),
          );
          const bar = E(
            "div",
            { class: "experiment-meter", "aria-hidden": "true" },
            [E("i")],
          );
          const panel = E("div", { class: "experiment-tray" }, [
            svg,
            ...controls,
            bar,
            readout,
          ]);
          return { panel, svg, controls, bar, readout };
        });

        function render(playSfx = false, nowFair = false) {
          const results = setting.map((pair) => measure(...pair));
          panels.forEach(({ svg, controls, bar, readout }, i) => {
            paintTrayScene(svg, id, emoji, setting[i][0], setting[i][1], results[i], maximum);
            controls[0].textContent =
              factor + " · " + factorNames[setting[i][0]];
            controls[1].textContent = held + " · " + heldNames[setting[i][1]];
            bar.firstChild.style.width = (100 * results[i]) / maximum + "%";
            readout.textContent = metric + " · " + results[i];
          });
          const fair =
            setting[0][0] !== setting[1][0] && setting[0][1] === setting[1][1];
          const sameAll =
            setting[0][0] === setting[1][0] && setting[0][1] === setting[1][1];
          statusBadge.textContent = fair
            ? `✅ Fair comparison! Only ${factor} differs.`
            : sameAll
              ? `⚠️ Identical trays — make ${factor} different!`
              : `⚠️ Confounded! Both ${factor} and ${held} differ.`;
          statusBadge.style.background = fair ? "#D4F3E0" : "#FDE9C6";
          statusBadge.style.color = fair ? "#0F4D27" : "#662D04";

          if (playSfx) {
            if (nowFair) B.sfx?.win();
            else B.sfx?.boing();
          }

          feedback.textContent = fair
            ? "★ " + idea
            : "Make " +
              factor.toLowerCase() +
              " different and keep " +
              held.toLowerCase() +
              " the same.";
          const control = setting[0][1];
          solution(
            "Set both trays to " +
              heldNames[control] +
              ". Compare " +
              factorNames[0] +
              " (" +
              measure(0, control) +
              ") and " +
              factorNames[1] +
              " (" +
              measure(1, control) +
              ").\n" +
              idea,
          );
        }

        stage.append(
          E("h2", {
            text:
              "Change " +
              factor.toLowerCase() +
              ". Hold " +
              held.toLowerCase() +
              " fixed.",
          }),
          statusBadge,
          E(
            "div",
            { class: "experiment-trays" },
            panels.map((p) => p.panel),
          ),
        );
        render(false, false);
      },
    });
  }
})();
