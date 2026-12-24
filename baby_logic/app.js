(() => {
  const { E, create, select } = LessonKit;
  const ui = create({
    title: "Light Lab",
    icon: "💡",
    subtitle: "Two switches. A rule. A little light.",
    prompt: "Can you make the light shine?",
    help: "Tap A and B to switch them on or off. Choose a rule gate. Add a NOT gate after it to flip the answer. Try the puzzle: make the lamp turn on. The hidden explanation includes every possible switch combination.",
    explanation:
      "Logic gates process true/false values. AND needs both inputs true; OR needs at least one; XOR needs exactly one. NAND, NOR, and XNOR invert those results. NOT flips one input. The second gate optionally inverts the first gate’s output, demonstrating a small composed circuit.",
  });
  let a = false,
    b = false,
    gate = "AND",
    invert = false;
  const operations = {
    AND: (a, b) => a && b,
    OR: (a, b) => a || b,
    XOR: (a, b) => a !== b,
    NAND: (a, b) => !(a && b),
    NOR: (a, b) => !(a || b),
    XNOR: (a, b) => a === b,
    NOT: (a) => !a,
  };
  const words = {
    AND: "Both switches on.",
    OR: "At least one switch on.",
    XOR: "Just one switch on.",
    NAND: "Everything except both on.",
    NOR: "Both switches off.",
    XNOR: "The switches match.",
    NOT: "The opposite of switch A.",
  };
  const buttonA = E("button", {
      onclick: () => {
        a = !a;
        render();
      },
    }),
    buttonB = E("button", {
      onclick: () => {
        b = !b;
        render();
      },
    }),
    gateBox = E("div", { class: "gate" }),
    second = E("div", { class: "gate", text: "NOT" }),
    lamp = E("div", {
      class: "gate-lamp",
      role: "img",
      "aria-label": "Lamp off",
      text: "💡",
    });
  ui.stage.append(
    E("div", { class: "gate-board" }, [
      E("div", { class: "gate-inputs" }, [buttonA, buttonB]),
      E("span", { text: "→" }),
      gateBox,
      second,
      E("span", { text: "→" }),
      lamp,
    ]),
  );
  const equation = E("p", { class: "lesson-equation" });
  ui.stage.append(equation);
  function value(aa, bb) {
    const raw = operations[gate](aa, bb);
    return invert ? !raw : raw;
  }
  function render() {
    buttonA.textContent = "A " + (a ? "🟢 On" : "⚪ Off");
    buttonB.textContent = "B " + (b ? "🟢 On" : "⚪ Off");
    buttonA.setAttribute("aria-pressed", String(a));
    buttonB.setAttribute("aria-pressed", String(b));
    buttonB.disabled = gate === "NOT";
    gateBox.textContent = gate;
    second.hidden = !invert;
    const on = value(a, b);
    lamp.classList.toggle("on", on);
    lamp.setAttribute("aria-label", on ? "Lamp on" : "Lamp off");
    equation.textContent = on ? "🌟 The light is on!" : "The light is resting.";
    ui.say(words[gate] + (invert ? " Then flip the answer." : ""));
    const table = E("table", { class: "truth-table" }, [
      E("caption", {
        text: gate + (invert ? " followed by NOT" : "") + " truth table",
      }),
      E("thead", {}, [
        E(
          "tr",
          {},
          ["A", "B", "Light"].map((text) => E("th", { text, scope: "col" })),
        ),
      ]),
    ]);
    const body = E("tbody");
    for (const aa of [false, true])
      for (const bb of [false, true])
        body.append(
          E(
            "tr",
            { class: aa === a && bb === b ? "active" : "" },
            [aa, bb, value(aa, bb)].map((v) =>
              E("td", { text: v ? "1 · on" : "0 · off" }),
            ),
          ),
        );
    table.append(body);
    ui.math.replaceChildren(table);
  }
  ui.controls.append(
    select(
      "Logic gate",
      Object.fromEntries(Object.keys(operations).map((k) => [k, k])),
      (v) => {
        gate = v;
        render();
      },
    ),
    E("button", {
      text: "Add / remove NOT after gate",
      "aria-pressed": false,
      onclick: (e) => {
        invert = !invert;
        e.currentTarget.setAttribute("aria-pressed", String(invert));
        render();
      },
    }),
  );
  render();
})();
