(() => {
  const { E, create, svg, shape, drag } = LessonKit;
  const ui = create({
    title: "Shape Studio",
    icon: "🔷",
    prompt: "Pull a corner. Tap an edge to add one.",
    help: "Drag a dot to move one corner. Drag the middle to move the whole shape. Tap a corner to highlight and count it aloud! Tap an edge (+) to add a corner, or use − Corner (or Backspace/Delete) to remove one.",
    explanation:
      "A vertex is where two sides meet. A simple polygon has a boundary that does not cross itself. Moving a vertex changes its sides, angles, and area. Moving every vertex by the same amount preserves all three. Shaded area is measured using the shoelace formula.",
  });
  const names = [
    "",
    "",
    "",
    "triangle",
    "quadrilateral",
    "pentagon",
    "hexagon",
    "heptagon",
    "octagon",
  ];
  const regular = (n) =>
    Array.from({ length: n }, (_, i) => {
      const angle = (i / n - 0.375) * 2 * Math.PI;
      return [300 + 110 * Math.cos(angle), 174 + 110 * Math.sin(angle)].map(
        Math.round,
      );
    });
  let points = regular(4),
    target = 3,
    count = 0,
    celebratedTarget = false,
    gesture;
  const countWords = [
    null,
    { en: "one", fr: "un", zh: "一", yue: "一" },
    { en: "two", fr: "deux", zh: "二", yue: "二" },
    { en: "three", fr: "trois", zh: "三", yue: "三" },
    { en: "four", fr: "quatre", zh: "四", yue: "四" },
    { en: "five", fr: "cinq", zh: "五", yue: "五" },
    { en: "six", fr: "six", zh: "六", yue: "六" },
    { en: "seven", fr: "sept", zh: "七", yue: "七" },
    { en: "eight", fr: "huit", zh: "八", yue: "八" },
  ];
  function speakCount(n) {
    const entry = countWords[n] || window.BabyVocabulary?.lookup(String(n))?.[0];
    LessonKit.B.stop();
    if (entry) LessonKit.B.speakMultilingual(entry, "en");
    else LessonKit.B.speak(String(n), "en-CA");
  }
  function tapCorner(i) {
    count = i + 1;
    LessonKit.B.sfx?.pop();
    render();
    speakCount(count);
  }
  const drawing = svg("Move a corner or tap an edge to reshape the polygon");
  drawing.classList.add("shape-workbench");
  drawing.setAttribute("role", "group");
  const result = E("p", {
    class: "challenge-result",
    role: "status",
    text: "Can you make a triangle?",
  });
  ui.stage.append(drawing, result);

  const cross = (a, b, c) =>
    (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  const area = (vertices) =>
    vertices.reduce((sum, a, i) => {
      const b = vertices[(i + 1) % vertices.length];
      return sum + (a[0] * b[1] - a[1] * b[0]) / 2;
    }, 0);
  function intersects(a, b, c, d) {
    const straddles = (p, q, r, s) => cross(p, q, r) * cross(p, q, s) <= 0;
    const overlap = [0, 1].every(
      (i) =>
        Math.max(Math.min(a[i], b[i]), Math.min(c[i], d[i])) <=
        Math.min(Math.max(a[i], b[i]), Math.max(c[i], d[i])),
    );
    return overlap && straddles(a, b, c, d) && straddles(c, d, a, b);
  }
  function valid(vertices) {
    if (Math.abs(area(vertices)) < 180) return false;
    const n = vertices.length;
    for (let i = 0; i < n; i++) {
      const a = vertices[i],
        b = vertices[(i + 1) % n];
      if (Math.hypot(a[0] - b[0], a[1] - b[1]) < 12) return false;
      for (let j = i + 2; j < n; j++) {
        if (i === 0 && j === n - 1) continue;
        if (intersects(a, b, vertices[j], vertices[(j + 1) % n])) return false;
      }
    }
    return true;
  }
  function update(vertices) {
    if (!valid(vertices)) return;
    points = vertices;
    count = 0;
    render();
  }
  function corner(i, x, y) {
    const clone = points.slice();
    clone[i] = [Math.max(20, Math.min(580, x)), Math.max(20, Math.min(340, y))];
    update(clone);
  }
  function remove(i) {
    if (points.length > 3) update(points.filter((_, j) => j !== i));
  }
  function insert(i) {
    if (points.length === 8) return;
    const a = points[i],
      b = points[(i + 1) % points.length];
    const dx = b[0] - a[0],
      dy = b[1] - a[1],
      length = Math.hypot(dx, dy);
    const bump = Math.min(34, length / 3) * Math.sign(area(points));
    const center = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    for (const direction of [1, -1]) {
      const next = [
        center[0] + ((direction * dy) / length) * bump,
        center[1] - ((direction * dx) / length) * bump,
      ];
      if (next[0] < 20 || next[0] > 580 || next[1] < 20 || next[1] > 340)
        continue;
      const clone = points.slice();
      clone.splice(i + 1, 0, next);
      if (valid(clone)) {
        update(clone);
        return;
      }
    }
  }
  function render() {
    drawing.replaceChildren();
    shape(drawing, "polygon", {
      points: points.map((p) => p.join(",")).join(" "),
      class: "shape-body",
      fill: "#9ccebb",
      stroke: "#236b57",
      "stroke-width": 5,
    });
    points.forEach(([x, y], i) => {
      const [nx, ny] = points[(i + 1) % points.length];
      const mx = (x + nx) / 2,
        my = (y + ny) / 2;
      shape(drawing, "line", {
        x1: x,
        y1: y,
        x2: nx,
        y2: ny,
        stroke: "transparent",
        "stroke-width": 34,
        "data-edge": i,
        class: "shape-edge",
      });
      if (points.length < 8) {
        shape(drawing, "circle", {
          cx: mx,
          cy: my,
          r: 12,
          fill: "#e7eee7",
          "data-edge": i,
          class: "shape-edge",
        });
        shape(
          drawing,
          "text",
          {
            x: mx,
            y: my + 6,
            "text-anchor": "middle",
            "font-size": 19,
            style: "pointer-events:none",
          },
          "+",
        );
      }
    });
    points.forEach(([x, y], i) => {
      shape(drawing, "circle", {
        cx: x,
        cy: y,
        r: 26,
        fill: "transparent",
        "data-corner-hit": i,
        class: "shape-corner-hit",
      });
      const dot = shape(drawing, "circle", {
        cx: x,
        cy: y,
        r: 17,
        "data-corner": i,
        fill: i < count ? "#f5cb61" : "#fff",
        stroke: "#236b57",
        "stroke-width": 3,
        tabindex: 0,
        role: "button",
        "aria-label": "Corner " + (i + 1),
      });
      shape(
        drawing,
        "text",
        {
          x,
          y: y + 5,
          "text-anchor": "middle",
          "font-size": 14,
          style: "pointer-events:none;fill:#263e36",
        },
        i + 1,
      );
      dot.onkeydown = (e) => {
        if (["Backspace", "Delete"].includes(e.key)) {
          e.preventDefault();
          remove(i);
        } else if (["Enter", " "].includes(e.key)) {
          e.preventDefault();
          tapCorner(i);
        } else {
          const offset = {
            ArrowLeft: [-8, 0],
            ArrowRight: [8, 0],
            ArrowUp: [0, -8],
            ArrowDown: [0, 8],
          }[e.key];
          if (!offset) return;
          e.preventDefault();
          corner(i, x + offset[0], y + offset[1]);
        }
        drawing
          .querySelectorAll("circle[role='button'][data-corner]")
          [Math.min(i, points.length - 1)]?.focus();
      };
    });
    const n = points.length;
    ui.say("Your " + names[n] + " has " + n + " sides and " + n + " corners.");
    ui.math.textContent =
      "Interior angles add up to " +
      (n - 2) * 180 +
      "°.\nArea ≈ " +
      Math.round(Math.abs(area(points))) +
      " square drawing units.";
    const matched = n === target;
    result.textContent = matched
      ? "🌟 You made a " + names[target] + "!"
      : "Can you make a " + names[target] + "?";
    if (matched && !celebratedTarget) {
      celebratedTarget = true;
      LessonKit.B.sfx?.win();
    } else if (!matched) {
      celebratedTarget = false;
    }
  }
  drag(drawing, (x, y, event) => {
    if (event.type === "pointerdown") {
      gesture = null;
      const corner = event.target.dataset.corner ?? event.target.dataset.cornerHit,
        edge = event.target.dataset.edge;
      if (
        corner === undefined &&
        edge === undefined &&
        !event.target.classList.contains("shape-body")
      )
        return;
      gesture = { x, y, corner, edge, original: points, moved: false };
      return;
    }
    if (!gesture) return;
    const dx = x - gesture.x,
      dy = y - gesture.y;
    gesture.moved ||= Math.hypot(dx, dy) > 6;
    if (!gesture.moved) return;
    if (gesture.corner !== undefined) {
      const i = Number(gesture.corner);
      corner(i, gesture.original[i][0] + dx, gesture.original[i][1] + dy);
    } else {
      const xs = gesture.original.map((p) => p[0]),
        ys = gesture.original.map((p) => p[1]);
      const mx = Math.max(
        20 - Math.min(...xs),
        Math.min(580 - Math.max(...xs), dx),
      );
      const my = Math.max(
        20 - Math.min(...ys),
        Math.min(340 - Math.max(...ys), dy),
      );
      update(gesture.original.map(([px, py]) => [px + mx, py + my]));
    }
  });
  drawing.onpointercancel = () => {
    gesture = null;
  };
  drawing.onpointerup = () => {
    if (gesture && !gesture.moved) {
      if (gesture.corner !== undefined) tapCorner(Number(gesture.corner));
      else if (gesture.edge !== undefined) {
        LessonKit.B.sfx?.pop();
        insert(Number(gesture.edge));
      }
    }
    gesture = null;
  };
  const change = (n) => {
    points = regular(Math.max(3, Math.min(8, n)));
    count = 0;
    LessonKit.B.sfx?.pop();
    render();
  };
  ui.controls.append(
    E("button", { text: "− Corner", onclick: () => change(points.length - 1) }),
    E("button", { text: "+ Corner", onclick: () => change(points.length + 1) }),
    E("button", {
      text: "👆 Count corners",
      onclick: () => {
        count = (count % points.length) + 1;
        LessonKit.B.sfx?.pop();
        render();
        speakCount(count);
      },
    }),
    E("button", {
      text: "🎲 New shape puzzle",
      onclick: () => {
        target = target === 8 ? 3 : target + 1;
        celebratedTarget = false;
        render();
      },
    }),
  );
  render();
})();
