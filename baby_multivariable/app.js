(() => {
  const { E, create, slider, svg, shape, handle, callout } = LessonKit;
  const ui = create({
    title: "Hill Explorer",
    icon: "🏔️",
    subtitle: "Walk around a hill. Find the way up.",
    prompt: "Move the explorer toward the top.",
    help: "Drag the ladybug directly on the contour map. Rings join places with the same height. The gold arrow points uphill along the gradient. The side-view window updates live as you explore.",
    explanation:
      "A two-variable surface assigns a height to each (x,y). Here h(x,y)=max(0,9−x²−y²). Inside the hill, the partial derivatives are ∂h/∂x=−2x and ∂h/∂y=−2y. The gradient (−2x,−2y) points toward steepest ascent. Contour circles have equal height. At the peak the gradient is zero. At the clipped edge the model is not differentiable.",
  });
  let x = 2,
    y = 1,
    firstDraw = true;
  const graph = svg("Contour map with an explorer, uphill arrow, and side elevation profile"),
    height = E("p", { class: "lesson-equation" });
  ui.stage.append(graph, height);
  function render() {
    graph.replaceChildren();
    const cx = 195,
      cy = 180,
      scale = 45;
    const px = (v) => cx + v * scale,
      py = (v) => cy - v * scale;
    const rings = [
      [3, "rgba(16, 185, 129, 0.10)"],
      [2.5, "rgba(16, 185, 129, 0.16)"],
      [2, "rgba(16, 185, 129, 0.23)"],
      [1.5, "rgba(16, 185, 129, 0.30)"],
      [1, "rgba(16, 185, 129, 0.38)"],
      [0.5, "rgba(16, 185, 129, 0.48)"],
    ];
    for (const [r, fill] of rings) {
      shape(graph, "circle", {
        cx,
        cy,
        r: r * scale,
        fill,
        stroke: "var(--accent)",
        "stroke-opacity": r === 3 ? "0.45" : "0.28",
        "stroke-width": r === 3 ? 2 : 1.5,
      });
    }
    shape(graph, "circle", { cx, cy, r: 16, fill: "var(--yellow-soft)", stroke: "var(--yellow)", "stroke-width": 2 });
    shape(
      graph,
      "text",
      { x: cx, y: cy + 8, "text-anchor": "middle", "font-size": 22 },
      "🏁",
    );
    const len = Math.hypot(x, y),
      factor = len && len < 3 ? Math.min(0.85, len) / len : 0;
    if (len && len < 3) {
      const ax = px(x - x * factor),
        ay = py(y - y * factor),
        a = Math.atan2(ay - py(y), ax - px(x));
      shape(graph, "line", {
        x1: px(x),
        y1: py(y),
        x2: ax,
        y2: ay,
        stroke: "var(--yellow)",
        "stroke-width": 6,
        "stroke-linecap": "round",
      });
      shape(graph, "polygon", {
        points: [
          [ax, ay],
          [ax - 15 * Math.cos(a - 0.5), ay - 15 * Math.sin(a - 0.5)],
          [ax - 15 * Math.cos(a + 0.5), ay - 15 * Math.sin(a + 0.5)],
        ]
          .map((p) => p.join(","))
          .join(" "),
        fill: "var(--yellow)",
      });
    }
    const h = Math.max(0, 9 - x * x - y * y);
    handle(graph, px(x), py(y), {
      color: "var(--coral, #f97352)",
      r: 18,
      label: "🐞",
      pulse: firstDraw,
    });
    callout(
      graph,
      px(x),
      py(y),
      `h=${h.toFixed(1)} · ∇(${len < 3 ? (-2 * x).toFixed(0) : "0"},${len < 3 ? (-2 * y).toFixed(0) : "0"})`,
      { dy: -32 },
    );
    firstDraw = false;

    // Clean non-overlapping live side-view cross-section on the right (x=358..582, y=56..304)
    const sx = (v) => 470 + v * 32,
      sy = (hv) => 282 - hv * 18;
    shape(graph, "rect", {
      x: 358,
      y: 56,
      width: 224,
      height: 248,
      rx: 18,
      fill: "var(--surface)",
      stroke: "var(--line)",
      "stroke-width": 2,
    });
    shape(
      graph,
      "text",
      { x: 470, y: 82, "text-anchor": "middle", "font-size": 13, "font-weight": 700, fill: "var(--muted)" },
      "Side profile · y = " + y.toFixed(1),
    );
    const sliceCoords = Array.from({ length: 41 }, (_, i) => {
      const xv = -3 + (i * 6) / 40;
      return [sx(xv), sy(Math.max(0, 9 - xv * xv - y * y))];
    });
    shape(graph, "polygon", {
      points: `${sx(-3)},${sy(0)} ${sliceCoords.map((p) => p.join(",")).join(" ")} ${sx(3)},${sy(0)}`,
      fill: "rgba(13, 122, 95, 0.16)",
    });
    shape(graph, "line", {
      x1: sx(-3),
      y1: sy(0),
      x2: sx(3),
      y2: sy(0),
      stroke: "var(--line-strong, var(--line))",
      "stroke-width": 2,
    });
    shape(graph, "polyline", {
      points: sliceCoords.map((p) => p.join(",")).join(" "),
      fill: "none",
      stroke: "var(--accent)",
      "stroke-width": 3.5,
      "stroke-linecap": "round",
    });
    shape(graph, "line", {
      x1: sx(x),
      y1: sy(0),
      x2: sx(x),
      y2: sy(h),
      stroke: "var(--yellow)",
      "stroke-width": 2,
      "stroke-dasharray": "4 4",
    });
    shape(graph, "circle", { cx: sx(x), cy: sy(h), r: 7, fill: "var(--yellow)", stroke: "var(--surface)", "stroke-width": 2 });
    shape(
      graph,
      "text",
      { x: 470, y: 298, "text-anchor": "middle", "font-size": 13, "font-weight": 700, fill: "var(--ink)" },
      "Height " + h.toFixed(1) + " / 9.0",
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
    LessonKit.setRange(ui, "Across", (pxVal - 195) / 45);
    LessonKit.setRange(ui, "Up", (180 - pyVal) / 45);
    if (e.type === "pointerdown") {
      const h = Math.max(0, 9 - x * x - y * y);
      LessonKit.B.sfx?.tone(260 + h * 45, 0.1);
    }
  });
  render();
})();
