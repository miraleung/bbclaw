(() => {
  const projects = [
    {
      app: "physics",
      name: "Make the ramp race fair",
      question: "Which ramp sends the same sled farther?",
      icon: "🛷",
      specimens: ["Short ramp", "Tall ramp"],
      settings: [
        ["🟦", "Tile"],
        ["🟫", "Carpet"],
      ],
      change: "floor",
      test: "Release both sleds",
      unit: "cm",
      outcome: "The taller ramp sent the sled farther in these trials.",
      distractor: "The short ramp sent the sled farther in these trials.",
      note: "Compare ramps on the same floor. A rougher surface can slow the sled, so changing the floor and the height together gives two possible reasons.",
      model: (side, setting, jitter) => 47 + 23 * side - 28 * setting + jitter,
      display: "ramp",
      scale: 80,
      tier: "7-12",
    },
    {
      app: "biology",
      name: "Compare the sprouts’ light",
      question: "Which tray grows more green leaves?",
      icon: "🌱",
      specimens: ["Dim window", "Bright window"],
      settings: [
        ["💧", "Watered"],
        ["🏜️", "Drier soil"],
      ],
      change: "watering",
      test: "Grow both trays",
      unit: "green leaves",
      outcome: "The bright tray grew more green leaves in these trials.",
      distractor: "The dim tray grew more green leaves in these trials.",
      note: "Use the same soil and watering in both trays. Count green leaves. A seedling can stretch toward light, so taller does not always mean it grew more leaves.",
      model: (side, setting, jitter) =>
        5 + 3 * side - 4 * setting + Math.sign(jitter),
      display: "garden",
      scale: 10,
      tier: "3-6",
    },
  ];

  for (const project of projects) {
    (Experiments[project.app] ||= []).push({
      name: project.name,
      tier: project.tier,
      play: ({ E, stage, feedback, solution, shuffle }) => {
        const setup = [0, 1];
        const evidence = [];
        const trialNoise = shuffle([
          [-2, 1],
          [0, -2],
          [2, 0],
        ]);
        const same = () => setup[0] === setup[1];
        const confounded = "We changed two things, so we need a fair test.";
        const claims = shuffle([
          project.outcome,
          project.distractor,
          confounded,
        ]);
        const bench = E("div", { class: "paired-science-board" });
        const notebook = E("div", {
          class: "paired-science-log",
          "aria-label": "Trial measurements",
        });
        const report = E("div", { class: "choices paired-science-claims" });
        let active = -1;
        let choice = "";
        function measure() {
          const noise = trialNoise[evidence.length];
          evidence.push(
            setup.map((setting, side) =>
              project.model(side, setting, noise[side]),
            ),
          );
          active = evidence.length - 1;
          draw();
        }
        function reset() {
          evidence.splice(0);
          active = -1;
          choice = "";
          draw();
        }
        function scene(side) {
          const [token, label] = project.settings[setup[side]];
          const observed = active >= 0 ? evidence[active][side] : 0;
          const art = E(
            "span",
            {
              class: "paired-science-art " + project.display,
              "aria-hidden": "true",
            },
            [E("span", { class: "specimen", text: project.icon })],
          );
          art.style.setProperty(
            "--trace",
            (100 * observed) / project.scale + "%",
          );
          if (active >= 0) {
            art.classList.add("measured");
            if (project.display === "garden")
              art.append(
                E("span", {
                  class: "sprout-leaves",
                  text: "🍃".repeat(observed),
                }),
              );
          }
          const control = E(
            "button",
            {
              class: "paired-science-setting",
              "aria-label":
                project.specimens[side] +
                ", " +
                label +
                ". Change " +
                project.change,
              onclick: () => {
                setup[side] = 1 - setup[side];
                draw();
              },
            },
            [
              E("strong", { text: project.specimens[side] }),
              art,
              E("small", { text: token + " " + label }),
            ],
          );
          control.disabled = evidence.length > 0;
          return control;
        }
        function draw() {
          const tested = evidence.length === 3;
          const expected = same() ? project.outcome : confounded;
          const launch = E("button", {
            class: "primary paired-science-run",
            text:
              "▶ " +
              project.test +
              " · " +
              Math.min(evidence.length + 1, 3) +
              " / 3",
            onclick: measure,
          });
          const actions = E("div", { class: "paired-science-actions" });
          if (!tested) actions.append(launch);
          if (evidence.length) actions.append(resetButton);
          bench.replaceChildren(scene(0), scene(1), actions);
          notebook.replaceChildren(
            ...evidence.map(([left, right], index) =>
              E("button", {
                "aria-label":
                  "Trial " +
                  (index + 1) +
                  ": " +
                  left +
                  " and " +
                  right +
                  " " +
                  project.unit,
                "aria-pressed": String(active === index),
                text: left + " · " + right,
                onclick: () => {
                  active = index;
                  draw();
                },
              }),
            ),
          );
          report.replaceChildren();
          if (tested)
            report.append(
              ...claims.map((text) =>
                E("button", {
                  text,
                  "aria-pressed": String(choice === text),
                  onclick: () => {
                    choice = text;
                    draw();
                  },
                }),
              ),
            );
          const trialResult =
            active < 0
              ? ""
              : evidence[active].join(" and ") + " " + project.unit + ". ";
          feedback.textContent =
            choice === expected
              ? same()
                ? "★ Your fair test supports that result."
                : "Good catch. Start a new comparison and make the setups match."
              : trialResult +
                (tested
                  ? "Which report can you give?"
                  : evidence.length
                    ? "Run three pairs to fill your notebook."
                    : "Tap the pictured setups to change the " +
                      project.change +
                      ", then run a pair.");
          solution(
            (tested
              ? expected + "\n"
              : "Match the " + project.change + " before you test.\n") +
              project.note,
          );
        }
        const resetButton = E("button", {
          class: "paired-science-reset",
          text: "↺ New comparison",
          onclick: reset,
        });
        stage.append(
          E("h2", { text: project.question }),
          bench,
          notebook,
          report,
        );
        draw();
      },
    });
  }
})();
