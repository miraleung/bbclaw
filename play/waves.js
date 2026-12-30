// Sample analytic functions on a common axis. All activities use silent graphs.
(() => {
  const { svg, shape } = LessonKit,
    tau = 2 * Math.PI;
  const models = [
    [
      "calculus",
      "Recover the antiderivative",
      "Match the height of a tank filled by a steady stream.",
      "Flow",
      ["Slow", "Medium", "Fast"],
      "Initial level",
      ["Empty", "Quarter full"],
      (x, a, b) => ((a + 1) * x) / 4 + b / 4,
      "Integrating a constant flow gives a straight line. The initial condition selects one member of the family of antiderivatives.",
      false,
      "hs",
    ],
    [
      "calculus",
      "Accumulating a changing rate",
      "Fit the distance curve for a cart whose speed rises steadily.",
      "Acceleration",
      ["Gentle", "Strong"],
      "Initial speed",
      ["Stopped", "Moving"],
      (x, a, b) => ((a + 1) * x * x) / 4 + (b * x) / 3,
      "The area under v(t) = v₀ + at gives displacement v₀t + at²/2.",
      false,
      "hs",
    ],
    [
      "differentials",
      "Taylor remainder",
      "Match the gap left after a local straight-line prediction.",
      "Power",
      ["Square", "Cube", "Fourth"],
      "Scale",
      ["Half", "One"],
      (x, a, b) => ((b + 1) / 2) * x ** (a + 2),
      "These curves have zero value and slope at the origin. Their first nonzero power controls how quickly the linearization error shrinks.",
      false,
      "ug",
    ],
    [
      "multivariable",
      "Slice a bowl",
      "Trace the cross section where a plane cuts a bowl.",
      "Crosswise offset",
      ["Center", "Half", "One"],
      "Bowl width",
      ["Wide", "Narrow"],
      (x, a, b) => ((b + 1) * (2 * x - 1) ** 2 + (a / 2) ** 2) / 3,
      "Holding one coordinate fixed in an elliptic paraboloid leaves a one-dimensional quadratic slice.",
      false,
      "ug",
    ],
    [
      "differential_equations",
      "Approach equilibrium",
      "Fit a cooling curve as it approaches room temperature.",
      "Cooling rate",
      ["Slow", "Medium", "Fast"],
      "Room level",
      ["Low", "High"],
      (x, a, b) => b * 0.3 + (1 - b * 0.3) * Math.exp(-(a + 1) * 2 * x),
      "Newton cooling makes the rate proportional to the difference from the ambient temperature.",
      false,
      "hs",
    ],
    [
      "quantum",
      "Position probability",
      "Match the bands where a particle in a box is likely to be found.",
      "Mode",
      ["One", "Two", "Three"],
      "Window",
      ["Full box", "First half"],
      (x, a, b) => Math.sin((Math.PI * (a + 1) * x) / (b + 1)) ** 2,
      "The graph shows relative probability density, the square of the standing-wave amplitude. Different modes have different internal nodes.",
      false,
      "ug",
    ],
    [
      "algebra",
      "Absolute value valley",
      "Move and steepen the V-shaped path.",
      "Corner",
      ["Left", "Middle", "Right"],
      "Steepness",
      ["Gentle", "Steep"],
      (x, a, b) => ((b + 1) * Math.abs(x - (a + 1) / 4)) / 2,
      "Absolute value measures distance from the corner. Its two linear sides have equal and opposite slopes.",
      false,
      "7-12",
    ],
    [
      "fractions",
      "A fraction of a ramp",
      "Fit the height gained from zero to one whole step.",
      "Numerator",
      ["One", "Two", "Three"],
      "Denominator",
      ["Three", "Four", "Five"],
      (x, a, b) => ((a + 1) * x) / (b + 3),
      "The rise for one whole step is the numerator divided by the denominator. Equivalent fractions give the same slope.",
      false,
      "7-12",
    ],
    [
      "combinatorics",
      "Coin trial tree",
      "Match the coin probability curve (all heads vs at least one tail).",
      "Number of tosses",
      ["One", "Two", "Three"],
      "Event",
      ["All heads", "At least one tail"],
      (x, a, b) => (b ? 1 - x ** (a + 1) : x ** (a + 1)),
      "Independent branches multiply. The complement of all heads is at least one tail; their probabilities sum to one.",
      false,
      "7-12",
    ],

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
      false,
      "7-12",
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
      false,
      "hs",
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
      false,
      "hs",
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
      false,
      "hs",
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
      false,
      "hs",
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
      false,
      "ug",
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
      "ug",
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
      false,
      "hs",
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
      false,
      "ug",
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
      false,
      "ug",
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
      false,
      "hs",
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
      false,
      "ug",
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
      "hs",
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
      "hs",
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
    tier,
  ] of models) {
    (Experiments[id] ||= []).push({
      name,
      tier,
      play: ({ B, E, stage, solution, feedback, shuffle }) => {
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
        const sampleVals = parameters.flatMap(([a, b]) =>
          Array.from({ length: 17 }, (_, i) => f(i / 16, a, b)),
        );
        const unitOnly = Math.min(...sampleVals) >= -1e-6 && Math.max(...sampleVals) <= 1.0001;
        const config = [0, 0],
          g = svg(goal);
        g.setAttribute("viewBox", "0 0 500 260");
        g.classList.add("curve-lab");
        const px = (x) => 38 + 432 * x,
          py = unitOnly ? (y) => 228 - 190 * y : (y) => 130 - 105 * y;
        for (let i = 0; i <= 8; i++)
          shape(g, "line", {
            x1: px(i / 8),
            x2: px(i / 8),
            y1: 16,
            y2: 236,
            stroke: "#d7e2dc",
          });
        shape(g, "line", {
          x1: 34,
          x2: 475,
          y1: py(0),
          y2: py(0),
          stroke: "#879b90",
        });
        for (const [xt, lbl] of [[0, "0"], [0.5, "0.5"], [1, "1"]]) {
          shape(g, "text", { x: px(xt), y: 252, "text-anchor": "middle", "font-size": 11, fill: "#475569" }, lbl);
        }
        for (const [yv, lbl] of unitOnly ? [[0, "0"], [0.5, "0.5"], [1, "1"]] : [[-1, "−1"], [0, "0"], [1, "+1"]]) {
          shape(g, "text", { x: 28, y: py(yv) + 4, "text-anchor": "end", "font-size": 11, fill: "#475569" }, lbl);
        }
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
        const playSound = () => {
          if (id !== "music_theory" || !window.BabySynth) return;
          const base = 220;
          if (name === "Harmonic fingerprint") {
            window.BabySynth.playChord([base, base * (config[0] + 2)], 0.45);
          } else {
            window.BabySynth.playChord([base * (config[0] + 1)], 0.45);
          }
        };
        const cards = [optionsA, optionsB].map((list, i) =>
          E("button", {
            onclick: () => {
              config[i] = (config[i] + 1) % list.length;
              paint();
              playSound();
            },
          }),
        );
        const children = [labelA, labelB];
        function paint(silent) {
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
          const aliased = win && sampled && (config[0] !== ref[0] || config[1] !== ref[1]);
          if (!silent) {
            if (win) B.sfx?.win();
            else B.sfx?.pop();
          }
          feedback.textContent = win
            ? aliased
              ? "★ Aliased match! " + idea
              : "★ The model matches!"
            : "Grab the blue curve and bring it to the gold marks.";
        }
        // Fit several touched positions together. A single crossing can match
        // many curves; dragging through a second location disambiguates them.
        let samples = [];
        LessonKit.drag(g, (gx, gy, event) => {
          const x = Math.max(0, Math.min(1, (gx - 38) / 432));
          const y = unitOnly ? (228 - gy) / 190 : (130 - gy) / 105;
          if (event.type === "pointerdown") samples = [];
          samples.push([x, y]);
          if (samples.length > 30) samples.shift();
          const error = ([a, b]) =>
            samples.reduce(
              (sum, [at, height]) => sum + (f(at, a, b) - height) ** 2,
              0,
            );
          const nearest = parameters.reduce(
            (best, p) => (error(p) < error(best) ? p : best),
            config,
          );
          [config[0], config[1]] = nearest;
          paint();
        });
        tray.classList.add("wave-parameters");
        tray.append(...cards);
        const head = E("h2", { text: goal });
        if (id === "music_theory") {
          head.append(" ", E("button", { type: "button", class: "mini-sound", text: "🔊", "aria-label": "Hear string", onclick: playSound }));
        }
        stage.append(head, g, tray);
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
        paint(true);
      },
    });
  }
})();
