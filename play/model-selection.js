// Fit polynomial coefficients by solving the small least-squares system.
// Penalizing nonconstant coefficients implements ridge regression.
(() => {
  const { svg, shape } = LessonKit;
  function fit(samples, degree, penalty = 0) {
    const n = degree + 1;
    const rows = Array.from({ length: n }, (_, i) => [
      ...Array.from(
        { length: n },
        (_, j) =>
          samples.reduce((sum, [x]) => sum + x ** (i + j), 0) +
          (i === j && i > 0 ? penalty : 0),
      ),
      samples.reduce((sum, [x, y]) => sum + x ** i * y, 0),
    ]);
    for (let j = 0; j < n; j++) {
      let pivot = j;
      for (let i = j + 1; i < n; i++)
        if (Math.abs(rows[i][j]) > Math.abs(rows[pivot][j])) pivot = i;
      [rows[j], rows[pivot]] = [rows[pivot], rows[j]];
      const divisor = rows[j][j];
      if (Math.abs(divisor) < 1e-12) continue;
      rows[j] = rows[j].map((v) => v / divisor);
      for (let i = 0; i < n; i++) {
        if (i === j) continue;
        const factor = rows[i][j];
        rows[i] = rows[i].map((v, k) => v - factor * rows[j][k]);
      }
    }
    const coefficients = rows.map((row) => row[n]);
    return (x) =>
      coefficients.reduceRight(
        (value, coefficient) => value * x + coefficient,
        0,
      );
  }
  const mse = (predict, dots) =>
    dots.reduce((sum, [x, y]) => sum + (predict(x) - y) ** 2, 0) / dots.length;
  function sampleData(round) {
    const powers = [0, 1.5, -1.5],
      curvature = powers[round % powers.length];
    const trend = (x) => 4 + (round % 2 ? -0.9 : 1.5) * x + curvature * x * x;
    const list = (positions, jitter) =>
      positions.map((x, i) => [
        x,
        trend(x) + jitter[i] * (round % 4 < 2 ? 1 : -1),
      ]);
    return {
      train: list([-1, -0.62, -0.08, 0.52, 1], [0.2, -0.9, 0.82, -0.72, 0.35]),
      validate: list([-0.92, -0.34, 0.23, 0.73], [0.12, -0.25, 0.12, -0.08]),
      test: list(
        [-0.83, -0.45, 0.11, 0.62, 0.92],
        [-0.09, 0.1, 0.25, -0.16, 0.06],
      ),
    };
  }
  const games = [
    ["learning", "A curve can fit too closely", "validate", "hs"],
    ["learning", "Choose a ridge penalty", "ridge", "ug"],
    ["learning", "Try each dot as a holdout", "folds", "ug"],
    ["statistics", "Compare test and training error", "validate", "hs"],
    ["statistics", "Leave-one-out cross-validation", "folds", "ug"],
  ];
  for (const [id, name, kind, tier] of games) {
    (Experiments[id] ||= []).push({
      name,
      tier,
      play: ({ E, stage, solution, feedback }, round) => {
        const { train, validate, test } = sampleData(round);
        const folds = kind === "folds",
          ridge = kind === "ridge";
        const choices = ridge
          ? [
              ["No penalty", 4, 0],
              ["Light penalty", 4, 0.03],
              ["Medium penalty", 4, 0.3],
              ["Strong penalty", 4, 3],
            ]
          : [
              ["Flat", 0, 0],
              ["Line", 1, 0],
              ["Bend", 2, 0],
              ["Wiggle", folds ? 3 : 4, 0],
            ];
        const predictors = choices.map(([, d, p]) => fit(train, d, p));
        const trialPredictors = choices.map(([, d, p]) =>
          folds
            ? train.map((_, i) =>
                fit(
                  train.filter((_, j) => i !== j),
                  d,
                  p,
                ),
              )
            : [],
        );
        const trainErrors = predictors.map((p) => mse(p, train));
        const validationErrors = predictors.map((p, i) =>
          folds
            ? train.reduce(
                (sum, point, j) => sum + mse(trialPredictors[i][j], [point]),
                0,
              ) / train.length
            : mse(p, validate),
        );
        const best = Math.min(...validationErrors);
        let model = 0,
          phase = "train",
          focus = 0,
          locked = false;
        const board = svg("Tap a data dot to inspect its prediction");
        board.classList.add("model-selection-board");
        board.setAttribute("viewBox", "0 0 500 250");
        const models = E("div", { class: "choices fit-models" });
        const actions = E("div", { class: "controls center" });
        const report = E("output", { class: "model-selection-score" });
        const choose = choices.map(([title], i) =>
          E("button", {
            text: title,
            onclick: () => {
              model = i;
              paint();
            },
          }),
        );
        models.append(...choose);
        const inspect = E("button", {
          text: folds ? "Inspect holdouts" : "Show checking dots",
          onclick: () => {
            phase = "validate";
            focus = 0;
            paint();
          },
        });
        const lock = E("button", {
          text: "Use this model on new dots",
          onclick: () => {
            if (phase !== "validate") return;
            locked = true;
            phase = "test";
            focus = 0;
            paint();
          },
        });
        actions.append(inspect, lock);
        const px = (x) => 48 + (x + 1) * 207;
        const fmt = (v) => v.toFixed(2);
        function paint() {
          board.replaceChildren();
          const dots =
            phase === "test"
              ? test
              : phase === "validate" && !folds
                ? validate
                : train;
          const prediction =
            phase === "validate" && folds
              ? trialPredictors[model][focus]
              : predictors[model];
          const samples = Array.from({ length: 91 }, (_, i) => -1 + i / 45);
          const limits = [...train, ...dots]
            .map(([, y]) => y)
            .concat(samples.map(prediction));
          const lo = Math.floor(Math.min(...limits)),
            hi = Math.ceil(Math.max(...limits));
          const py = (y) => 222 - ((y - lo) * 185) / Math.max(1, hi - lo);
          shape(board, "line", {
            x1: px(-1),
            y1: 222,
            x2: px(1),
            y2: 222,
            stroke: "#739084",
            "stroke-width": 2,
          });
          shape(board, "text", { x: 40, y: py(lo) + 4, "text-anchor": "end", "font-size": 10.5, fill: "#475569" }, String(lo));
          shape(board, "text", { x: 40, y: py(hi) + 4, "text-anchor": "end", "font-size": 10.5, fill: "#475569" }, String(hi));
          shape(board, "polyline", {
            points: samples
              .map((x) => [px(x), py(prediction(x))].join(","))
              .join(" "),
            fill: "none",
            stroke: "#4678ae",
            "stroke-width": 4,
          });
          const [x, y] = dots[focus],
            estimate = prediction(x);
          shape(board, "line", {
            x1: px(x),
            x2: px(x),
            y1: py(y),
            y2: py(estimate),
            stroke: "#9b5273",
            "stroke-width": 4,
            "stroke-dasharray": "4 3",
          });
          dots.forEach(([x, y], i) => {
            const highlighted = i === focus;
            const point = shape(board, "circle", {
              cx: px(x),
              cy: py(y),
              r: highlighted ? 11 : 9,
              fill:
                phase === "train" ||
                (phase === "validate" && folds && !highlighted)
                  ? "#f0c163"
                  : "#bd97cf",
              stroke: highlighted ? "#744762" : "#876c54",
              "stroke-width": highlighted ? 4 : 2,
              tabindex: 0,
              role: "button",
              "aria-label": "Dot " + (i + 1),
            });
            const select = () => {
              focus = i;
              paint();
              board.querySelectorAll("[role=button]")[i].focus();
            };
            point.onclick = select;
            point.onkeydown = (e) => {
              if ([" ", "Enter"].includes(e.key)) {
                e.preventDefault();
                select();
              }
            };
          });
          choose.forEach((button, i) => {
            button.disabled = locked;
            button.setAttribute("aria-pressed", String(model === i));
          });
          inspect.hidden = phase !== "train";
          lock.hidden = phase !== "validate";
          actions.hidden = locked;
          const checked = validationErrors[model];
          report.textContent =
            "Dot " +
            fmt(y) +
            " · Guess " +
            fmt(estimate) +
            " · " +
            (phase === "test"
              ? "New dot error " + fmt(mse(prediction, test))
              : phase === "validate"
                ? `Practice ${fmt(trainErrors[model])} · Checking ${fmt(checked)}`
                : "Practice error " + fmt(trainErrors[model]));
          const good = checked <= best + 1e-7;
          if (phase === "test") {
            if (good) LessonKit.B.sfx?.win();
            else LessonKit.B.sfx?.boing();
          }
          feedback.textContent =
            phase === "test"
              ? good
                ? "★ You chose using the checking dots."
                : "This model had a higher checking error. Compare again with a new round."
              : phase === "train"
                ? "Tap a curve choice or a dot. Then look at fresh checking dots."
                : "Try each model. Use the smallest checking error to choose.";
          const winner = validationErrors.indexOf(best);
          solution(
            "Try " +
              choices[winner][0] +
              ". Checking error " +
              fmt(best) +
              ".\n" +
              (folds
                ? "Each gold dot takes a turn being left out of the fit. Average the squared errors at the held-out dots."
                : ridge
                  ? "The penalty shrinks polynomial coefficients other than the constant. Tune it with the checking dots."
                  : "A wiggly curve can fit noisy practice dots. Checking dots compare predictions on examples left out of fitting.") +
              "\nThe final test dots are for evaluating the chosen model.",
          );
        }
        stage.append(
          E("h2", {
            text: folds
              ? "Which curve predicts a dot it did not see?"
              : ridge
                ? "Can a gentler curve predict new dots?"
                : "Pick a curve that works on new dots.",
          }),
          board,
          models,
          report,
          actions,
        );
        paint();
      },
    });
  }
})();
