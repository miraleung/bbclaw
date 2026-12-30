(() => {
  const { E, create, slider, select, svg, shape } = LessonKit;
  const ui = create({
    title: "Graph Garden",
    icon: "🌱",
    subtitle: "Find a place. Grow a pattern. Explore a chance.",
    prompt: "Find the flower’s address.",
    help: "Addresses: walk across first, then up, and tap the flower’s square. Patterns: change the growing rule and watch the line. Chances: a bag has ten tokens; change how many are red and draw a token, putting it back each time.",
    explanation:
      "These are visual introductions to coordinates, linear functions, and probability, not a full high-school course. Coordinates are ordered pairs (x,y). A linear rule is y = mx + b. Independent draws with replacement have P(red) = red tokens / total tokens; small samples need not match the theoretical proportion.",
  });
  let mode = "coordinates",
    target = [2, 3],
    m = 1,
    b = 1,
    x = 2,
    red = 5,
    draws = 0,
    hits = 0;
  const stage = E("div"),
    feedback = E("p", { class: "challenge-result", role: "status" });
  ui.stage.append(stage, feedback);
  const graphControls = E("div", { class: "lesson-controls" }, [
    slider("Growth per step", 0, 2, m, (v) => {
      m = v;
      render();
    }),
    slider("Starting height", 0, 3, b, (v) => {
      b = v;
      render();
    }),
    slider("Across", 0, 5, x, (v) => {
      x = v;
      render();
    }),
  ]);
  const chanceControls = E("div", { class: "lesson-controls" }, [
    slider("Red tokens", 0, 10, red, (v) => {
      red = v;
      draws = hits = 0;
      render();
    }),
    E("button", {
      text: "🎲 Draw & put back",
      onclick: () => {
        const hit = Math.random() < red / 10;
        draws++;
        if (hit) hits++;
        render();
        feedback.textContent = hit ? "🔴 A red token!" : "🔵 A blue token!";
      },
    }),
  ]);
  ui.controls.append(
    select(
      "Garden activity",
      {
        coordinates: "🌷 Find an address",
        graph: "📈 Grow a pattern",
        chance: "🎲 Explore chance",
      },
      (v) => {
        mode = v;
        feedback.textContent = "";
        render();
      },
    ),
    E("button", {
      text: "🌷 New address",
      onclick: () => {
        mode = "coordinates";
        ui.controls.querySelector("select").value = mode;
        target = [Math.floor(Math.random() * 6), Math.floor(Math.random() * 6)];
        feedback.textContent = "";
        render();
      },
    }),
    graphControls,
    chanceControls,
  );
  const graphSvg = svg("Graph of a line");
  LessonKit.drag(graphSvg, (pxVal) => {
    LessonKit.setRange(
      ui,
      "Across",
      Math.max(0, Math.min(5, Math.round((pxVal - 60) / 90))),
    );
  });
  function render() {
    graphControls.hidden = mode !== "graph";
    chanceControls.hidden = mode !== "chance";
    if (mode !== "graph") stage.replaceChildren();
    if (mode === "coordinates") {
      ui.say(
        "Go " +
          target[0] +
          " across, then " +
          target[1] +
          " up. Where will the flower grow?",
      );
      const grid = E("div", { class: "coordinate-grid" });
      for (let y = 5; y >= 0; y--)
        for (let xx = 0; xx < 6; xx++)
          grid.append(
            E("button", {
              "aria-label": xx + " across, " + y + " up",
              text: "·",
              onclick: (event) => {
                if (xx === target[0] && y === target[1]) {
                  event.currentTarget.textContent = "🌷";
                  feedback.textContent =
                    "🌟 You found (" + xx + ", " + y + ")!";
                } else
                  feedback.textContent =
                    "Start at the bottom left. Go across, then up.";
              },
            }),
          );
      stage.append(
        grid,
        E("p", {
          class: "lesson-note",
          text: "Start at the bottom-left square (0, 0).",
        }),
      );
      ui.math.textContent =
        "Target coordinate: (" +
        target.join(", ") +
        "). The horizontal coordinate comes first.";
    } else if (mode === "graph") {
      ui.say("Start at " + b + ". Grow " + m + " for every step across.");
      const g = graphSvg;
      g.setAttribute("aria-label", "Graph of y equals " + m + " x plus " + b);
      g.replaceChildren();
      const px = (v) => 60 + v * 90,
        py = (v) => 310 - v * 18;
      for (let i = 0; i <= 5; i++) {
        shape(g, "line", {
          x1: px(i),
          y1: 40,
          x2: px(i),
          y2: 310,
          class: "grid-line",
        });
        shape(g, "text", { x: px(i), y: 340, "text-anchor": "middle" }, i);
      }
      for (let i = 0; i <= 15; i += 3) {
        shape(g, "line", {
          x1: 60,
          y1: py(i),
          x2: 520,
          y2: py(i),
          class: "grid-line",
        });
        shape(g, "text", { x: 35, y: py(i) + 5 }, i);
      }
      shape(g, "line", {
        x1: px(0),
        y1: py(b),
        x2: px(5),
        y2: py(m * 5 + b),
        stroke: "#236b57",
        "stroke-width": 5,
      });
      shape(g, "circle", {
        cx: px(x),
        cy: py(m * x + b),
        r: 12,
        fill: "#f5cb61",
        stroke: "#236b57",
        "stroke-width": 3,
      });
      let eq = stage.querySelector(".lesson-equation");
      if (g.parentNode !== stage) {
        eq = E("p", { class: "lesson-equation" });
        stage.replaceChildren(g, eq);
      }
      eq.textContent = x + " across → " + (m * x + b) + " high";
      ui.math.textContent =
        "y = " +
        m +
        "x + " +
        b +
        "\nAt x = " +
        x +
        ", y = " +
        (m * x + b) +
        ".";
    } else {
      ui.say(red + " red tokens out of ten. What might we pick?");
      const bag = E(
        "button",
        {
          type: "button",
          class: "panel",
          style: "width:100%;cursor:pointer",
          "aria-label": "Tap bag to draw a token",
          onclick: () => chanceControls.querySelector("button").click(),
        },
        [LessonKit.dots(red, "🔴"), LessonKit.dots(10 - red, "🔵")],
      );
      stage.append(
        bag,
        E("p", {
          class: "lesson-equation",
          text: red * 10 + "% chance of red",
        }),
        E("p", {
          class: "lesson-note",
          text:
            hits +
            " red draws in " +
            draws +
            " tries. Every token goes back into the bag.",
        }),
      );
      ui.math.textContent =
        "P(red) = " +
        red +
        "/10 = " +
        red / 10 +
        ".\nObserved fraction: " +
        hits +
        "/" +
        draws +
        (draws ? " = " + (hits / draws).toFixed(3) : " (no draws yet)");
    }
  }
  render();
})();
