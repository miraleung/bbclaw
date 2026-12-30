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
      { x: px(x), y: py(y) + 10, "text-anchor": "middle", "font-size": 30 },
      "🐞",
    );
    // Live side-view hill cross-section along current y slice
    const sx = (v) => 475 + v * 34,
      sy = (hv) => 335 - hv * 12;
    shape(graph, "rect", {
      x: 365,
      y: 215,
      width: 220,
      height: 132,
      rx: 14,
      fill: "var(--surface)",
      stroke: "var(--line)",
      "stroke-width": 2,
    });
    const slicePts = Array.from({ length: 41 }, (_, i) => {
      const xv = -3 + (i * 6) / 40;
      return `${sx(xv)},${sy(Math.max(0, 9 - xv * xv - y * y))}`;
    }).join(" ");
    shape(graph, "polyline", {
      points: slicePts,
      fill: "none",
      stroke: "#236b57",
      "stroke-width": 3,
    });
    const h = Math.max(0, 9 - x * x - y * y);
    shape(graph, "circle", { cx: sx(x), cy: sy(h), r: 6, fill: "#d39b26" });
    shape(
      graph,
      "text",
      { x: 475, y: 233, "text-anchor": "middle", "font-size": 12 },
      "Side profile · height " + h.toFixed(1),
    );
    height.textContent = "Height: " + h.toFixed(1);
    ui.say(
      len < 0.15
        ? "🌟 You found the top!"
        : len > 3
          ? "We are on flat ground. The hill is in the middle."
          : "Drag the ladybug uphill! Follow the gold arrow.",
    );
    ui.math.textContent = `h(${x.toFixed(2)},${y.toFixed(2)}) = ${h.toFixed(2)}\n${len < 3 ? "Gradient = (" + (-2 * x).toFixed(1) + ", " + (-2 * y).toFixed(1) + ")" : len > 3 ? "Gradient = (0, 0) on the flat ground." : "At the edge, the gradient is not defined."}`;
  }
  let celebrated = false;
  ui.controls.append(
    slider(
      "Across",
      -3,
      3,
      x,
      (v) => {
        x = v;
        render();
        if (Math.hypot(x, y) < 0.15) {
          if (!celebrated) {
            celebrated = true;
            LessonKit.B.sfx?.win();
          }
        } else celebrated = false;
      },
      0.05,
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
      0.05,
    ),
  );
  LessonKit.drag(graph, (pxVal, pyVal, e) => {
    LessonKit.setRange(ui, "Across", (pxVal - 300) / 48);
    LessonKit.setRange(ui, "Up", (180 - pyVal) / 48);
    if (e.type === "pointerdown") {
      const h = Math.max(0, 9 - x * x - y * y);
      LessonKit.B.sfx?.tone(260 + h * 45, 0.1);
    }
  });
  render();
})();
