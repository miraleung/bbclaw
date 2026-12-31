// A toy scanner assigns a number to each seed. Live SVG cutoff & metric gauge
// shows hits, misses, false alarms, and mode-specific score in real time.
(() => {
  const { shape } = LessonKit;
  const chapters = [
    [
      "learning",
      "Train a threshold",
      "Make the fewest mistakes on the practice seeds.",
      "train",
      "Training error counts the wrong predictions on the examples used to choose a rule.",
      "hs",
    ],
    [
      "learning",
      "Test on fresh seeds",
      "Choose the best cut on the practice tray. Then inspect the test tray.",
      "test",
      "A held-out tray is seen only after training. Even the best training cut can miss new examples.",
      "hs",
    ],
    [
      "learning",
      "Unequal mistake costs",
      "A missed sprout costs three stars. An empty seed waved through costs one. Spend the fewest stars.",
      "weighted",
      "Expected cost changes the optimal threshold when mistakes have different consequences.",
      "ug",
    ],
    [
      "statistics",
      "Classification errors",
      "Predict which seeds sprout with the fewest wrong guesses.",
      "train",
      "False alarms and missed sprouts add up to the total number of mistakes.",
      "7-12",
    ],
    [
      "statistics",
      "A perfect-recall gate",
      "Catch every sprout. Among those gates, choose the one with the fewest false alarms.",
      "recall",
      "Recall divides true positives by all actual positives. Requiring full recall can increase false positives.",
      "ug",
    ],
    [
      "medicine",
      "Sensitivity in a toy screen",
      "Catch every sprout with the fewest empty seeds in the basket.",
      "recall",
      "Sensitivity is the share of actual positives detected. Here the actual outcome is whether a seed sprouted.",
      "ug",
    ],
    [
      "medicine",
      "Specificity in a toy screen",
      "Keep every empty seed out. Catch as many sprouts as that allows.",
      "specific",
      "Specificity counts true negatives among actual negatives. Raising a threshold can trade sensitivity for specificity.",
      "ug",
    ],
    [
      "medicine",
      "Predictive value",
      "Send at least two seeds through. Make the biggest share of them sprouts.",
      "precision",
      "Positive predictive value asks what fraction of positive predictions are true. Changing the mix of seeds changes this fraction.",
      "ug",
    ],
    [
      "vision",
      "Threshold a detector",
      "Keep the most real sprouts while making no false detections.",
      "specific",
      "A detector threshold turns a continuous response into a yes or no decision.",
      "hs",
    ],
    [
      "biology",
      "Test a marker",
      "See how well the score predicts sprouting on a fresh tray.",
      "test",
      "A marker can predict an outcome without causing it. A separate sample checks how well the rule transfers.",
      "7-12",
    ],
    [
      "writing",
      "Support a numerical claim",
      "Make the claim ‘most of my chosen seeds sprout’ as strong as possible. Choose at least two.",
      "precision",
      "Show the numerator and denominator together. Two sprouts out of two and two out of twelve support different claims.",
      "7-12",
    ],
  ];

  for (const [id, name, goal, kind, idea, tier] of chapters) {
    (Experiments[id] ||= []).push({
      name,
      tier,
      play: ({ B, E, stage, solution, feedback, shuffle }) => {
        function tray() {
          return shuffle(
            [0, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 7].map((score, i) => ({
              score,
              yes:
                i < 2
                  ? false
                  : i >= 10
                    ? true
                    : Math.random() < (score + 1) / 8,
            })),
          );
        }
        const train = tray(),
          test = tray();
        const counts = (list, t) =>
          list.reduce(
            (c, s) => {
              const positive = s.score >= t;
              c[
                s.yes
                  ? positive
                    ? "hit"
                    : "miss"
                  : positive
                    ? "alarm"
                    : "reject"
              ]++;
              return c;
            },
            { hit: 0, miss: 0, alarm: 0, reject: 0 },
          );
        const cost = (c) => {
          if (kind === "weighted") return 3 * c.miss + c.alarm;
          if (kind === "recall") return 20 * c.miss + c.alarm;
          if (kind === "specific") return 20 * c.alarm + c.miss;
          if (kind === "precision")
            return c.hit + c.alarm < 2 ? 2 : -c.hit / (c.hit + c.alarm);
          return c.miss + c.alarm;
        };
        const gates = Array.from({ length: 9 }, (_, t) => t),
          loss = gates.map((t) => cost(counts(train, t))),
          best = Math.min(...loss);
        const witness = loss.indexOf(best);
        let threshold = loss.findIndex((v) => v > best),
          tested = false;
        if (threshold < 0) threshold = 0;

        const meterSvg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
        meterSvg.setAttribute("viewBox", "0 0 600 66");
        meterSvg.setAttribute("role", "img");
        meterSvg.setAttribute("aria-label", "Confusion matrix summary bar");
        meterSvg.style.width = "100%";
        meterSvg.style.height = "min(10dvh, 66px)";

        const lanes = E("div", {
          class: "seed-lanes",
          "aria-label": "Seed score gates",
        });
        const output = E("output", { class: "gate-scoreboard" });
        const testButton = E("button", {
          text: "Check fresh tray",
          onclick: () => {
            tested = true;
            B.sfx?.win();
            paint();
          },
        });

        function metricLabel(c) {
          if (kind === "weighted") return `Star cost: ${3 * c.miss + c.alarm} ⭐`;
          if (kind === "precision") {
            const tot = c.hit + c.alarm;
            return `Precision: ${tot ? Math.round((100 * c.hit) / tot) : 0}% (${c.hit}/${tot})`;
          }
          if (kind === "recall") {
            const pos = c.hit + c.miss;
            return `Sensitivity: ${pos ? Math.round((100 * c.hit) / pos) : 0}%`;
          }
          if (kind === "specific") {
            const neg = c.alarm + c.reject;
            return `Specificity: ${neg ? Math.round((100 * c.reject) / neg) : 0}%`;
          }
          return `Errors: ${c.miss + c.alarm}`;
        }

        function paintMeter(c) {
          meterSvg.replaceChildren();
          const items = [
            ["Caught 🌱", c.hit, "#D4F3E0", "#0F4D27", 8, 128],
            ["Missed 🌱", c.miss, "#fee2e2", "#991b1b", 144, 128],
            ["False alarm ○", c.alarm, "#FDE9C6", "#662D04", 280, 136],
            [metricLabel(c), "", "#D9EFFD", "#0B4166", 424, 168],
          ];
          items.forEach(([lbl, val, fill, ink, x, w]) => {
            shape(meterSvg, "rect", { x, y: 10, width: w, height: 46, rx: 10, fill, stroke: "var(--line)" });
            shape(meterSvg, "text", { x: x + w / 2, y: 38, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: ink }, val === "" ? lbl : `${lbl}: ${val}`);
          });
        }

        function paint() {
          const list = tested ? test : train,
            c = counts(list, threshold);
          paintMeter(c);
          lanes.replaceChildren(
            ...gates.map((t) => {
              const seeds = list.filter((s) => s.score === t);
              const button = E(
                "button",
                {
                  "aria-label": "Set gate to " + t,
                  "aria-pressed": threshold === t,
                  class: "seed-lane " + (t >= threshold ? "passing" : ""),
                  onclick: () => {
                    if (!tested) {
                      threshold = t;
                      paint();
                      if (loss[threshold] === best) B.sfx?.win();
                      else B.sfx?.pop();
                    }
                  },
                },
                [
                  E("span", {
                    text:
                      seeds.map((s) => (s.yes ? "🌱" : "○")).join("\n") || "·",
                  }),
                  E("strong", { text: t === 8 ? "8 (none)" : String(t) }),
                ],
              );
              button.disabled = tested;
              return button;
            }),
          );
          output.textContent =
            (tested ? "Fresh tray · " : "") +
            "Caught " +
            c.hit +
            " · missed " +
            c.miss +
            " · false alarms " +
            c.alarm +
            " · " +
            metricLabel(c);
          const good = loss[threshold] === best;
          feedback.textContent = tested
            ? "★ Training errors: " +
              (counts(train, threshold).miss + counts(train, threshold).alarm) +
              ". Fresh errors: " +
              (c.miss + c.alarm) +
              "."
            : good
              ? "★ This gate meets the goal!"
              : "Tap a score gate below. Everything at that score or higher gets admitted.";
          testButton.disabled = !good || tested;
        }

        stage.append(
          E("h2", { text: goal }),
          E("p", { text: "🌱 Sprouted seed     ○ Empty seed", style: "margin:0;font-size:13px" }),
          meterSvg,
          lanes,
          output,
        );
        if (kind === "test") stage.append(testButton);
        const c = counts(train, witness);
        solution(
          "One best gate: " +
            witness +
            " and above.\n" +
            c.hit +
            " caught, " +
            c.miss +
            " missed, " +
            c.alarm +
            " false alarms.\n" +
            idea,
        );
        paint();
      },
    });
  }
})();
