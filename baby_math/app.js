(() => {
  const B = BabyApps,
    E = B.el;
  const { main } = B.shell({
    title: "Number Playground",
    icon: "🔢",
    subtitle: "Count a little. Build a lot. See how numbers work.",
    help: "Pick addition, subtraction, multiplication, or division. Use the big minus and plus buttons to choose numbers. Next step shows one small piece of the working; Watch it grow plays every step. Switch between number blocks and apples. Division shares objects into baskets and shows leftovers and the repeated subtraction. Numbers go up to 12; basket counts go up to 6. Your turn offers number puzzles in two sizes; use the walkthrough whenever you need a clue. No hidden shortcuts.",
  });
  let a = 4,
    b = 2,
    mode = "add",
    step = 0,
    pictures = false,
    timer = null;
  const modes = {
    add: ["+", "Add"],
    subtract: ["−", "Take away"],
    multiply: ["×", "Groups"],
    divide: ["÷", "Share"],
  };
  const modesBox = E("div", { class: "math-modes" }),
    scene = E("div", { class: "math-scene", "aria-hidden": "true" }),
    equation = E("div", { class: "math-equation", "aria-label": "Equation" }),
    explanation = E("p", { class: "math-explanation", role: "status" }),
    work = E("p", { class: "math-work" }),
    dots = E("div", { class: "math-steps", "aria-hidden": "true" });
  for (const [key, [symbol, label]] of Object.entries(modes))
    modesBox.append(
      E(
        "button",
        {
          "aria-pressed": key === mode,
          onclick: () => {
            mode = key;
            if (mode === "divide") b = Math.max(1, Math.min(6, b));
            if (mode === "subtract" && b > a) b = a;
            reset();
          },
        },
        [E("span", { text: symbol }), document.createTextNode(label)],
      ),
    );
  const outputs = [];
  function picker(which) {
    const output = E("output", {
      "aria-label": which === "a" ? "First number" : "Second number",
    });
    outputs.push(output);
    return E("div", { class: "number-picker" }, [
      E("button", {
        "aria-label": "Decrease " + which,
        text: "−",
        onclick: () => change(which, -1),
      }),
      output,
      E("button", {
        "aria-label": "Increase " + which,
        text: "+",
        onclick: () => change(which, 1),
      }),
    ]);
  }
  function change(which, delta) {
    if (which === "a") a = Math.max(0, Math.min(12, a + delta));
    else
      b = Math.max(
        mode === "divide" ? 1 : 0,
        Math.min(mode === "divide" ? 6 : 12, b + delta),
      );
    if (mode === "subtract" && b > a) {
      if (which === "a") b = a;
      else a = b;
    }
    reset();
  }
  const style = E("button", {
    text: "🍎 Use pictures",
    "aria-pressed": "false",
    onclick: () => {
      pictures = !pictures;
      style.textContent = pictures ? "🧱 Use blocks" : "🍎 Use pictures";
      style.setAttribute("aria-pressed", String(pictures));
      render();
    },
  });
  const next = E("button", {
      class: "primary",
      text: "Next step →",
      onclick: () => {
        stop();
        if (step < maxStep()) {
          step++;
          render();
        }
      },
    }),
    play = E("button", {
      text: "▶ Watch it grow",
      onclick: () => {
        if (timer) {
          stop();
          return;
        }
        if (step >= maxStep()) step = 0;
        render();
        play.textContent = "Ⅱ Pause";
        timer = setInterval(() => {
          if (step >= maxStep()) {
            stop();
            return;
          }
          step++;
          render();
        }, 1100);
      },
    });
  main.append(
    modesBox,
    E("div", { class: "panel" }, [
      E("div", { class: "split" }, [picker("a"), picker("b")]),
      equation,
      scene,
      explanation,
      work,
      dots,
      E("div", { class: "controls center" }, [
        next,
        play,
        E("button", { text: "↺ Start again", onclick: reset }),
        style,
      ]),
    ]),
  );
  const challengeChoices = E("div", { class: "controls center" }),
    challengePrompt = E("p", {
      class: "quiz-prompt",
      role: "status",
      text: "Ready for a little number puzzle?",
    });
  const difficulty = E("select", { "aria-label": "Challenge difficulty" });
  [
    ["5", "Little numbers · up to 5"],
    ["12", "Bigger numbers · up to 12"],
  ].forEach(([value, text]) => difficulty.append(E("option", { value, text })));
  const challenge = E("section", { class: "panel listening-game" }, [
    E("h2", { text: "🌟 Your turn" }),
    challengePrompt,
    E("div", { class: "controls center" }, [
      difficulty,
      E("button", { text: "🎲 New puzzle", onclick: newPuzzle }),
    ]),
    challengeChoices,
  ]);
  main.append(challenge);
  function newPuzzle() {
    const limit = Number(difficulty.value);
    a = 1 + Math.floor(Math.random() * limit);
    b = 1 + Math.floor(Math.random() * Math.min(limit, 6));
    if (mode === "subtract" && b > a) [a, b] = [b, a];
    if (mode === "divide") a = Math.floor(a / b) * b;
    reset();
    const answer =
      mode === "add"
        ? a + b
        : mode === "subtract"
          ? a - b
          : mode === "multiply"
            ? a * b
            : Math.floor(a / b);
    challengePrompt.textContent =
      "What is " +
      a +
      " " +
      modes[mode][0] +
      " " +
      b +
      "? Use Next step if you want a clue.";
    const options = [answer, answer + 1, Math.max(0, answer - 1)];
    if (new Set(options).size < 3) options[2] = answer + 2;
    options.sort(() => Math.random() - 0.5);
    let solved = false;
    challengeChoices.replaceChildren(
      ...options.map((n) =>
        E("button", {
          class: "number-answer",
          text: n,
          onclick: () => {
            if (solved) return;
            if (n === answer) {
              solved = true;
              challengePrompt.textContent =
                "🌟 Yes! " +
                a +
                " " +
                modes[mode][0] +
                " " +
                b +
                " = " +
                answer;
              step = maxStep();
              render();
            } else
              challengePrompt.textContent =
                "Have another try. Count the pictures, or use Next step.";
          },
        }),
      ),
    );
  }
  function maxStep() {
    return mode === "add"
      ? b + 1
      : mode === "subtract"
        ? b + 1
        : mode === "multiply"
          ? a + 1
          : a + 1;
  }
  function stop() {
    clearInterval(timer);
    timer = null;
    play.textContent = "▶ Watch it grow";
  }
  function reset() {
    challengeChoices.replaceChildren();
    challengePrompt.textContent = "Ready for a little number puzzle?";
    stop();
    step = 0;
    render();
  }
  function group(count, label, color, removed = 0) {
    const box = E("div", { class: "math-group" });
    for (let i = 0; i < count; i++)
      box.append(
        E("span", {
          class:
            "math-item" +
            (pictures ? " picture" : "") +
            (i >= count - removed ? " removed" : ""),
          style: "--item-color:" + color,
          text: pictures ? "🍎" : i === 0 ? "••" : "",
        }),
      );
    box.append(E("span", { class: "group-label", text: label }));
    return box;
  }
  function render() {
    outputs[0].textContent = a;
    outputs[1].textContent = b;
    [...modesBox.children].forEach((node, i) =>
      node.setAttribute("aria-pressed", String(Object.keys(modes)[i] === mode)),
    );
    const done = step === maxStep();
    const answer =
      mode === "add"
        ? a + b
        : mode === "subtract"
          ? a - b
          : mode === "multiply"
            ? a * b
            : Math.floor(a / b);
    equation.replaceChildren(
      E("span", { text: a }),
      E("span", { text: modes[mode][0] }),
      E("span", { text: b }),
      E("span", { text: "=" }),
      E("span", { class: "answer", text: done ? answer : "?" }),
    );
    scene.replaceChildren();
    let description = "",
      working = "";
    if (mode === "add") {
      const moved = Math.min(step, b);
      scene.append(
        group(a + moved, a + moved + " together", "#e9ba5d"),
        E("span", { class: "math-plus", text: "+" }),
        group(b - moved, b - moved + " to join", "#91c8af"),
      );
      description = done
        ? "Altogether, we have " + answer + "!"
        : step === 0
          ? "Start with " + a + ". Add " + b + " more."
          : "One more joins! Now we have " + (a + moved) + ".";
      working = Array.from({ length: moved + 1 }, (_, i) => a + i).join(" → ");
    } else if (mode === "subtract") {
      const removed = Math.min(step, b);
      scene.append(group(a, a - removed + " left", "#e9ba5d", removed));
      description = done
        ? answer + " left!"
        : step === 0
          ? "Start with " + a + ". Take away " + b + "."
          : "Take one away. " + (a - removed) + " left.";
      working = a + " − " + removed + " = " + (a - removed);
    } else if (mode === "multiply") {
      const groups = Math.min(step, a);
      for (let i = 0; i < groups; i++)
        scene.append(
          group(
            b,
            "Group " + (i + 1),
            "hsl(" + ((i * 47 + 38) % 360) + " 55% 70%)",
          ),
        );
      if (!groups) scene.append(E("span", { class: "math-plus", text: "🧺" }));
      description = done
        ? a + " groups of " + b + " make " + answer + "!"
        : "Build " +
          a +
          " groups with " +
          b +
          " in each. " +
          groups +
          " groups so far.";
      working = groups
        ? Array(groups).fill(b).join(" + ") + " = " + groups * b
        : "No groups yet.";
    } else {
      const shared = Math.min(step, a);
      for (let i = 0; i < b; i++) {
        const count = Math.floor(shared / b) + (i < shared % b ? 1 : 0);
        scene.append(
          group(
            count,
            "Basket " + (i + 1),
            "hsl(" + ((i * 53 + 38) % 360) + " 55% 70%)",
          ),
        );
      }
      if (a - shared > 0)
        scene.append(group(a - shared, "Still to share", "#dfc6e6"));
      const remainder = a % b;
      description = done
        ? "Each basket gets " +
          answer +
          ". " +
          (remainder
            ? remainder + " left over for equal sharing."
            : "Nothing left over!")
        : step === 0
          ? "Share " + a + " objects into " + b + " baskets."
          : "Share one at a time. " + shared + " of " + a + " shared.";
      if (done && remainder) {
        scene.replaceChildren();
        for (let i = 0; i < b; i++)
          scene.append(group(answer, "Basket " + (i + 1), "#91c8af"));
        scene.append(group(remainder, "Left over", "#dfc6e6"));
      }
      const rounds = Math.floor(shared / b);
      working = Array.from({ length: rounds }, () => b).reduce(
        (acc, n, i) => acc + " → " + (a - (i + 1) * n),
        String(a),
      );
      if (done)
        working +=
          " · " +
          a +
          " = " +
          b +
          " × " +
          answer +
          (remainder ? " + " + remainder : "");
    }
    explanation.textContent = description;
    work.textContent = working;
    dots.replaceChildren(
      ...Array.from({ length: maxStep() + 1 }, (_, i) =>
        E("span", { class: "math-dot" + (i <= step ? " done" : "") }),
      ),
    );
    next.disabled = done;
  }
  window.addEventListener("pagehide", stop);
  render();
})();
