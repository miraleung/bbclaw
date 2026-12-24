(() => {
  const { E, create, slider, svg, shape } = LessonKit;
  const ui = create({
    title: "Hill Explorer",
    icon: "🏔️",
    subtitle: "Walk around a hill. Find the way up.",
    prompt: "Move the explorer toward the top.",
    help: "Across and Up move a little explorer on a map of a hill. Rings join places with the same height. The gold arrow points uphill. The top is in the middle. Try walking around a ring without changing height.",
    explanation:
      "A two-variable surface assigns a height to each (x,y). Here h(x,y)=max(0,9−x²−y²). Inside the hill, the partial derivatives are ∂h/∂x=−2x and ∂h/∂y=−2y. The gradient (−2x,−2y) points toward steepest ascent. Contour circles have equal height. At the peak the gradient is zero. At the clipped edge the model is not differentiable.",
  });
  let x = 2,
    y = 1;
  const graph = svg("Contour map with an explorer and uphill arrow"),
    height = E("p", { class: "lesson-equation" });
  ui.stage.append(graph, height);
  function render() {
    graph.replaceChildren();
    const px = (v) => 300 + v * 48,
      py = (v) => 180 - v * 48;
    for (let r = 3; r >= 1; r--)
      shape(graph, "circle", {
        cx: 300,
        cy: 180,
        r: r * 48,
        fill: ["", "#b1d68c", "#c9dfa5", "#e2edcd"][r],
        stroke: "#76a66b",
        "stroke-width": 2,
      });
    shape(
      graph,
      "text",
      { x: 300, y: 190, "text-anchor": "middle", "font-size": 26 },
      "🏁",
    );
    const len = Math.hypot(x, y),
      factor = len && len < 3 ? Math.min(0.75, len) / len : 0;
    shape(graph, "line", {
      x1: px(x),
      y1: py(y),
      x2: px(x - x * factor),
      y2: py(y - y * factor),
      stroke: "#d39b26",
      "stroke-width": 6,
    });
    if (len && len < 3) {
      const ax = px(x - x * factor),
        ay = py(y - y * factor),
        a = Math.atan2(ay - py(y), ax - px(x));
      shape(graph, "polygon", {
        points: [
          [ax, ay],
          [ax - 15 * Math.cos(a - 0.5), ay - 15 * Math.sin(a - 0.5)],
          [ax - 15 * Math.cos(a + 0.5), ay - 15 * Math.sin(a + 0.5)],
        ]
          .map((p) => p.join(","))
          .join(" "),
        fill: "#d39b26",
      });
    }
    shape(
      graph,
      "text",
      { x: px(x), y: py(y), "text-anchor": "middle", "font-size": 30 },
      "🐞",
    );
    const h = Math.max(0, 9 - x * x - y * y);
    height.textContent = "Height: " + h.toFixed(1);
    ui.say(
      len === 0
        ? "🌟 You found the top!"
        : len > 3
          ? "We are on flat ground. The hill is in the middle."
          : "Follow the gold arrow. The hill gets higher.",
    );
    ui.math.textContent = `h(${x},${y}) = ${h.toFixed(2)}\n${len < 3 ? "Gradient = (" + (-2 * x).toFixed(1) + ", " + (-2 * y).toFixed(1) + ")" : len > 3 ? "Gradient = (0, 0) on the flat ground." : "At the edge, the gradient is not defined."}`;
  }
  ui.controls.append(
    slider(
      "Across",
      -3,
      3,
      x,
      (v) => {
        x = v;
        render();
      },
      0.25,
    ),
    slider(
      "Up",
      -3,
      3,
      y,
      (v) => {
        y = v;
        render();
      },
      0.25,
    ),
  );
  LessonKit.drag(graph,(px,py)=>{LessonKit.setRange(ui,"Across",(px-300)/48); LessonKit.setRange(ui,"Up",(180-py)/48);});
  render();
})();
