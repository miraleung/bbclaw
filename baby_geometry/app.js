(() => {
  const { E, create, slider, svg, shape } = LessonKit;
  const ui = create({
    title: "Shape Studio",
    icon: "🔷",
    subtitle: "Little corners. Wonderful shapes.",
    prompt: "How many corners can you count?",
    help: "Slide Corners to build a shape. Turn it around or make it bigger. Tap Count corners to visit every corner. A square remains a square when you turn it. Try matching the target shape.",
    explanation:
      "These are regular polygons: all sides and angles are equal. Rotation and size changes preserve the number of vertices. Each interior angle is (n − 2) × 180° / n. The drawing uses a common radius, so a four-corner shape is a square.",
  });
  let n = 4,
    angle = 0,
    radius = 110,
    count = 0,
    target = 3;
  const drawing = svg("A regular polygon with labeled corners");
  ui.stage.append(drawing);
  const names = {
    3: "triangle",
    4: "square",
    5: "pentagon",
    6: "hexagon",
    7: "heptagon",
    8: "octagon",
  };
  function render() {
    drawing.replaceChildren();
    const points = Array.from({ length: n }, (_, i) => {
      const a = (((i / n) * 360 - 90 + angle) * Math.PI) / 180;
      return [300 + radius * Math.cos(a), 175 + radius * Math.sin(a)];
    });
    shape(drawing, "polygon", {
      points: points.map((p) => p.join(",")).join(" "),
      fill: "#91c8af",
      stroke: "#236b57",
      "stroke-width": 5,
    });
    points.forEach(([x, y], i) => {
      shape(drawing, "circle", {
        cx: x,
        cy: y,
        r: i < count ? 13 : 9,
        fill: i < count ? "#f5cb61" : "#fff",
        stroke: "#236b57",
        "stroke-width": 3,
      });
      shape(
        drawing,
        "text",
        {
          x: x + (x - 300) * 0.2,
          y: y + (y - 175) * 0.2 + 6,
          "text-anchor": "middle",
          "font-size": 20,
        },
        i + 1,
      );
    });
    ui.say("A " + names[n] + " has " + n + " sides and " + n + " corners.");
    ui.math.textContent =
      "Interior angle: " +
      (((n - 2) * 180) / n).toFixed(1) +
      "°. Turning the shape does not change its identity.";
  }
  const result = E("p", {
    class: "challenge-result",
    role: "status",
    text: "Can you make a triangle?",
  });
  ui.stage.append(result);
  ui.controls.append(
    slider("Corners", 3, 8, n, (v) => {
      n = v;
      count = 0;
      render();
    }),
    slider(
      "Turn",
      0,
      360,
      0,
      (v) => {
        angle = v;
        render();
      },
      15,
    ),
    slider("Size", 60, 130, radius, (v) => {
      radius = v;
      render();
    }),
    E("button", {
      text: "👆 Count corners",
      onclick: () => {
        count = (count % n) + 1;
        render();
        LessonKit.B.speak(String(count));
      },
    }),
    E("button", {
      text: "✓ Check my shape",
      onclick: () => {
        result.textContent =
          n === target
            ? "🌟 You made a " + names[target] + "!"
            : "Try " + target + " corners.";
      },
    }),
    E("button", {
      text: "🎲 New shape puzzle",
      onclick: () => {
        target = 3 + Math.floor(Math.random() * 6);
        result.textContent = "Can you make a " + names[target] + "?";
      },
    }),
  );
  render();
})();
