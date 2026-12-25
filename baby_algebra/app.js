(() => {
  const { E, create, dots, svg, shape } = LessonKit;
  const ui = create({
    title: "Mystery Balance",
    icon: "⚖️",
    subtitle: "A hidden number. A fair little puzzle.",
    prompt: "Keep both sides equal to find the mystery.",
    help: "Identical boxes hide the same number of apples. Remove one loose apple from BOTH sides until only boxes remain on the left. Then share the right-side apples equally between the boxes. Open the box to check. New puzzle starts over.",
    explanation:
      "The balance represents an equation kx + a = b. Subtracting the same a from both sides preserves equality. Dividing both sides by the same nonzero k isolates x. Identical boxes represent the same unknown value; this model uses positive whole-number solutions.",
  });
  let hidden = 3,
    k = 2,
    a = 2,
    rhs = 8,
    revealed = false,
    shared = false;
  const beam = svg("A balanced scale"),
    pans = E("div", { class: "split balance-pans" }),
    equation = E("p", { class: "lesson-equation" });
  ui.stage.append(beam, pans, equation);
  beam.classList.add("balance-beam");
  beam.setAttribute("viewBox", "0 0 600 180");
  shape(beam, "line", {
    x1: 100,
    y1: 90,
    x2: 500,
    y2: 90,
    stroke: "#236b57",
    "stroke-width": 14,
  });
  shape(beam, "polygon", {
    points: "300,100 250,170 350,170",
    fill: "#e6b65c",
  });
  shape(beam, "circle", { cx: 300, cy: 90, r: 20, fill: "#91c8af" });
  const remove = E("button", {
      class: "primary",
      text: "− 🍎 from BOTH sides",
      onclick: () => {
        if (a) {
          a--;
          rhs--;
          render();
        }
      },
    }),
    share = E("button", {
      text: "🧺 Share between boxes",
      onclick: () => {
        if (a === 0 && !shared) {
          rhs /= k;
          k = 1;
          shared = true;
          render();
        }
      },
    }),
    open = E("button", {
      text: "📦 Open the mystery box",
      onclick: () => {
        revealed = true;
        render();
      },
    });
  pans.onclick = beam.onclick = () => {
    if (a) remove.click();
    else if (k > 1) share.click();
    else open.click();
  };
  function render() {
    pans.replaceChildren(
      E("div", { class: "lesson-basket" }, [
        E("strong", { text: "Left side" }),
        dots(k, revealed ? "[" + hidden + "]" : "📦"),
        dots(a, "🍎"),
      ]),
      E("div", { class: "lesson-basket" }, [
        E("strong", { text: "Right side" }),
        dots(rhs, "🍎"),
      ]),
    );
    equation.textContent =
      (k === 1 ? "📦" : k + " × 📦") + (a ? " + " + a : "") + " = " + rhs;
    remove.disabled = a === 0;
    share.disabled = a !== 0 || shared || k === 1;
    open.disabled = a !== 0 || k !== 1;
    ui.say(
      revealed
        ? "🌟 The box holds " + hidden + " apples!"
        : a
          ? "Tap the apples to take one away from each side."
          : k > 1
            ? "Tap a pan to share " +
              rhs +
              " apples equally between " +
              k +
              " boxes."
            : "One box equals " + rhs + " apples. Tap to open it!",
    );
    ui.math.textContent =
      k +
      "x + " +
      a +
      " = " +
      rhs +
      ". Both sides represent the same quantity.";
  }
  ui.controls.append(
    remove,
    share,
    open,
    E("button", {
      text: "🎲 New puzzle",
      onclick: () => {
        hidden = 1 + Math.floor(Math.random() * 5);
        k = 1 + Math.floor(Math.random() * 3);
        a = 1 + Math.floor(Math.random() * 4);
        rhs = k * hidden + a;
        shared = revealed = false;
        render();
      },
    }),
  );
  render();
})();
