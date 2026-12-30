(() => {
  const { E, create, slider, select, svg, shape, handle } = LessonKit;
  const ui = create({
    title: "Shape Machine",
    icon: "🪄",
    subtitle: "Put a picture in. Turn or stretch it.",
    prompt: "What will our shape machine do?",
    help: "Choose stretch, turn, mirror, or slant. The dotted picture is the starting shape; the solid picture is the result. Every point follows the same rule. Sliders control the amount. Zero stretch squashes a direction flat.",
    explanation:
      "A linear transformation applies a 2×2 matrix to every vector. Stretch uses diag(sx,sy); rotation uses [[cos θ,−sin θ],[sin θ,cos θ]]; a horizontal shear uses [[1,k],[0,1]]. The determinant describes signed area scaling. Zero determinant collapses area into a line or point. The axes show the origin, which remains fixed.",
  });
  let mode = "stretch",
    mirrorAxis = 0,
    sx = 1.5,
    sy = 1,
    angle = 45,
    k = 0.5;
  const mirrorAxes = [
    { name: "vertical mirror", m: [-1, 0, 0, 1], line: [0, -2.5, 0, 2.5] },
    { name: "horizontal mirror", m: [1, 0, 0, -1], line: [-4, 0, 4, 0] },
    { name: "diagonal mirror", m: [0, 1, 1, 0], line: [-2.5, -2.5, 2.5, 2.5] },
  ];
  const games = E("a",{class:"button primary",href:"../play/index.html?practice=linear_algebra",text:"Play with matrices →"});
  ui.controls.prepend(games);
  const graph = svg("Original and transformed shape");
  ui.stage.append(graph);
  const stretchX = slider(
      "Across stretch",
      0,
      2,
      sx,
      (v) => {
        sx = v;
        render();
      },
      0.1,
    ),
    stretchY = slider(
      "Up stretch",
      0,
      2,
      sy,
      (v) => {
        sy = v;
        render();
      },
      0.1,
    ),
    turn = slider(
      "Turn degrees",
      0,
      360,
      angle,
      (v) => {
        angle = v;
        render();
      },
      15,
    ),
    slant = slider(
      "Slant",
      -1,
      1,
      k,
      (v) => {
        k = v;
        render();
      },
      0.1,
    );
  ui.controls.append(
    select(
      "Shape machine",
      {
        stretch: "↔ Stretch",
        turn: "↻ Turn",
        mirror: "🪞 Mirror",
        shear: "🌬 Slant",
      },
      (v) => {
        mode = v;
        render();
      },
    ),
    stretchX,
    stretchY,
    turn,
    slant,
  );
  function render() {
    graph.replaceChildren();
    stretchX.hidden = stretchY.hidden = mode !== "stretch";
    turn.hidden = mode !== "turn";
    slant.hidden = mode !== "shear";
    const theta = (angle * Math.PI) / 180;
    const matrix =
      mode === "stretch"
        ? [sx, 0, 0, sy]
        : mode === "turn"
          ? [
              Math.cos(theta),
              -Math.sin(theta),
              Math.sin(theta),
              Math.cos(theta),
            ]
          : mode === "mirror"
            ? mirrorAxes[mirrorAxis].m
            : [1, k, 0, 1];
    const [a, b, c, d] = matrix,
      px = (x) => 300 + x * 50,
      py = (y) => 190 - y * 50;
    for (let i = -4; i <= 4; i++) {
      shape(graph, "line", {
        x1: px(i),
        y1: 15,
        x2: px(i),
        y2: 345,
        class: "grid-line",
      });
    }
    for (let i = -2; i <= 2; i++)
      shape(graph, "line", {
        x1: 40,
        y1: py(i),
        x2: 560,
        y2: py(i),
        class: "grid-line",
      });
    shape(graph, "line", {
      x1: 40,
      y1: py(0),
      x2: 560,
      y2: py(0),
      class: "axis",
    });
    shape(graph, "line", {
      x1: px(0),
      y1: 15,
      x2: px(0),
      y2: 345,
      class: "axis",
    });
    const points = [
      [0, 0],
      [1.5, 0],
      [1.5, 1],
      [0.75, 1.5],
      [0, 1],
    ];
    shape(graph, "polygon", {
      points: points.map(([x, y]) => [px(x), py(y)].join(",")).join(" "),
      fill: "none",
      stroke: "#80958a",
      "stroke-width": 3,
      "stroke-dasharray": "7 5",
    });
    shape(graph, "polygon", {
      points: points
        .map(([x, y]) => [px(a * x + b * y), py(c * x + d * y)].join(","))
        .join(" "),
      fill: "#91c8af88",
      stroke: "#236b57",
      "stroke-width": 4,
    });
    if (mode === "mirror") {
      const [lx1, ly1, lx2, ly2] = mirrorAxes[mirrorAxis].line;
      shape(graph, "line", {
        x1: px(lx1),
        y1: py(ly1),
        x2: px(lx2),
        y2: py(ly2),
        stroke: "var(--violet, #7c3aed)",
        "stroke-width": 4,
        "stroke-dasharray": "9 6",
      });
    } else if (mode === "stretch") {
      handle(graph, px(1.5 * sx), py(1 * sy), { color: "var(--accent)", r: 12 });
    } else if (mode === "turn") {
      handle(
        graph,
        px(1.5 * Math.cos(theta)),
        py(1.5 * Math.sin(theta)),
        { color: "var(--accent)", r: 12 },
      );
    } else if (mode === "shear") {
      handle(graph, px(1.5 + k), py(1), { color: "var(--accent)", r: 12 });
    }
    ui.say(
      mode === "mirror"
        ? "Tap the picture to flip the mirror (" + mirrorAxes[mirrorAxis].name + ")."
        : mode === "turn"
          ? "Drag the handle to turn. Its size stays the same."
          : mode === "shear"
            ? "Drag the handle to slide the top sideways. Area stays the same."
            : "Drag the handle to stretch across and up.",
    );
    ui.math.textContent = `Matrix: [${a.toFixed(2)}, ${b.toFixed(2)}; ${c.toFixed(2)}, ${d.toFixed(2)}]\nDeterminant = ${(a * d - b * c).toFixed(2)}. Area scale = ${Math.abs(a * d - b * c).toFixed(2)}.`;
  }
  LessonKit.drag(graph, (px, py, e) => {
    if (mode === "stretch") {
      LessonKit.setRange(ui, "Across stretch", Math.round(((px - 300) / 75) * 10) / 10);
      LessonKit.setRange(ui, "Up stretch", Math.round(((190 - py) / 50) * 10) / 10);
    } else if (mode === "turn") {
      LessonKit.setRange(
        ui,
        "Turn degrees",
        Math.round((((Math.atan2(190 - py, px - 300) * 180) / Math.PI + 360) % 360) / 15) * 15,
      );
    } else if (mode === "shear") {
      LessonKit.setRange(ui, "Slant", Math.round(((px - 375) / 50) * 10) / 10);
    } else if (mode === "mirror" && e.type === "pointerdown") {
      mirrorAxis = (mirrorAxis + 1) % mirrorAxes.length;
      LessonKit.B.sfx?.whoosh();
      render();
    }
  });
  render();
})();
