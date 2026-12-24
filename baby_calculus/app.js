(() => {
  const { E, create, slider, select, svg, shape } = LessonKit;
  const ui = create({
    title: "Change Playground",
    icon: "🎢",
    subtitle: "How fast? How much? One tiny step at a time.",
    prompt: "Move the car and watch the slope change.",
    help: "How fast shows a distance curve. Move time to see the car and its tangent: a steeper line means faster motion. How much adds little rectangles under the speed curve. More strips give a closer estimate of distance.",
    explanation:
      "The model is distance s(t) = t²/2, so instantaneous speed is the derivative v(t) = t. The tangent slope equals speed. Integrating speed from 0 to T gives distance T²/2. The shaded left-endpoint rectangles underestimate that integral for this increasing speed; their error shrinks as the number of strips grows.",
  });
  let mode = "slope",
    t = 3,
    n = 6;
  const graph = svg("Distance and speed exploration"),
    equation = E("p", { class: "lesson-equation" });
  ui.stage.append(graph, equation);
  const strips = slider("Little strips", 2, 30, n, (v) => {
    n = v;
    render();
  });
  ui.controls.append(
    select(
      "Calculus activity",
      { slope: "🚗 How fast? · slope", area: "🧺 How much? · add pieces" },
      (v) => {
        mode = v;
        render();
      },
    ),
    slider(
      "Time",
      0,
      4,
      t,
      (v) => {
        t = v;
        render();
      },
      0.1,
    ),
    strips,
  );
  function render() {
    graph.replaceChildren();
    strips.hidden = mode !== "area";
    const px = (x) => 60 + x * 115,
      py = (y) => 310 - y * 32;
    for (let i = 0; i <= 4; i++) {
      shape(graph, "line", {
        x1: px(i),
        y1: 40,
        x2: px(i),
        y2: 310,
        class: "grid-line",
      });
      shape(graph, "text", { x: px(i), y: 340, "text-anchor": "middle" }, i);
    }
    for (let i = 0; i <= 8; i += 2) {
      shape(graph, "line", {
        x1: 60,
        y1: py(i),
        x2: 520,
        y2: py(i),
        class: "grid-line",
      });
      shape(graph, "text", { x: 30, y: py(i) + 5 }, i);
    }
    const f = mode === "slope" ? (x) => (x * x) / 2 : (x) => x;
    const points = Array.from({ length: 81 }, (_, i) => {
      const x = i / 20;
      return px(x) + "," + py(f(x));
    }).join(" ");
    if (mode === "area") {
      const dx = t / n;
      for (let i = 0; i < n; i++)
        shape(graph, "rect", {
          x: px(i * dx),
          y: py(i * dx),
          width: dx * 115,
          height: 310 - py(i * dx),
          fill: "#e6b65c99",
          stroke: "#b3842d",
          "stroke-width": 1,
        });
      const estimate = (t * t * (n - 1)) / (2 * n);
      equation.textContent =
        "Pieces: " +
        estimate.toFixed(2) +
        " · Exact: " +
        ((t * t) / 2).toFixed(2);
      ui.say("Little speed pieces add up to distance. Try more strips!");
      ui.math.textContent = `∫₀^${t} t dt = ${(t * t) / 2}\nLeft rectangle sum = ${estimate.toFixed(4)}\nError = ${((t * t) / 2 - estimate).toFixed(4)}`;
    } else {
      const x1 = Math.max(0, t - 0.65),
        x2 = Math.min(4, t + 0.65);
      shape(graph, "line", {
        x1: px(x1),
        y1: py((t * t) / 2 + t * (x1 - t)),
        x2: px(x2),
        y2: py((t * t) / 2 + t * (x2 - t)),
        stroke: "#de8b52",
        "stroke-width": 6,
      });
      shape(
        graph,
        "text",
        {
          x: px(t),
          y: py((t * t) / 2) - 12,
          "text-anchor": "middle",
          "font-size": 30,
        },
        "🚗",
      );
      equation.textContent = "Speed now: " + t.toFixed(1);
      ui.say(
        t === 0
          ? "The car starts still."
          : t < 2
            ? "A gentle slope: the car is moving slowly."
            : "A steeper slope: the car is moving faster.",
      );
      ui.math.textContent = `s(t) = t²/2; ds/dt = t\nAt t = ${t}, distance = ${((t * t) / 2).toFixed(2)}, speed = ${t.toFixed(1)}.`;
    }
    shape(graph, "polyline", {
      points,
      fill: "none",
      stroke: "#236b57",
      "stroke-width": 4,
    });
    shape(graph, "circle", { cx: px(t), cy: py(f(t)), r: 7, fill: "#f5cb61" });
  }
  LessonKit.drag(graph,(px,py)=>{LessonKit.setRange(ui,"Time",(px-60)/115);});
  render();
})();
