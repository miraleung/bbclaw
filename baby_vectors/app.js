(() => {
  const { E, create, slider, svg, shape, handle } = LessonKit;
  const ui = create({
    title: "Arrow Adventure",
    icon: "🏹",
    subtitle: "One little journey. Then another.",
    prompt: "Walk the blue arrow, then the gold arrow.",
    help: "Change each arrow’s across and up steps. The green arrow goes straight from the start to the finish. Try making two arrows that bring you home.",
    explanation:
      "A vector records a change in position. Add vectors component by component: (a,b) + (c,d) = (a+c,b+d). The second arrow starts where the first ends. Opposite vectors sum to zero, returning to the origin.",
  });
  let a = 2,
    b = 1,
    c = -1,
    d = 2;
  const graph = svg("Two arrows added tip to tail");
  ui.stage.append(graph);
  function arrow(x1, y1, x2, y2, color) {
    shape(graph, "line", { x1, y1, x2, y2, stroke: color, "stroke-width": 6 });
    if (x1 !== x2 || y1 !== y2) {
      const angle = Math.atan2(y2 - y1, x2 - x1);
      shape(graph, "polygon", {
        points: [
          [x2, y2],
          [x2 - 16 * Math.cos(angle - 0.5), y2 - 16 * Math.sin(angle - 0.5)],
          [x2 - 16 * Math.cos(angle + 0.5), y2 - 16 * Math.sin(angle + 0.5)],
        ]
          .map((p) => p.join(","))
          .join(" "),
        fill: color,
      });
    }
  }
  function render() {
    graph.replaceChildren();
    const px = (x) => 300 + x * 34,
      py = (y) => 180 - y * 25;
    for (let i = -6; i <= 6; i++) {
      shape(graph, "line", {
        x1: px(i),
        y1: 25,
        x2: px(i),
        y2: 335,
        class: "grid-line",
      });
      shape(graph, "line", {
        x1: 90,
        y1: py(i),
        x2: 510,
        y2: py(i),
        class: "grid-line",
      });
    }
    arrow(px(0), py(0), px(a + c), py(b + d), "#236b5755");
    arrow(px(0), py(0), px(a), py(b), "#58a9c6");
    arrow(px(a), py(b), px(a + c), py(b + d), "#dca638");
    handle(graph, px(a), py(b), { color: "#58a9c6", r: 10 });
    handle(graph, px(a + c), py(b + d), { color: "#dca638", r: 10 });
    shape(
      graph,
      "text",
      { x: px(0) - 10, y: py(0) + 28, "font-size": 24 },
      "🏠",
    );
    shape(
      graph,
      "text",
      { x: px(a + c) - 12, y: py(b + d) - 10, "font-size": 26 },
      "🌷",
    );
    ui.say(
      a + c === 0 && b + d === 0
        ? "You came all the way home!"
        : "Together: " + (a + c) + " across and " + (b + d) + " up.",
    );
    ui.math.textContent = `(${a}, ${b}) + (${c}, ${d}) = (${a + c}, ${b + d})`;
  }
  ui.controls.append(
    slider("Blue across", -3, 3, a, (v) => {
      a = v;
      render();
    }),
    slider("Blue up", -3, 3, b, (v) => {
      b = v;
      render();
    }),
    slider("Gold across", -3, 3, c, (v) => {
      c = v;
      render();
    }),
    slider("Gold up", -3, 3, d, (v) => {
      d = v;
      render();
    }),
  );
  let activeArrow = "gold";
  LessonKit.drag(graph, (px, py, e) => {
    const gx = (px - 300) / 34,
      gy = (180 - py) / 25;
    if (e.type === "pointerdown") {
      const dBlue = Math.hypot(gx - a, gy - b);
      const dGold = Math.hypot(gx - (a + c), gy - (b + d));
      activeArrow = dBlue < dGold ? "blue" : "gold";
    }
    if (activeArrow === "blue") {
      LessonKit.setRange(ui, "Blue across", Math.round(gx));
      LessonKit.setRange(ui, "Blue up", Math.round(gy));
    } else {
      LessonKit.setRange(ui, "Gold across", Math.round(gx) - a);
      LessonKit.setRange(ui, "Gold up", Math.round(gy) - b);
    }
  });
  render();
})();
