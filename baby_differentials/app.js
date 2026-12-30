(() => {
  const { E, create, slider, svg, shape } = LessonKit;
  const ui = create({
    title: "Tiny Steps",
    icon: "🐾",
    subtitle: "Follow a straight clue around a bend.",
    prompt: "A tiny step makes a good little guess.",
    help: "The green curve bends. The gold line is a straight clue at your starting point. Change the step size to compare the clue’s guess with the real curve. Smaller steps make the gap smaller.",
    explanation:
      "For y=x², the differential dy=2x dx is the tangent-line estimate of the change. The actual change is Δy=2x dx+(dx)². Their difference is (dx)². A differential is a local approximation, not an exact finite change. This is the basis of linearization and error estimates.",
  });
  let x = 1.5,
    dx = 0.5;
  const graph = svg("Tangent estimate compared to an actual curve");
  const equation = E("p", { class: "lesson-equation" });
  ui.stage.append(graph, equation);
  function render() {
    graph.replaceChildren();
    const px = (v) => 60 + v * 150,
      py = (v) => 310 - v * 30;
    for (let i = 0; i <= 3; i++)
      shape(graph, "line", {
        x1: px(i),
        y1: 20,
        x2: px(i),
        y2: 310,
        class: "grid-line",
      });
    const points = Array.from({ length: 61 }, (_, i) =>
      [px(i / 20), py((i / 20) ** 2)].join(","),
    ).join(" ");
    shape(graph, "polyline", {
      points,
      fill: "none",
      stroke: "#236b57",
      "stroke-width": 4,
    });
    const y = x * x,
      estimate = y + 2 * x * dx,
      actual = (x + dx) ** 2;
    shape(graph, "line", {
      x1: px(x),
      y1: py(y),
      x2: px(x + dx),
      y2: py(estimate),
      stroke: "#dca638",
      "stroke-width": 5,
    });
    shape(graph, "line", {
      x1: px(x + dx),
      y1: py(estimate),
      x2: px(x + dx),
      y2: py(actual),
      stroke: "#d47676",
      "stroke-width": 5,
    });
    shape(graph, "circle", { cx: px(x), cy: py(y), r: 8, fill: "#236b57" });
    shape(graph, "circle", {
      cx: px(x + dx),
      cy: py(actual),
      r: 8,
      fill: "#236b57",
    });
    shape(graph, "circle", {
      cx: px(x + dx),
      cy: py(estimate),
      r: 7,
      fill: "#dca638",
    });
    equation.textContent =
      "Guess " + estimate.toFixed(2) + " · Real " + actual.toFixed(2);
    ui.say(
      Math.abs(dx) < 0.25
        ? "A tiny step. A tiny gap!"
        : "Make the step smaller. Watch the pink gap shrink.",
    );
    ui.math.textContent = `At x=${x}, dx=${dx}:\ndy = 2x dx = ${(2 * x * dx).toFixed(3)}\nΔy = ${(actual - y).toFixed(3)}\nError = (dx)² = ${(dx * dx).toFixed(3)}`;
  }
  ui.controls.append(
    slider(
      "Starting place",
      1,
      2,
      x,
      (v) => {
        x = v;
        render();
      },
      0.1,
    ),
    slider(
      "Step size",
      -0.9,
      0.9,
      dx,
      (v) => {
        dx = v;
        render();
      },
      0.05,
    ),
  );
  let dragHandle = "dx";
  LessonKit.drag(graph, (px, py, e) => {
    const xv = (px - 60) / 150;
    if (e.type === "pointerdown") {
      dragHandle = Math.abs(xv - x) < Math.abs(xv - (x + dx)) ? "x" : "dx";
    }
    if (dragHandle === "x") {
      LessonKit.setRange(ui, "Starting place", Math.round(xv * 10) / 10);
    } else {
      LessonKit.setRange(ui, "Step size", Math.round((xv - x) * 20) / 20);
    }
  });
  render();
})();
