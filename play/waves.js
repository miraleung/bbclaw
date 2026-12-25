// Sample analytic functions on a common axis. All activities use silent graphs.
(() => {
  const { svg, shape } = LessonKit,
    tau = 2 * Math.PI;
  const models = [
    [
      "physical",
      "Wavelength",
      "Match the spacing between crests.",
      "Waves across the pond",
      ["1", "2", "3", "4"],
      "Lift",
      ["Low", "Medium", "High"],
      (x, f, a) => ((a + 1) / 3) * Math.sin(tau * (f + 1) * x),
      "More cycles in the same distance mean a shorter wavelength. Raising the wave changes amplitude.",
    ],
    [
      "music_theory",
      "Harmonic fingerprint",
      "Fit the shape of the string.",
      "Upper harmonic",
      ["Second", "Third", "Fourth"],
      "Upper strength",
      ["A little", "More", "Most"],
      (x, f, a) =>
        (Math.sin(tau * x) + ((a + 1) / 4) * Math.sin(tau * (f + 2) * x)) /
        1.75,
      "A harmonic adds oscillations at an integer multiple of the fundamental. Relative strengths change the waveform.",
    ],
    [
      "physical",
      "Standing modes",
      "Match the loops on a string tied at both ends.",
      "Loops",
      ["1", "2", "3", "4"],
      "Displacement",
      ["Down", "Half up", "High"],
      (x, f, a) => [-1, 0.5, 1][a] * Math.sin(Math.PI * (f + 1) * x),
      "The endpoints are nodes. Mode n fits n half-wavelengths into the string.",
    ],
    [
      "music_theory",
      "String nodes",
      "Match the places that stay still.",
      "Mode",
      ["1 loop", "2 loops", "3 loops", "4 loops"],
      "Height",
      ["Low", "High"],
      (x, f, a) => ((a + 1) / 2) * Math.sin(Math.PI * (f + 1) * x),
      "One fixed-end mode has a node between each pair of loops and at each end.",
    ],
    [
      "quantum",
      "Wave interference",
      "Make the two paths add to the dotted curve.",
      "Second wave",
      ["In step", "Quarter turn", "Opposite"],
      "Strength",
      ["Half", "Full"],
      (x, p, a) =>
        (Math.sin(tau * x) +
          ((a + 1) / 2) * Math.sin(tau * x + (p * Math.PI) / 2)) /
        2,
      "This graph adds signed real wave displacements. Interference can reinforce or cancel a wave.",
    ],
    [
      "graphics",
      "Texture frequency",
      "Match the stripes along a line.",
      "Cycles",
      ["1", "2", "3", "4"],
      "Shift",
      ["None", "Quarter cycle", "Half cycle"],
      (x, f, p) => Math.cos(tau * ((f + 1) * x + p / 4)),
      "A sampled texture records values of a spatial signal. A phase shift translates the stripe pattern.",
    ],
    [
      "vision",
      "Sampling ambiguity",
      "Match only the five camera samples.",
      "Cycles",
      ["1", "2", "3", "4", "5"],
      "Phase",
      ["Zero", "Quarter turn"],
      (x, f, p) => Math.cos(tau * ((f + 1) * x + p / 4)),
      "Different continuous signals can agree at every sample. That ambiguity is aliasing.",
      true,
    ],
    [
      "calculus",
      "Tangent at the origin",
      "Match the tilt and curvature of a track.",
      "Tilt",
      ["Down", "Level", "Up"],
      "Bend",
      ["Down", "None", "Up"],
      (x, t, c) => ((t - 1) * x) / 2 + ((c - 1) * x * x) / 2,
      "In y = ax + bx² the slope at zero depends on a. Curvature away from zero also depends on b.",
    ],
    [
      "differentials",
      "Taylor bend",
      "Match the quadratic correction to a straight prediction.",
      "Slope",
      ["Flat", "Rising"],
      "Quadratic term",
      ["Down", "None", "Up"],
      (x, s, q) => (s * x) / 2 + ((q - 1) * x * x) / 2,
      "The linear term predicts a small step. The quadratic correction scales with the square of its length.",
    ],
    [
      "differential_equations",
      "Damped spring",
      "Match how fast the bounce fades.",
      "Wiggles",
      ["1", "2", "3"],
      "Damping",
      ["None", "Gentle", "Strong"],
      (x, f, d) => Math.exp(-d * 2 * x) * Math.sin(tau * (f + 1) * x),
      "An underdamped linear oscillator has a sinusoidal solution with an exponential envelope.",
    ],
    [
      "electricity",
      "Capacitor transient",
      "Match how the stored voltage approaches its final value.",
      "Time constant",
      ["Fast", "Medium", "Slow"],
      "Final voltage",
      ["Half", "Full"],
      (x, t, v) => ((v + 1) / 2) * (1 - Math.exp(-x / [0.1, 0.25, 0.6][t])),
      "In a series RC step response, the time constant RC sets the charging speed and the source sets the final voltage.",
    ],
    [
      "civil",
      "Bridge vibration model",
      "Fit the measured wobble after one push.",
      "Frequency",
      ["Slow", "Medium", "Fast"],
      "Decay",
      ["Small", "Medium", "Large"],
      (x, f, d) => Math.exp(-(d + 1) * x) * Math.cos(tau * (f + 1) * x),
      "A single vibration mode has a characteristic frequency and damping. A real bridge has many modes.",
    ],
    [
      "statistics",
      "Fit the trend",
      "Match the trend in five observations.",
      "Slope",
      ["Down", "Flat", "Up"],
      "Starting height",
      ["Low", "Middle", "High"],
      (x, s, h) => (s - 1) * (x - 0.5) + (h - 1) / 2,
      "Matching sample heights fits a parameterized model. Noise can prevent any line from fitting every observation.",
      true,
    ],
    [
      "learning",
      "Fit a curved model",
      "Find settings that predict every training dot.",
      "Linear weight",
      ["−1", "0", "+1"],
      "Quadratic weight",
      ["−1", "0", "+1"],
      (x, a, b) => ((a - 1) * x) / 2 + ((b - 1) * x * x) / 2,
      "One input can supply multiple features such as x and x². Their weights enter the prediction linearly.",
      true,
    ],
  ];
  for (const [
    id,
    name,
    goal,
    labelA,
    optionsA,
    labelB,
    optionsB,
    f,
    idea,
    sampled,
  ] of models) {
    (Experiments[id] ||= []).push({
      name,
      play: ({ E, stage, solution, feedback, shuffle }) => {
        const parameters = optionsA.flatMap((_, i) =>
          optionsB.map((_, j) => [i, j]),
        );
        const xs = Array.from(
          { length: sampled ? 5 : 81 },
          (_, i) => i / (sampled ? 4 : 80),
        );
        const ref = shuffle(
          parameters.filter(([a, b]) =>
            xs.some((x) => Math.abs(f(x, 0, 0) - f(x, a, b)) > 1e-5),
          ),
        )[0];
        const config = [0, 0],
          g = svg(goal);
        g.setAttribute("viewBox", "0 0 500 260");
        g.classList.add("curve-lab");
        const px = (x) => 30 + 440 * x,
          py = (y) => 130 - 105 * y;
        for (let i = 0; i <= 8; i++)
          shape(g, "line", {
            x1: px(i / 8),
            x2: px(i / 8),
            y1: 16,
            y2: 242,
            stroke: "#d7e2dc",
          });
        shape(g, "line", {
          x1: 25,
          x2: 475,
          y1: 130,
          y2: 130,
          stroke: "#879b90",
        });
        const path = (p, n) =>
          Array.from({ length: n + 1 }, (_, i) =>
            [px(i / n), py(f(i / n, ...p))].join(","),
          ).join(" ");
        const live = shape(g, "polyline", {
          fill: "none",
          stroke: "#258296",
          "stroke-width": 4,
        });
        if (!sampled)
          shape(g, "polyline", {
            points: path(ref, 160),
            fill: "none",
            stroke: "#ad663a",
            "stroke-width": 3,
            "stroke-dasharray": "5 6",
          });
        for (let i = 0; i < 5; i++)
          shape(g, "circle", {
            cx: px(i / 4),
            cy: py(f(i / 4, ...ref)),
            r: 5,
            fill: "#d79842",
            stroke: "#744a26",
          });
        const tray = E("div", { class: "choices" });
        const cards = [optionsA, optionsB].map((list, i) =>
          E("button", {
            onclick: () => {
              config[i] = (config[i] + 1) % list.length;
              paint();
            },
          }),
        );
        const children = [labelA, labelB];
        function paint() {
          live.setAttribute("points", path(config, 160));
          cards.forEach((b, i) =>
            b.replaceChildren(
              E("small", { text: children[i] }),
              E("strong", { text: [optionsA, optionsB][i][config[i]] }),
            ),
          );
          const win = xs.every(
            (x) => Math.abs(f(x, ...ref) - f(x, ...config)) < 1e-5,
          );
          feedback.textContent = win
            ? "★ The model matches!"
            : "Tap the plot: left half changes " +
              labelA.toLowerCase() +
              ", right half changes " +
              labelB.toLowerCase() +
              ".";
        }
        g.onclick = (e) => {
          const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(
            g.getScreenCTM().inverse(),
          );
          cards[p.x < 250 ? 0 : 1].click();
        };
        tray.classList.add("wave-parameters");
        tray.append(...cards);
        stage.append(E("h2", { text: goal }), g, tray);
        solution(
          labelA +
            ": " +
            optionsA[ref[0]] +
            "\n" +
            labelB +
            ": " +
            optionsB[ref[1]] +
            "\n" +
            idea,
        );
        paint();
      },
    });
  }
})();
