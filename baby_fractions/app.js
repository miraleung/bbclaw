(() => {
  const { E, create, slider, shape } = LessonKit;
  const ui = create({
    title: "Pizza Picnic",
    icon: "🍕",
    subtitle: "A whole pizza. Equal little pieces.",
    prompt: "Tap slices to put them on your plate.",
    help: "Choose how many equal slices your pizza has. Tap slices to select or return them. Split every slice in two to see an equivalent fraction. The pizza stays the same size. Make half asks you to choose exactly one half.",
    explanation:
      "A fraction counts selected equal-sized parts of one whole. Numerator = selected parts; denominator = total equal parts. Multiplying both by two preserves the amount: a/b = 2a/2b. This model represents fractions from 0 to 1.",
  });
  let denominator = 4,
    selected = new Set([0]),
    split = false;
  const drawing = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  drawing.setAttribute("viewBox", "0 0 320 320");
  drawing.classList.add("fraction-pizza");
  drawing.setAttribute("aria-label", "Choose equal pizza slices");
  const equation = E("p", { class: "lesson-equation" }),
    result = E("p", { class: "challenge-result", role: "status" });
  ui.stage.append(drawing, equation, result);
  function render() {
    drawing.replaceChildren();
    for (let i = 0; i < denominator; i++) {
      const a = (i * 2 * Math.PI) / denominator - Math.PI / 2,
        b = ((i + 1) * 2 * Math.PI) / denominator - Math.PI / 2;
      const p = shape(drawing, "path", {
        d: `M160 160 L${160 + 140 * Math.cos(a)} ${160 + 140 * Math.sin(a)} A140 140 0 ${b - a > Math.PI ? 1 : 0} 1 ${160 + 140 * Math.cos(b)} ${160 + 140 * Math.sin(b)} Z`,
        fill: selected.has(i) ? "#edb45b" : "#efe4ca",
        role: "button",
        tabindex: 0,
        "aria-label": "Slice " + (i + 1),
        "aria-pressed": selected.has(i),
      });
      const toggle = () => {
        selected.has(i) ? selected.delete(i) : selected.add(i);
        result.textContent = "";
        render();
      };
      p.onclick = toggle;
      p.onkeydown = (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          toggle();
        }
      };
      if (split)
        shape(drawing, "line", {
          x1: 160,
          y1: 160,
          x2: 160 + 140 * Math.cos((a + b) / 2),
          y2: 160 + 140 * Math.sin((a + b) / 2),
          stroke: "#fff",
          "stroke-width": 3,
          "pointer-events": "none",
        });
    }
    const numerator = selected.size;
    equation.textContent =
      numerator +
      "/" +
      denominator +
      (split ? " = " + numerator * 2 + "/" + denominator * 2 : "");
    ui.say(
      numerator + " of " + denominator + " equal slices are on your plate.",
    );
    ui.math.textContent =
      ((100 * numerator) / denominator).toFixed(1) +
      "% of one whole. " +
      (split
        ? "Each piece was split into two, so both counts doubled."
        : "Tap Split to compare an equivalent fraction.");
  }
  ui.controls.append(
    slider("Equal slices", 2, 12, denominator, (v) => {
      denominator = v;
      selected = new Set();
      result.textContent = "";
      render();
    }),
    E("button", {
      text: "✂ Split each slice in two",
      "aria-pressed": false,
      onclick: (e) => {
        split = !split;
        e.currentTarget.setAttribute("aria-pressed", String(split));
        render();
      },
    }),
    E("button", {
      text: "½ Check for half",
      onclick: () => {
        result.textContent =
          selected.size * 2 === denominator
            ? "🌟 Exactly half!"
            : denominator % 2
              ? "With this many slices, half falls inside a slice. Try an even number."
              : "Try selecting " + denominator / 2 + " equal slices.";
      },
    }),
    E("button", {
      text: "↺ Clear plate",
      onclick: () => {
        selected.clear();
        render();
      },
    }),
  );
  render();
})();
